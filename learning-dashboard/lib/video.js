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
const ACTIVE = new Set(['scripting', 'outlining', 'producing', 'rendering']);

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
- Narracja: mówiony, naturalny polski, krótkie zdania, zwracaj się do widza („zobacz”, „zauważ”). 2–4 zdania na scenę (ok. 15–35 sekund). Nie czytaj kodu znak po znaku – opowiedz, co robi i dlaczego.
- Na ekranie: najwyżej 3 krótkie punkty albo jeden mały fragment (kod do ~8 linii, tabela, przykład zdania). Bez ścian tekstu.
- Wizualizacja: konkretnie, co ma się pojawić lub poruszyć (diagram, porównanie przed/po, podświetlenie linii, animacja przepływu).
- Dopasuj przykłady do dziedziny z intencji; gdy to nie programowanie, nie używaj kodu ani analogii do programowania.

# Format odpowiedzi (dokładnie taki, bez wstępów i komentarzy, jako Twoja ostatnia wiadomość)
# <tytuł filmu – chwytliwy, ale rzeczowy>

## Scena 1: <krótki tytuł>
**Cel:** <czego widz się dowie>
**Narracja:** <tekst lektora>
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
  const rest = lines.slice(1).join('\n').trim();
  return `${title}

Film edukacyjny w języku polskim (lektor i wszystkie napisy po polsku). Trzymaj się poniższego scenariusza: każda sekcja „##” to jedna scena, w tej kolejności. Lektor mówi tekst z „Narracja” (możesz go lekko wygładzić, ale nie zmieniaj sensu ani nie dodawaj nowych wątków). „Na ekranie” to treść slajdu, „Wizualizacja” – co animować. Fragmenty kodu pokazuj dokładnie, czytelnie, z podświetlaniem omawianych linii. Styl spokojny, przejrzysty, bez zbędnych efektów.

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
      return setVideo(key, patch);
    }
    case 'outline': { // tani krok: X Pilot układa plan scen i czeka na zatwierdzenie
      if (!v.script) throw new Error('Najpierw przygotuj scenariusz.');
      if (opts.script) await videoAction({ project, chapter, topic }, 'saveScript', opts);
      const cur = getVideo(key);
      const d = await xp('POST', '/v1/video-agents/conversations', {
        prompt: xpilotPrompt(cur.script),
        require_outline_confirmation: true,
        video_config: { target_language: 'pl', video_duration: cur.duration || 'short', video_style: cur.style || 'clean_lecture' },
      }, { idem: crypto.randomUUID() });
      return setVideo(key, {
        status: 'outlining', error: null, errorStep: null, conversationId: d.conversation_id, messageId: d.message_id,
        cost: d.cost_credits ?? null, outline: null, previewUrl: null, renderId: null, videoUrl: null, file: null,
        startedAt: new Date().toISOString(),
      });
    }
    case 'revise': { // poprawka planu scen (tani krok)
      const prompt = String(opts.prompt || '').trim();
      if (!prompt) throw new Error('Napisz, co zmienić w planie.');
      if (v.status !== 'outline') throw new Error('Plan nie czeka na poprawki.');
      const d = await xp('POST', `/v1/video-agents/conversations/${v.conversationId}`,
        { outline_action: 'revise', prompt }, { idem: crypto.randomUUID() });
      return setVideo(key, { status: 'outlining', messageId: d.message_id, error: null });
    }
    case 'confirm': { // główny koszt: tworzenie filmu
      if (v.status !== 'outline') throw new Error('Plan nie czeka na zatwierdzenie.');
      const d = await xp('POST', `/v1/video-agents/conversations/${v.conversationId}`,
        { outline_action: 'confirm' }, { idem: crypto.randomUUID() });
      return setVideo(key, { status: 'producing', messageId: d.message_id, error: null, startedAt: new Date().toISOString() });
    }
    case 'render': { // eksport MP4
      if (!v.previewUrl) throw new Error('Film nie ma jeszcze podglądu.');
      const d = await xp('POST', `/v1/video-agents/conversations/${v.conversationId}/renders`, {}, { idem: crypto.randomUUID() });
      return setVideo(key, { status: 'rendering', renderId: d.render_id, renderProgress: d.progress ?? 0, error: null, startedAt: new Date().toISOString() });
    }
    case 'stop': {
      if (v.status === 'scripting') { setVideo(key, { status: v.script ? 'script' : 'new' }); cancelScript(key); return getVideo(key); }
      if (v.conversationId && (v.status === 'outlining' || v.status === 'producing')) {
        await xp('POST', `/v1/video-agents/conversations/${v.conversationId}/stop`, null, { idem: crypto.randomUUID() }).catch(() => {});
      }
      return setVideo(key, { status: v.script ? 'script' : 'new', error: null });
    }
    case 'retry': {
      const back = v.errorStep === 'render' ? 'preview' : v.errorStep === 'producing' || v.errorStep === 'outline' ? (v.outline ? 'outline' : 'script') : v.script ? 'script' : 'new';
      return setVideo(key, { status: back, error: null, errorStep: null });
    }
    case 'reset': {
      cancelScript(key);
      return setVideo(key, { status: v.script ? 'script' : 'new', conversationId: null, messageId: null, outline: null, previewUrl: null, renderId: null, videoUrl: null, file: null, cost: null, error: null, errorStep: null });
    }
    default: throw new Error('Nieznana akcja.');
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
    const m = items.find((x) => x.message_id === v.messageId) || items[items.length - 1];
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
  return { ...rest, pollError: ACTIVE.has(v.status) ? pollError || null : null, hasFile: !!(v.file && fs.existsSync(v.file)) };
}
