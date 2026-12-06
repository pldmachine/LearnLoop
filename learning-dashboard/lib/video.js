// Film z tematu przez X Pilot (https://app.x-pilot.ai/llms.txt, API https://api.x-pilot.ai).
// Przebieg (jeden film na temat, stan w bazie: videos[key]):
//   1. scripting  – Claude Code (claude -p, tylko odczyt) przerabia temat na scenariusz dydaktyczny: # tytuł + ## sceny z narracją.
//   2. script     – scenariusz gotowy; uczeń może go poprawić, wybrać styl i długość.
//   3. outlining  – X Pilot układa plan scen (require_outline_confirmation) – tani krok.
//   4. outline    – plan czeka na zatwierdzenie albo poprawkę.
//   5. producing  – X Pilot tworzy film (główny koszt kredytów).
//   6. preview    – gotowy podgląd (odtwarzacz X Pilot).
//   7. rendering  – eksport MP4 w X Pilot, potem pobranie do <projekt>\filmy\<id tematu>.mp4.
//   8. done       – MP4 zapisany lokalnie.
//   error         – błąd (wraca do ostatniego sensownego kroku przez „Spróbuj ponownie”).
// Klucz: XPILOT_API_KEY w zmiennej środowiskowej albo w learning-dashboard\.env.local (poza gitem).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { getTopicContent, topicIdOf } from './content.js';
import { readIntent, INTENT_FIELDS } from './intent.js';
import { generatorSettings } from './generator.js';
import { getVideo, setVideo } from './db.js';
import { buildLocalVideo, cancelLocal, isBuilding, LOCAL_VOICES, stripMarkers as stripSync, stripLang } from './localVideo.js';
const stripMarkers = (s) => stripLang(stripSync(s));

const API = (process.env.XPILOT_API_BASE_URL || 'https://api.x-pilot.ai').replace(/\/$/, '');
const SCRIPT_TIMEOUT_MS = 15 * 60 * 1000;
const POLL_MIN_MS = 5000; // X Pilot: odpytywanie co najmniej 5 s
export const VIDEOS_DIR = 'filmy';

export const STYLES = [
  { id: 'clean_lecture', label: 'Wykład' },
  { id: 'science_explainer', label: 'Objaśnienie' },
  { id: 'professional_training', label: 'Szkolenie' },
  { id: 'auto', label: 'Auto' },
];
export const DURATIONS = [
  { id: 'short', label: 'Krótki (1–3 min)', scenes: '5–7' },
  { id: 'deep', label: 'Dłuższy (3–10 min)', scenes: '8–12' },
];
const ACTIVE = new Set(['scripting', 'outlining', 'producing', 'rendering', 'building']);

const procs = () => (globalThis.__videoProcs ||= new Map());
const lastPoll = () => (globalThis.__videoPoll ||= new Map());

export const hasApiKey = () => !!process.env.XPILOT_API_KEY;

// ---------- X Pilot API ----------
async function xp(method, url, body, { idem } = {}) {
  const key = process.env.XPILOT_API_KEY;
  if (!key) throw new Error('Brak klucza X Pilot. Ustaw XPILOT_API_KEY w pliku learning-dashboard\\.env.local (albo w zmiennej środowiskowej) i przebuduj / uruchom ponownie aplikację.');
  const headers = { Authorization: `Bearer ${key}`, Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (idem) headers['Idempotency-Key'] = idem;
  let res;
  try {
    res = await fetch(API + url, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  } catch (e) {
    throw new Error(`Brak połączenia z X Pilot: ${e.message}`);
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* nie JSON */ }
  if (!res.ok) {
    const err = json?.error || json;
    const code = err?.code || err?.type || res.status;
    const msg = err?.message || (typeof err === 'string' ? err : text.slice(0, 300));
    const hints = {
      401: 'Klucz X Pilot jest nieprawidłowy lub wygasł.',
      402: 'Za mało kredytów na koncie X Pilot.',
      403: 'Klucz nie ma potrzebnych uprawnień (zakresów) – utwórz klucz z video_agents:read/write i account:read.',
      429: 'X Pilot ogranicza liczbę zapytań – spróbuj za chwilę.',
    };
    throw new Error(`X Pilot (${code}): ${hints[res.status] ? hints[res.status] + ' ' : ''}${msg || ''}`.trim());
  }
  return json?.data ?? json;
}

export async function credits() {
  try { return (await xp('GET', '/v1/account/credits')).balance_credits ?? null; } catch { return null; }
}

// ---------- Głosy lektora ----------
// v2: natywne głosy pl-PL (TTS), v1: głosy społeczności (klony) z próbką audio.
export const DEFAULT_VOICE = { id: '2889', version: 2 }; // Marek (pl-PL)
const SAMPLES_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), 'data', 'voice-samples');
const SAMPLE_TEXT = 'Cześć! Dziś zobaczysz, skąd obiekt bierze metody, których sam nie ma. Zaczynajmy.';

export async function listVoices() {
  const c = globalThis.__xpVoices;
  if (c && Date.now() - c.at < 3600e3) return c.list;
  const [v2, v1] = await Promise.all([
    xp('GET', '/v1/voices?language=pl&voice_version=2&limit=50').catch(() => ({ items: [] })),
    xp('GET', '/v1/voices?language=pl&voice_version=1&limit=100').catch(() => ({ items: [] })),
  ]);
  const list = [
    ...(v2.items || []).filter((x) => x.selectable !== false).map((x) => ({
      id: String(x._id), version: 2, title: x.title, tags: x.tags || [], native: true,
      sample: fs.existsSync(path.join(SAMPLES_DIR, `v2-${x._id}.mp3`)) ? `/api/video/voice?id=${x._id}&version=2` : null,
    })),
    ...(v1.items || []).filter((x) => x.selectable !== false && (x.languages || []).length === 1 && x.languages[0] === 'pl')
      .sort((a, b) => (b.task_count || 0) - (a.task_count || 0)).slice(0, 12)
      .map((x) => ({ id: String(x._id), version: 1, title: x.title, tags: (x.tags || []).slice(0, 4), native: false, sample: x.samples?.[0]?.audio || null })),
  ];
  globalThis.__xpVoices = { at: Date.now(), list };
  return list;
}

/** Próbka głosu v2 (płatna, jednorazowo – zapisywana w data/voice-samples). */
export async function voiceSample(id, version) {
  const file = path.join(SAMPLES_DIR, `v${version}-${String(id).replace(/[^\w-]/g, '')}.mp3`);
  if (!fs.existsSync(file)) {
    const d = await xp('POST', '/v1/voices/speech', { text: SAMPLE_TEXT, voice_id: String(id), voice_version: Number(version), locale: version == 2 ? 'pl-PL' : undefined }, { idem: crypto.randomUUID() });
    let buf;
    if (String(d.audio_url).startsWith('data:')) buf = Buffer.from(d.audio_url.split(',')[1], 'base64');
    else { const r = await fetch(d.audio_url); if (!r.ok) throw new Error(`Nie udało się pobrać próbki (${r.status}).`); buf = Buffer.from(await r.arrayBuffer()); }
    fs.mkdirSync(SAMPLES_DIR, { recursive: true });
    fs.writeFileSync(file, buf);
    globalThis.__xpVoices = null;
  }
  return file;
}

// ---------- Brand kit (czcionki i kolory) ----------
// API nie ma pola czcionki; opis stylu w brand kicie to jedyne miejsce na wskazówki o fontach i polskich znakach.
const BRAND_NAME = 'LearnLoop – nauka';
const BRAND = {
  brand_name: BRAND_NAME,
  content_style_description: 'Materiały edukacyjne po polsku. Czcionka tekstu: bezszeryfowa z pełnym wsparciem polskich znaków diakrytycznych (Inter, Noto Sans lub Roboto) – nigdy font bez ą ć ę ł ń ó ś ź ż. Kod: czytelny monospace (JetBrains Mono, Fira Code), duży rozmiar, wysoki kontrast, podświetlanie omawianej linii. Spokojny, przejrzysty styl wykładu, mało tekstu na slajdzie, bez zbędnych efektów.',
  theme_color: { primary: '#3B6EE8', secondary: '#1E293B', accent: '#F59E0B', background: '#FFFFFF', text: '#0F172A', textSecondary: '#475569', surface: '#F1F5F9' },
};
async function brandKitId() {
  if (globalThis.__xpBrand) return globalThis.__xpBrand;
  try {
    const { items = [] } = await xp('GET', '/v1/brand-kits?limit=100');
    const found = items.find((b) => b.brand_name === BRAND_NAME);
    const id = found ? found.id : (await xp('POST', '/v1/brand-kits', BRAND)).id;
    if (found && found.content_style_description !== BRAND.content_style_description) await xp('PUT', `/v1/brand-kits/${id}`, BRAND).catch(() => {});
    globalThis.__xpBrand = id;
    return id;
  } catch { return null; } // brak uprawnień brand_kits – film i tak powstanie
}

/** Zdania narracji, które lektor przeczyta dziwnie (kod, symbole). */
export function narrationIssues(script) {
  const out = [];
  for (const m of String(script || '').matchAll(/\*\*Narracja:\*\*\s*(.+)/g)) {
    const bad = stripMarkers(m[1]).match(/`[^`]*`|\w+\.\w+\(?|\w*__\w+|[{}\[\];=<>]|\w+\(\)/g);
    if (bad) out.push(...bad);
  }
  return [...new Set(out)].slice(0, 12);
}

// ---------- Scenariusz (Claude Code) ----------
function scriptPrompt(project, chapter, topic, durationId) {
  const content = getTopicContent(project, topic);
  const intent = readIntent(project);
  const intentText = intent.exists
    ? INTENT_FIELDS.map((f) => `- ${f.label}: ${intent.values[f.id] || '—'}`).join('\n')
    : '(brak – przyjmij: dorosły, uczy się praktycznie)';
  const dur = DURATIONS.find((d) => d.id === durationId) || DURATIONS[0];
  return `Jesteś scenarzystą krótkich filmów edukacyjnych. Przerób materiał tematu na SCENARIUSZ filmu, który narzędzie X Pilot zamieni na wideo z lektorem, animowanymi slajdami i kodem.

# Projekt i temat
- Dziedzina: ${project.title || project.name}
- Rozdział: ${chapter ? `${chapter.num} – ${chapter.name}` : '—'}
- Temat: ${topic.title}

# Intencja ucznia
${intentText}

# Materiał tematu
${content ? content.markdown : '(Temat nie ma treści – oprzyj się na własnej wiedzy o tym temacie.)'}

# Jak napisać scenariusz
- Film nie jest odczytaniem materiału. Wybierz 2–4 najważniejsze idee, które widz ma zrozumieć i zapamiętać; resztę pomiń.
- Układ dydaktyczny: (1) haczyk – problem lub pytanie z życia, które temat rozwiązuje; (2) intuicja i prosty obraz; (3) konkretny przykład krok po kroku; (4) typowy błąd / pułapka; (5) podsumowanie w 3 punktach i jedno pytanie do samodzielnego przemyślenia.
- Liczba scen: ${dur.scenes} (${dur.label}). Każda scena = jedna myśl.
- Narracja: mówiony, naturalny polski, krótkie zdania, zwracaj się do widza („zobacz”, „zauważ”). 2–4 zdania na scenę (ok. 15–35 sekund).
- NARRACJA NIGDY NIE CZYTA KODU. Lektor to syntezator mowy: przeczyta dosłownie każdy znak. Dlatego w „Narracja” nie może być: kodu, backticków, nawiasów, kropek w nazwach, podkreślników, operatorów, cudzysłowów z kodem, nazw zmiennych i metod (np. getPrototypeOf, __proto__, this.name, typeof). Kod jest tylko na slajdzie („Na ekranie”), a lektor mówi, CO ten kod robi i DLACZEGO, ludzkim językiem: „pierwsza linia tworzy obiekt”, „podświetlona linia odczytuje właściwość”, „ukryte łącze do prototypu” zamiast __proto__, „właściwość prototype konstruktora” albo „przepis na prototyp” zamiast Fn.prototype, „słowo kluczowe new”.
- Wolno użyć najwyżej kilku pojedynczych, wymawialnych słów kluczowych jako zwykłych słów (np. class, new, prototype, extends, super) – zapisanych bez backticków i bez symboli. Liczby i jednostki zapisuj słownie, jeśli inaczej brzmiałyby dziwnie.
- Narracja ma brzmieć jak nauczyciel przy tablicy, a nie jak dyktowanie kodu. Sprawdź każde zdanie: czy da się je wygodnie powiedzieć na głos?
- Na ekranie: najwyżej 3–4 krótkie punkty albo kod (do ~10 linii), tabela, diagram, przykład zdania. Bez ścian tekstu. Na jednym slajdzie może być kod i diagram obok siebie.
- Wersje kodu: gdy pokazujesz „przed i po” (np. błąd i poprawka), daj w „Na ekranie” dwa bloki kodu jeden po drugim – pokażą się po kolei.
- Diagram: gdy pomaga zobaczyć relację, przepływ albo łańcuch (np. łańcuch prototypów, kolejność kroków), daj w „Na ekranie” blok \`\`\`mermaid z prostym schematem flowchart LR albo flowchart TD: najwyżej 6–7 węzłów, identyfikatory węzłów to krótkie litery lub słowa bez podkreślników (A, B, Kot), etykiety krótkie, po polsku, w cudzysłowie, np. A["królik"] -->|prototyp| B["zwierzę"]. Węzły pojawiają się w kolejności, w jakiej je zdefiniujesz. Diagram obok kodu rysuj pionowo (flowchart TD), poziomo (LR) tylko gdy diagram jest na slajdzie sam.
- ZNACZNIKI SYNCHRONIZACJI w narracji (lektor ich nie czyta, sterują slajdem; wstaw je na początku zdania, którego dotyczą):
  - [[3-5]] – od tego zdania podświetl linie 3–5 bieżącego bloku kodu (numeracja od 1), [[4]] – jedna linia, [[0]] – bez podświetlenia. Gdy omawiasz kod, prowadź widza po liniach: każde zdanie o kodzie poprzedź podświetleniem linii, o których mówi.
  - [[+]] – pokaż kolejny węzeł diagramu albo kolejny punkt listy (jeden [[+]] na każdy element, zanim o nim powiesz).
  - [[>]] – przejdź do następnej wersji kodu (kolejny blok kodu w „Na ekranie”).
  Znaczniki to jedyne miejsce, gdzie w narracji wolno użyć nawiasów kwadratowych i numerów linii.
- JĘZYK OBCY W NARRACJI: lektor jest polski i przeczytałby obce słowa z polską wymową. Dlatego KAŻDY fragment w innym języku niż polski (słowo, zwrot, zdanie przykładowe, wymowa do powtórzenia) otocz znacznikiem z kodem języka ISO: [en]I speak English well.[/en], [en-GB]…[/en-GB] dla wymowy brytyjskiej, [de]Guten Morgen[/de], [es]…[/es] itd. Taki fragment przeczyta natywny lektor tego języka. Znacznik obejmuje tylko obcy tekst – tłumaczenie i komentarz zostają po polsku poza nim. Nie oznaczaj w ten sposób angielskich nazw technicznych w polskim zdaniu (np. class, new, prototype) – to zwykłe słowa w polskiej narracji. Jedno zdanie może mieć kilka takich fragmentów; obcy fragment niech kończy się razem ze swoim zdaniem lub w środku zdania, nie dziel go między zdania.
- Wizualizacja: konkretnie, co ma się pojawić lub poruszyć (diagram, porównanie przed/po, podświetlenie linii, animacja przepływu).
- Dopasuj przykłady do dziedziny z intencji; gdy to nie programowanie, nie używaj kodu ani analogii do programowania.

# Format odpowiedzi (dokładnie taki, bez wstępów i komentarzy, jako Twoja ostatnia wiadomość)
# <tytuł filmu – chwytliwy, ale rzeczowy>

## Scena 1: <krótki tytuł>
**Cel:** <czego widz się dowie>
**Narracja:** <tekst lektora ze znacznikami, np. „[[1-2]] Najpierw tworzymy zwierzę. [[3]] Teraz królik dostaje je jako prototyp.”>
**Na ekranie:** <punkty / kod / tabela>
**Wizualizacja:** <co pokazać>

## Scena 2: …

Nie zmieniaj żadnych plików.`;
}

function startScript(project, chapter, topic, durationId, styleId) {
  const key = topic.key;
  const prev = getVideo(key);
  const v = setVideo(key, {
    status: 'scripting', error: null, script: prev?.script || null,
    duration: durationId, style: styleId, startedAt: new Date().toISOString(),
    conversationId: null, messageId: null, outline: null, previewUrl: null, cost: null,
    renderId: null, renderProgress: null, videoUrl: null, file: null,
  });
  const settings = generatorSettings();
  const args = ['-p', '--output-format', 'json', '--strict-mcp-config',
    '--allowedTools', 'Read', 'Glob', 'Grep',
    '--disallowedTools', 'Bash', 'PowerShell', 'Write', 'Edit', 'NotebookEdit', 'WebSearch', 'WebFetch'];
  if (settings.model) args.push('--model', settings.model);
  let proc;
  try {
    proc = spawn(settings.claudePath, args, { cwd: /* turbopackIgnore: true */ project.path, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) {
    return setVideo(key, { status: 'error', error: `Nie mogę uruchomić Claude Code: ${e.message}` });
  }
  procs().set(key, proc);
  let out = '', err = '';
  proc.stdout.setEncoding('utf8'); proc.stdout.on('data', (d) => { out += d; });
  proc.stderr.setEncoding('utf8'); proc.stderr.on('data', (d) => { err += d; if (err.length > 4000) err = err.slice(-4000); });
  const timer = setTimeout(() => cancelScript(key), SCRIPT_TIMEOUT_MS);
  proc.on('error', (e) => { err += `\n${e.message}`; });
  proc.on('close', (code) => {
    clearTimeout(timer);
    procs().delete(key);
    if (getVideo(key)?.status !== 'scripting') return; // przerwane
    let res = null;
    try { res = JSON.parse(out.trim().split('\n').pop()); } catch { /* brak JSON */ }
    let script = res && !res.is_error ? String(res.result || '').trim() : '';
    const h = script.indexOf('# ');
    if (h > 0) script = script.slice(h); // obetnij ewentualny wstęp
    if (script.startsWith('# ') && script.includes('\n## ')) {
      setVideo(key, { status: 'script', script, error: null });
    } else {
      setVideo(key, {
        status: 'error', errorStep: 'script',
        error: (res?.is_error && res.result) || err.trim().slice(-600) || `Claude zakończył pracę (kod ${code}) bez poprawnego scenariusza.`,
      });
    }
  });
  proc.stdin.end(scriptPrompt(project, chapter, topic, durationId), 'utf8');
  return v;
}

function cancelScript(key) {
  const p = procs().get(key);
  if (!p?.pid) return;
  if (process.platform === 'win32') execFile('taskkill', ['/PID', String(p.pid), '/T', '/F'], () => {});
  else p.kill('SIGTERM');
}

// ---------- Prompt dla X Pilot ----------
function xpilotPrompt(script) {
  const lines = script.trim().split('\n');
  const title = lines[0];
  const rest = stripMarkers(lines.slice(1).join('\n')).trim();
  return `${title}

Film edukacyjny w języku polskim (lektor, napisy i slajdy po polsku). Trzymaj się poniższego scenariusza: każda sekcja „##” to jedna scena, w tej kolejności.
Zasady lektora: lektor mówi WYŁĄCZNIE tekst z „Narracja”, słowo w słowo. Nie dopisuj zdań, nie streszczaj kodu i nigdy nie czytaj na głos kodu, symboli, nazw zmiennych, nawiasów, kropek ani podkreślników – kod jest tylko do oglądania na slajdzie.
Zasady slajdów: „Na ekranie” to treść slajdu, „Wizualizacja” – co animować. Kod pokazuj dokładnie, w czytelnej czcionce monospace (np. JetBrains Mono, Fira Code), duży, z podświetlaniem omawianej linii. Tekst w czcionce bezszeryfowej z pełnym wsparciem polskich znaków (ą, ć, ę, ł, ń, ó, ś, ź, ż), np. Inter lub Noto Sans; sprawdź, czy polskie litery wyświetlają się poprawnie. Styl spokojny, przejrzysty, wysoki kontrast, bez zbędnych efektów.

${rest}`.slice(0, 19500);
}

// ---------- Akcje ----------
export async function videoAction({ project, chapter, topic }, action, opts = {}) {
  const key = topic.key;
  const v = getVideo(key) || {};
  switch (action) {
    case 'script': {
      if (procs().has(key)) throw new Error('Scenariusz już się tworzy.');
      const duration = DURATIONS.some((d) => d.id === opts.duration) ? opts.duration : (v.duration || 'short');
      const style = STYLES.some((s) => s.id === opts.style) ? opts.style : (v.style || 'clean_lecture');
      return startScript(project, chapter, topic, duration, style);
    }
    case 'saveScript': {
      const script = String(opts.script || '').trim();
      if (!script.startsWith('# ') || !script.includes('\n## ')) throw new Error('Scenariusz musi zaczynać się od „# tytuł” i mieć sceny „## …”.');
      const patch = { script };
      if (STYLES.some((s) => s.id === opts.style)) patch.style = opts.style;
      if (DURATIONS.some((d) => d.id === opts.duration)) patch.duration = opts.duration;
      if (['local', 'xpilot'].includes(opts.engine)) patch.engine = opts.engine;
      if (LOCAL_VOICES.some((x) => x.id === opts.localVoice)) patch.localVoice = opts.localVoice;
      if (opts.voice?.id && [1, 2].includes(Number(opts.voice.version))) patch.voice = { id: String(opts.voice.id), version: Number(opts.voice.version) };
      return setVideo(key, patch);
    }
    case 'outline': // tani krok: X Pilot układa plan scen i czeka na zatwierdzenie
    case 'direct': { // od razu cały film (nowa rozmowa, bez zatwierdzania planu)
      if (!v.script) throw new Error('Najpierw przygotuj scenariusz.');
      if (opts.script) await videoAction({ project, chapter, topic }, 'saveScript', opts);
      const cur = getVideo(key);
      const direct = action === 'direct';
      const voice = cur.voice || DEFAULT_VOICE;
      const video_config = {
        target_language: 'pl', video_duration: cur.duration || 'short', video_style: cur.style || 'clean_lecture',
        voice_id: String(voice.id), voice_version: Number(voice.version),
      };
      if (Number(voice.version) === 2) video_config.locale = 'pl-PL';
      const brand = await brandKitId();
      if (brand) video_config.brand_kit_id = brand;
      const d = await xp('POST', '/v1/video-agents/conversations', {
        prompt: xpilotPrompt(cur.script),
        require_outline_confirmation: !direct,
        video_config,
      }, { idem: crypto.randomUUID() });
      return setVideo(key, {
        status: direct ? 'producing' : 'outlining', error: null, errorStep: null, conversationId: d.conversation_id, messageId: d.message_id,
        cost: d.cost_credits ?? null, outline: null, previewUrl: null, renderId: null, videoUrl: null, file: null,
        startedAt: new Date().toISOString(),
      });
    }
    case 'revise': { // poprawka planu scen (tani krok)
      const prompt = String(opts.prompt || '').trim();
      if (!prompt) throw new Error('Napisz, co zmienić w planie.');
      if (v.status !== 'outline') throw new Error('Plan nie czeka na poprawki.');
      return sendFollowUp(key, v, { outline_action: 'revise', prompt }, 'outlining');
    }
    case 'confirm': { // główny koszt: tworzenie filmu
      if (v.status !== 'outline') throw new Error('Plan nie czeka na zatwierdzenie.');
      return sendFollowUp(key, v, { outline_action: 'confirm' }, 'producing');
    }
    case 'render': { // eksport MP4
      if (!v.previewUrl) throw new Error('Film nie ma jeszcze podglądu.');
      const d = await xp('POST', `/v1/video-agents/conversations/${v.conversationId}/renders`, {}, { idem: crypto.randomUUID() });
      return setVideo(key, { status: 'rendering', renderId: d.render_id, renderProgress: d.progress ?? 0, error: null, startedAt: new Date().toISOString() });
    }
    case 'local': { // lokalny film: slajdy + Edge TTS + ffmpeg
      if (opts.script) await videoAction({ project, chapter, topic }, 'saveScript', opts);
      return buildLocalVideo({ project, chapter, topic }, { voice: opts.localVoice });
    }
    case 'stop': {
      if (v.status === 'building') { cancelLocal(key); return setVideo(key, { status: 'script', error: null }); }
      if (v.status === 'scripting') { setVideo(key, { status: v.script ? 'script' : 'new' }); cancelScript(key); return getVideo(key); }
      if (v.conversationId && (v.status === 'outlining' || v.status === 'producing')) {
        await xp('POST', `/v1/video-agents/conversations/${v.conversationId}/stop`, null, { idem: crypto.randomUUID() }).catch(() => {});
      }
      return setVideo(key, { status: v.script ? 'script' : 'new', error: null });
    }
    case 'retry': {
      const back = v.errorStep === 'local' ? 'script' : v.errorStep === 'render' ? 'preview' : v.errorStep === 'producing' || v.errorStep === 'outline' ? (v.outline ? 'outline' : 'script') : v.script ? 'script' : 'new';
      return setVideo(key, { status: back, error: null, errorStep: null });
    }
    case 'reset': {
      cancelScript(key);
      return setVideo(key, { status: v.script ? 'script' : 'new', conversationId: null, messageId: null, outline: null, previewUrl: null, renderId: null, videoUrl: null, file: null, cost: null, error: null, errorStep: null });
    }
    default: throw new Error('Nieznana akcja.');
  }
}

// Wiadomość w istniejącej rozmowie. X Pilot potrafi odpowiedzieć 400 upstream_rejected, mimo że wiadomość
// przyjął i nalicza za nią kredyty (sprawdzone 2026-12-06). Dlatego po takim błędzie NIE ponawiamy wysyłki,
// tylko czekamy, aż w rozmowie pojawi się nowa wiadomość (refreshVideo); bez niej po 2 min wracamy do planu.
async function sendFollowUp(key, v, body, nextStatus) {
  const base = { status: nextStatus, error: null, startedAt: new Date().toISOString() };
  try {
    const d = await xp('POST', `/v1/video-agents/conversations/${v.conversationId}`, body, { idem: crypto.randomUUID() });
    return setVideo(key, { ...base, messageId: d.message_id, afterMessageId: null });
  } catch (e) {
    if (!/upstream_rejected/.test(e.message)) throw e;
    return setVideo(key, { ...base, messageId: null, afterMessageId: v.messageId, sentAt: Date.now() });
  }
}

/** Odświeża stan z X Pilot (najwyżej co 5 s na temat). */
export async function refreshVideo(found) {
  const key = found.topic.key;
  let v = getVideo(key);
  if (!v) return null;
  if (v.status === 'scripting' && !procs().has(key)) {
    return setVideo(key, { status: 'error', errorStep: 'script', error: 'Przerwane (aplikacja została uruchomiona ponownie). Spróbuj ponownie.' });
  }
  if (v.status === 'building' && !isBuilding(key)) {
    return setVideo(key, { status: 'error', errorStep: 'local', error: 'Przerwane (aplikacja została uruchomiona ponownie). Spróbuj ponownie.' });
  }
  if (!['outlining', 'producing', 'rendering'].includes(v.status)) return v;
  const now = Date.now();
  if (now - (lastPoll().get(key) || 0) < POLL_MIN_MS) return v;
  lastPoll().set(key, now);
  try {
    if (v.status === 'rendering') {
      const r = await xp('GET', `/v1/video-agents/conversations/${v.conversationId}/renders/${v.renderId}`);
      if (r.status === 'completed' && r.video_url) {
        setVideo(key, { renderProgress: 100, videoUrl: r.video_url });
        const file = await download(found, r.video_url);
        return setVideo(key, { status: 'done', file });
      }
      if (r.status === 'failed' || r.status === 'superseded') {
        return setVideo(key, { status: 'error', errorStep: 'render', error: `Eksport MP4 nie powiódł się (${r.status}).` });
      }
      return setVideo(key, { renderProgress: r.progress ?? v.renderProgress });
    }
    const { items = [] } = await xp('GET', `/v1/video-agents/conversations/${v.conversationId}/messages`);
    let m;
    if (!v.messageId && v.afterMessageId) { // wysyłka zgłosiła błąd – czekamy na nową wiadomość
      const i = items.findIndex((x) => x.message_id === v.afterMessageId);
      m = i >= 0 ? items[i + 1] : null;
      if (!m) {
        if (Date.now() - (v.sentAt || 0) < 120000) return v;
        return setVideo(key, { status: 'outline', afterMessageId: null, error: 'X Pilot nie przyjął polecenia (błąd po ich stronie). Spróbuj ponownie za chwilę.' });
      }
      setVideo(key, { messageId: m.message_id, afterMessageId: null });
    } else {
      m = items.find((x) => x.message_id === v.messageId) || items[items.length - 1];
    }
    if (!m) return v;
    const cost = items.reduce((s, x) => s + (Number(x.cost_credits) || 0), 0);
    const patch = { cost: Math.round(cost * 100) / 100, lastAnswer: m.answer ? String(m.answer).trim().split('\n').filter(Boolean).pop() : v.lastAnswer };
    if (m.outline) patch.outline = m.outline;
    if (m.status === 'paused' && m.next_action === 'confirm_outline') return setVideo(key, { ...patch, status: 'outline' });
    if (m.status === 'paused' && m.next_action === 'reply') {
      return setVideo(key, { ...patch, status: 'error', errorStep: v.status === 'outlining' ? 'outline' : 'producing', error: `X Pilot zadał pytanie: ${m.answer || ''}`.slice(0, 1200) });
    }
    if (m.status === 'completed') {
      if (m.preview_video_url) return setVideo(key, { ...patch, status: 'preview', previewUrl: m.preview_video_url });
      return setVideo(key, { ...patch, status: 'error', errorStep: v.status === 'outlining' ? 'outline' : 'producing', error: m.answer || 'X Pilot zakończył bez filmu.' });
    }
    if (m.status === 'failed' || m.status === 'stopped') {
      return setVideo(key, { ...patch, status: 'error', errorStep: v.status === 'outlining' ? 'outline' : 'producing', error: (m.error && (m.error.message || JSON.stringify(m.error))) || `X Pilot: ${m.status}` });
    }
    return setVideo(key, patch);
  } catch (e) {
    return setVideo(key, { pollError: e.message });
  }
}

export function videoFilePath(project, topic) {
  const id = topicIdOf(project, topic).replace(/[\\/:*?"<>|]/g, '-');
  return path.join(/* turbopackIgnore: true */ project.path, VIDEOS_DIR, `${id}.mp4`);
}

async function download({ project, topic }, url) {
  const file = videoFilePath(project, topic);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Nie udało się pobrać MP4 (${res.status}).`);
  const tmp = `${file}.part`;
  fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
  fs.renameSync(tmp, file);
  return file;
}

/** Stan dla przeglądarki. */
export function publicVideo(v) {
  if (!v) return { status: 'new' };
  const { pollError, ...rest } = v;
  return {
    ...rest, pollError: ACTIVE.has(v.status) ? pollError || null : null, hasFile: !!(v.file && fs.existsSync(v.file)),
    narrationIssues: v.script ? narrationIssues(v.script) : [],
  };
}
