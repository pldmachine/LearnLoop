// Tworzenie nowego projektu nauki (dowolna dziedzina: technologia, język obcy…) przez Claude Code CLI (claude -p)
// według skilla „nauka-technologii” dopasowanego do dziedziny.
// Claude pracuje w ukrytym folderze roboczym <scanRoot>/.nowy-<slug> (skaner pomija foldery z kropką),
// a po udanym zakończeniu folder dostaje docelową nazwę <scanRoot>/<slug> i projekt pojawia się w panelu.
// Jedno zadanie naraz, stan w pamięci serwera (globalThis), postęp z --output-format stream-json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { readConfig, listProjectDefs, slugify, validateStruct, STRUCT_FILE, STRUCT_FORMAT } from './scan.js';
import { generatorSettings } from './generator.js';
import { writeIntent, INTENT_FIELDS, INTENT_FILE } from './intent.js';

const TIMEOUT_MS = 30 * 60 * 1000;
const SKILL = 'nauka-technologii';
const FALLBACK_SKILL = path.join(/* turbopackIgnore: true */ process.cwd(), 'config', `${SKILL}.SKILL.md`);
const state = () => (globalThis.__newProject ||= { job: null, proc: null, timer: null });

/** Tryby z formularza (pole „Tryb nauki” intencji), które w skillu oznaczają tryb „powtórka”. */
const REVIEW_MODES = [/rekrutac/i, /przypominam/i];
export const skillModeOf = (tryb) => (REVIEW_MODES.some((r) => r.test(tryb || '')) ? 'powtórka' : 'nauka');

/** Szuka SKILL.md skilla nauka-technologii w ~/.claude (skills, synced, pluginy); zapas: kopia w config/. */
export function findSkillFile() {
  const home = path.join(os.homedir(), '.claude');
  const direct = path.join(home, 'skills', SKILL, 'SKILL.md');
  if (fs.existsSync(direct)) return direct;
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 7) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (!e.isDirectory() || e.name === '.trash' || e.name === 'node_modules' || e.name === 'cache') continue;
      const full = path.join(dir, e.name);
      if (e.name === SKILL && fs.existsSync(path.join(full, 'SKILL.md'))) found.push(path.join(full, 'SKILL.md'));
      else walk(full, depth + 1);
    }
  };
  walk(path.join(home, 'skills'), 0);
  walk(path.join(home, 'plugins'), 0);
  found.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return found[0] || (fs.existsSync(FALLBACK_SKILL) ? FALLBACK_SKILL : null);
}

function skillBody() {
  const f = findSkillFile();
  if (!f) return { text: '', file: null };
  try { return { text: fs.readFileSync(/* turbopackIgnore: true */ f, 'utf8').replace(/^---[\s\S]*?---\s*/, '').trim(), file: f }; }
  catch { return { text: '', file: null }; }
}

function scanRoot() {
  const root = (readConfig().scanRoots || [])[0];
  if (!root) throw new Error('Brak scanRoots w config/projects.json.');
  return root;
}

/** Inne projekty (do przejęcia konwencji i tła). */
function otherProjects() {
  try { return listProjectDefs().defs.map((d) => `- ${d.name}: ${d.path}`).join('\n'); } catch { return ''; }
}

const today = () => new Date().toISOString().slice(0, 10);

/** Wskazówki, jak przełożyć skill pisany dla technologii na inną dziedzinę. */
function domainGuide(kind) {
  if (!kind || /technolog/i.test(kind)) return 'Dziedzina: technologia / programowanie – stosuj skill dosłownie.';
  const common = `Skill jest napisany dla technologii, ale ten projekt dotyczy innej dziedziny (${kind}). Zachowaj całą mechanikę skilla (README z planem i postępem, poziomy A1–C1, statusy, komendy, testy 10 pytań, ćwiczenia, historia testów, struktura.json), a pojęcia techniczne przełóż na tę dziedzinę:
  - TECH = przedmiot nauki (np. „Język angielski”), TŁO / TŁO_GŁÓWNE = to, co uczeń już zna (np. język polski, inny język, podstawy dziedziny), CEL = po co się uczy. OS, wersje i narzędzia programistyczne pomiń, chyba że pasują (np. aplikacje do nauki).
  - Nie rób żadnych analogii ani porównań do programowania, IT czy kodu (żadnych „jak w programowaniu”, funkcji, kompilatorów, bloków kodu), nawet jeśli styl lub tło ucznia wspominają programowanie – takie sformułowanie w stylu (np. „jak w książkach do nauki programowania”) oznacza tylko sposób tłumaczenia: prosto, krok po kroku, z przykładami. Porównuj wyłącznie z tym, co pasuje do dziedziny (przy języku obcym: z językiem polskim, innymi językami, codziennymi sytuacjami).
  - Zamiast przykładów kodu dawaj przykłady właściwe dla dziedziny; zamiast „Pułapki dla programisty …” – „Typowe błędy” (np. Polaków), zamiast „Jak to wygląda w <TŁO>” – porównanie z tym, co uczeń zna.
  - Typy pytań w testach dopasuj do dziedziny (zamiast „co wypisze ten kod” np. „uzupełnij zdanie”, „znajdź błąd”, „przetłumacz”).
  - Plan nadal 12–20 rozdziałów w 3 częściach, ale części nazwij według dziedziny (np. Fundamenty → Na poważnie → Zastosowania / projekt końcowy).`;
  if (/język/i.test(kind)) return `${common}
  - Język obcy: poziomy A1–C1 to poziomy CEFR – plan prowadzi przez nie progresywnie, a każdy rozdział łączy gramatykę, słownictwo tematyczne i umiejętności (czytanie, słuchanie, mówienie, pisanie). Sekcje A1–C1 w rozdziale to stopniowanie trudności tematu rozdziału.
  - Uwzględnij poziom startowy z pola „Co już znam” (np. przy B1 pierwsze rozdziały szybciej, nacisk na braki i na cel).
  - Słownik: \`slownik-pl-<slug>.md\` – słówka i zwroty z rozdziałów (polski → obcy, wymowa/uwagi, rozdział). Przykłady: zdania z tłumaczeniem, krótkie dialogi, tabele odmian; wymowę zapisuj prosto (IPA lub „czyt.”).
  - Projekt końcowy = zadanie praktyczne zgodne z celem (np. rozmowa, prezentacja, list, egzamin próbny).`;
  return `${common}
  - Słownik: \`slownik-<tlo>-<slug>.md\` albo \`slownik-<slug>.md\` – kluczowe pojęcia dziedziny z krótkim wyjaśnieniem i odnośnikiem do rozdziału.`;
}

function buildPrompt({ tech, slug, values, mode, skill, finalDir }) {
  const intentText = INTENT_FIELDS.map((f) => `- ${f.label}: ${values[f.id] || '—'}`).join('\n');
  const files = mode === 'powtórka'
    ? '`README.md` (według sekcji 10 skilla: cel, styl, „Jak pracujemy”, komendy, postęp, plan części → tematów) i `struktura.json` z pełnym planem (tryb `powtórka`)'
    : '`README.md` (plan 12–20 rozdziałów w 3 częściach, postęp 0%), słownik `slownik-<tlo>-' + slug + '.md` (nazwa według sekcji „Dziedzina”), pierwszy rozdział `rozdzialy/01-<nazwa>.md` z pełną treścią A1–C1 i `struktura.json` z pełnym planem (tryb `nauka`)';
  return `Pracujesz w aplikacji „Nauka” (panel z powtórkami tematów). Uczeń wypełnił formularz nowego projektu nauki i chce, żebyś założył bazę wiedzy tak, jak opisuje skill „${SKILL}” poniżej, dopasowaną do dziedziny (sekcja „Dziedzina”).

# Skill ${SKILL}
${skill || '(Nie znaleziono pliku skilla. Załóż bazę: README.md z planem i postępem, struktura.json w formacie nauka-technologii/v1.)'}

# Parametry z formularza
- TECH (przedmiot nauki): ${tech}
- Rodzaj nauki: ${values.dziedzina || 'Technologia / programowanie'}
- SLUG: ${slug}
- TRYB: ${mode}
- FOLDER: bieżący katalog (zapisuj pliki ścieżkami względnymi, np. \`README.md\`, \`rozdzialy/01-....md\`). Po zakończeniu aplikacja przeniesie go do \`${finalDir}\`, więc używaj tylko linków względnych.
- Dzisiejsza data: ${today()}

Ustawienia nauki ucznia (już zapisane w pliku \`${INTENT_FILE}\` w bieżącym katalogu – nie zmieniaj go):
${intentText}

# Dziedzina
${domainGuide(values.dziedzina)}

# Jak pracować w tej aplikacji (ważniejsze niż sekcje 1, 8 i 9 skilla tam, gdzie się różnią)
- Nie możesz zadawać pytań – nikt nie odpowie. Brakujące parametry (TŁO, TŁO_GŁÓWNE, OS, ZAKRES) przyjmij rozsądnie: najpierw z formularza, potem z istniejących projektów ucznia (możesz przeczytać ich README.md i ${INTENT_FILE}):
${otherProjects() || '(brak innych projektów)'}
  Tło z projektów innej dziedziny przejmuj tylko, gdy pasuje (styl i preferencje tak, wiedza techniczna przy języku obcym nie). Przy technologii domyślnie: Windows, VS Code. Założenia wpisz krótko w README (np. w cytacie pod tytułem).
- Utwórz: ${files}.
- \`struktura.json\`: pole \`"format": "${STRUCT_FORMAT}"\`, \`"slug": "${slug}"\`, \`"tech": "${tech.replace(/"/g, '\\"')}"\`, \`"dziedzina": "${(values.dziedzina || 'Technologia / programowanie').replace(/"/g, '')}"\`, \`"tryb": "${mode}"\`, \`"updated": "${today()}"\`, poprawny JSON bez komentarzy. Zapisz go jako OSTATNI plik – aplikacja traktuje go jako znak, że skończyłeś.
- Nie zapisuj pamięci projektu i nie podawaj linków do pobrania (pomijasz punkt 4 sekcji 8/9 i import) – aplikacja sama pokaże projekt.
- Gdy fakty mogą być nieaktualne (wersje, narzędzia, formaty egzaminów), sprawdź je w sieci (WebSearch/WebFetch), jeśli masz te narzędzia, ale nie więcej niż kilka wyszukiwań.
- Zapisuj pliki narzędziem Write tylko w bieżącym katalogu. Nie uruchamiaj poleceń systemowych.
- Pisz po polsku.

Na końcu odpowiedz 2–3 zdaniami po polsku: ile rozdziałów/części i tematów ma plan i od czego radzisz zacząć.`;
}

function summarizeTool(name, input = {}) {
  const short = (s) => String(s || '').replace(/\\/g, '/').split('/').slice(-2).join('/');
  switch (name) {
    case 'Read': return `Czytam ${short(input.file_path)}`;
    case 'Write': return `Zapisuję ${short(input.file_path)}`;
    case 'Edit': return `Poprawiam ${short(input.file_path)}`;
    case 'Glob': return `Szukam plików: ${input.pattern}`;
    case 'Grep': return `Przeszukuję treść: ${input.pattern}`;
    case 'WebSearch': return `Szukam w sieci: ${input.query}`;
    case 'WebFetch': return `Czytam stronę: ${input.url}`;
    default: return `Narzędzie ${name}`;
  }
}

/** Etapy widoczne w panelu – liczone z plików w folderze roboczym. */
function steps(job) {
  const dir = job.status === 'done' ? job.finalDir : job.workDir;
  const has = (rel) => fs.existsSync(path.join(dir, rel));
  const any = (sub, re) => { try { return fs.readdirSync(path.join(dir, sub)).some((f) => re.test(f)); } catch { return false; } };
  const list = [
    { id: 'plan', label: 'Plan nauki i postęp (README.md)', done: has('README.md') },
  ];
  if (job.mode === 'nauka') {
    list.push({ id: 'dict', label: 'Słownik pojęć', done: any('.', /^slownik-.*\.md$/i) });
    list.push({ id: 'ch1', label: 'Rozdział 01 (A1–C1)', done: any('rozdzialy', /^01-.*\.md$/i) });
  }
  list.push({ id: 'struct', label: 'Struktura dla panelu (struktura.json)', done: has(STRUCT_FILE) });
  return list;
}

function publicJob() {
  const j = state().job;
  if (!j) return null;
  return { ...j, log: j.log.slice(-60), steps: steps(j) };
}

export function getNewProjectJob() { return publicJob(); }

export function startNewProject({ tech, slug: rawSlug, values }) {
  const cur = state().job;
  if (cur?.status === 'running') throw new Error(`Trwa już tworzenie projektu „${cur.tech}”. Poczekaj albo je przerwij.`);
  tech = String(tech || '').trim().slice(0, 120);
  if (!tech) throw new Error('Podaj, czego chcesz się nauczyć.');
  const slug = slugify(rawSlug || tech);
  if (!slug) throw new Error('Nie da się zrobić nazwy folderu z tej nazwy – podaj ją ręcznie.');
  const root = scanRoot();
  const finalDir = path.join(root, slug);
  if (fs.existsSync(finalDir)) throw new Error(`Folder ${finalDir} już istnieje. Wybierz inną nazwę folderu.`);
  if (listProjectDefs().defs.some((d) => d.id === slug)) throw new Error(`Projekt o id „${slug}” już istnieje.`);

  const clean = Object.fromEntries(INTENT_FIELDS.map((f) => [f.id, String(values?.[f.id] ?? '').trim().slice(0, 4000)]));
  const mode = skillModeOf(clean.tryb);
  const workDir = path.join(root, `.nowy-${slug}`);
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });
  writeIntent({ name: tech, path: workDir }, clean);

  const settings = generatorSettings();
  const skill = skillBody();
  const prompt = buildPrompt({ tech, slug, values: clean, mode, skill: skill.text, finalDir });
  const allowed = ['Read', 'Glob', 'Grep', 'Write(./**)', 'Edit(./**)'];
  if (settings.allowWeb) allowed.push('WebSearch', 'WebFetch');
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--strict-mcp-config',
    '--allowedTools', ...allowed, '--disallowedTools', 'Bash', 'PowerShell'];
  if (settings.model) args.push('--model', settings.model);

  const job = {
    tech, slug, mode, workDir, finalDir, status: 'running',
    startedAt: new Date().toISOString(), finishedAt: null, error: null, result: null, cost: null,
    log: [skill.file ? `Skill: ${skill.file}` : 'Nie znaleziono skilla nauka-technologii – używam instrukcji zastępczych.', 'Uruchamiam Claude Code…'],
  };
  const add = (line) => { job.log.push(line); if (job.log.length > 300) job.log.shift(); };

  let proc;
  try {
    proc = spawn(settings.claudePath, args, { cwd: /* turbopackIgnore: true */ workDir, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) {
    fs.rmSync(workDir, { recursive: true, force: true });
    throw new Error(`Nie mogę uruchomić Claude Code (${settings.claudePath}): ${e.message}`);
  }
  const s = state();
  s.job = job; s.proc = proc;

  let buf = '', stderr = '';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      let ev;
      try { ev = JSON.parse(line); } catch { continue; }
      if (ev.type === 'system' && ev.subtype === 'init') add(`Sesja wystartowała (model: ${ev.model || '?'})`);
      else if (ev.type === 'assistant') {
        for (const c of ev.message?.content || []) {
          if (c.type === 'tool_use') add(summarizeTool(c.name, c.input));
          else if (c.type === 'text' && c.text?.trim()) add(`💬 ${c.text.trim().slice(0, 200)}`);
        }
      } else if (ev.type === 'result') {
        job.result = ev.result || null;
        job.cost = typeof ev.total_cost_usd === 'number' ? ev.total_cost_usd : null;
        if (ev.is_error) job.error = ev.result || ev.subtype || 'Błąd sesji';
      }
    }
  });
  proc.stderr.setEncoding('utf8');
  proc.stderr.on('data', (d) => { stderr += d; if (stderr.length > 4000) stderr = stderr.slice(-4000); });
  proc.on('error', (e) => { job.error = `Nie mogę uruchomić Claude Code: ${e.message}`; });
  proc.on('close', (code) => {
    clearTimeout(s.timer);
    s.proc = null;
    job.finishedAt = new Date().toISOString();
    if (job.status === 'cancelled') { add('Przerwano.'); return; }
    const err = job.error || finish(job);
    if (err) {
      job.status = 'error';
      job.error = stderr.trim() && !job.result ? `${err}\n${stderr.trim().slice(-600)}` : err;
      add(`Błąd: ${job.error}`);
      add(`Pliki zostały w ${workDir} – możesz je obejrzeć albo usunąć przyciskiem „Odrzuć”.`);
    } else {
      job.status = 'done';
      add('Gotowe ✓ Projekt jest w panelu.');
    }
  });
  s.timer = setTimeout(() => { add('Przekroczono limit 30 minut – przerywam.'); cancelNewProject(); }, TIMEOUT_MS);

  proc.stdin.end(prompt, 'utf8');
  return publicJob();
}

/** Sprawdza wynik i przenosi folder roboczy na docelowy. Zwraca opis błędu albo null. */
function finish(job) {
  const f = path.join(job.workDir, STRUCT_FILE);
  if (!fs.existsSync(f)) return 'Claude zakończył pracę, ale nie zapisał struktura.json.';
  let data;
  try { data = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch (e) { return `struktura.json nie jest poprawnym JSON: ${e.message}`; }
  if (data.slug !== job.slug) { data.slug = job.slug; }
  const bad = validateStruct(data);
  if (bad) return `struktura.json ma zły format: ${bad}`;
  data.tech ||= job.tech;
  fs.writeFileSync(f, JSON.stringify(data, null, 2), 'utf8');
  if (fs.existsSync(job.finalDir)) return `Folder ${job.finalDir} pojawił się w międzyczasie – zostawiam wynik w ${job.workDir}.`;
  try { fs.renameSync(job.workDir, job.finalDir); } catch (e) { return `Nie mogę przenieść folderu: ${e.message}`; }
  job.chapters = data.chapters.length;
  job.topics = data.chapters.reduce((n, c) => n + c.topics.length, 0);
  return null;
}

export function cancelNewProject() {
  const s = state();
  const j = s.job;
  if (!j || j.status !== 'running') return publicJob();
  j.status = 'cancelled';
  j.finishedAt = new Date().toISOString();
  clearTimeout(s.timer);
  if (s.proc?.pid) {
    if (process.platform === 'win32') execFile('taskkill', ['/PID', String(s.proc.pid), '/T', '/F'], () => {});
    else s.proc.kill('SIGTERM');
  }
  return publicJob();
}

/** Usuwa folder roboczy nieudanego/przerwanego zadania i czyści stan. */
export function discardNewProject() {
  const s = state();
  const j = s.job;
  if (!j) return null;
  if (j.status === 'running') throw new Error('Najpierw przerwij tworzenie projektu.');
  if (j.status !== 'done') {
    // Proces po taskkill może jeszcze chwilę trzymać pliki – spróbuj kilka razy.
    try { fs.rmSync(j.workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
    catch (e) { throw new Error(`Nie mogę usunąć ${j.workDir}: ${e.message}`); }
  }
  s.job = null;
  return null;
}
