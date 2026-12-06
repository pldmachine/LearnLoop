// Generowanie treści tematu w tle przez Claude Code CLI (claude -p), na zalogowanym koncie użytkownika.
// Jedno zadanie naraz. Stan zadań trzymany w pamięci serwera (globalThis), postęp z --output-format stream-json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { readConfig } from './scan.js';
import { contentIndex, getTopicContent, topicFilePath, topicIdOf, TOPICS_DIR } from './content.js';
import { readIntent, INTENT_FIELDS, INTENT_FILE } from './intent.js';
import { lengthById, archiveCurrent } from './versions.js';

export const SKILL_NAME = 'nauka-temat';
export const SKILL_PATH = path.join(os.homedir(), '.claude', 'skills', SKILL_NAME, 'SKILL.md');
const TIMEOUT_MS = 20 * 60 * 1000;

const jobs = () => (globalThis.__genJobs ||= new Map());

export function generatorSettings() {
  const g = readConfig().generator || {};
  const localClaude = path.join(os.homedir(), '.local', 'bin', 'claude.exe');
  return {
    claudePath: g.claudePath || (fs.existsSync(localClaude) ? localClaude : 'claude'),
    model: g.model || '',
    allowWeb: g.allowWeb !== false,
  };
}

export function readSkill() {
  try { return fs.readFileSync(SKILL_PATH, 'utf8'); } catch { return ''; }
}
export function writeSkill(text) {
  fs.mkdirSync(path.dirname(SKILL_PATH), { recursive: true });
  fs.writeFileSync(SKILL_PATH, text, 'utf8');
}
const skillBody = () => readSkill().replace(/^---[\s\S]*?---\s*/, '').trim();

function planText(project, current, idx) {
  const lines = [];
  for (const ch of project.chapters) {
    lines.push(`- Rozdział ${ch.num}: ${ch.name}`);
    for (const t of ch.topics) {
      const mark = idx.has(t) ? ' [ma treść]' : '';
      const here = t.key === current.key ? '   ← TEN TEMAT GENERUJESZ' : '';
      lines.push(`  - ${t.title}${mark}${here}`);
    }
  }
  return lines.join('\n');
}

// Długość wybiera się przy generowaniu tematu (pasek nad treścią); domyślnie ostatnio użyta, a bez historii – średnia.
export function defaultLength() {
  return 'sredni';
}

export function buildPrompt(project, chapter, topic, note, lengthId) {
  const idx = contentIndex(project);
  const id = topicIdOf(project, topic);
  const outRel = path.relative(project.path, topicFilePath(project, topic)).replace(/\\/g, '/');
  const intent = readIntent(project);
  const intentText = intent.exists
    ? INTENT_FIELDS.map((f) => `- ${f.label}: ${intent.values[f.id] || '—'}`).join('\n')
    : '(brak pliku intencja.md – przyjmij: dorosły, uczy się praktycznie, styl prosty i konkretny)';
  const existing = getTopicContent(project, topic);
  const existingNote = existing
    ? `Ten temat ma już treść w pliku \`${path.relative(project.path, existing.file).replace(/\\/g, '/')}\`${existing.source === 'chapter' ? ' (sekcja tematu w pliku rozdziału)' : ''}. Przeczytaj ją: zachowaj to, co dobre, popraw i uzupełnij według instrukcji i uwag.`
    : 'Ten temat nie ma jeszcze treści.';
  const skill = skillBody() || 'Napisz rzetelny, dobrze zorganizowany materiał do nauki tego tematu po polsku.';
  const len = lengthById(lengthId) || lengthById(defaultLength(project));

  return `Jesteś autorem materiałów do nauki w aplikacji „Nauka”. Twoje zadanie: napisać treść JEDNEGO tematu jako plik Markdown.

# Instrukcje pisania tematu (skill ${SKILL_NAME})
${skill}

# Projekt
- Dziedzina / nazwa: ${project.title || project.name}
- Folder projektu (bieżący katalog): ${project.path}
- Ustawienia nauki są w pliku \`${INTENT_FILE}\` (poniżej ich treść).

# Intencja ucznia
${intentText}

# Plan całego projektu
${planText(project, topic, idx)}

Tematy oznaczone [ma treść] mają już materiał: w folderze \`${TOPICS_DIR}/\` (plik \`<id tematu>.md\`) albo jako sekcja w plikach rozdziałów (\`rozdzialy/\`, \`czesci/\`). Czytaj je tylko wtedy, gdy potrzebujesz: żeby nie powtarzać treści i żeby odesłać do nich zdaniem („więcej w temacie 1.3”). Nie omawiaj szczegółowo tematów, które mają osobne miejsce w planie.

# Długość i stopień zaawansowania tej wersji
${len.prompt}
Długość decyduje o głębokości: im dłuższy temat, tym więcej dokładniejszych i bardziej zaawansowanych elementów. Ta wskazówka ma pierwszeństwo przed wskazówkami o długości z intencji i skilla.

# Zadanie
- Temat: **${topic.title}** (id: ${id}), rozdział: ${chapter ? `${chapter.num} – ${chapter.name}` : '—'}.
- ${existingNote}
- Zapisz wynik narzędziem Write do pliku \`${outRel}\` (ścieżka względna do bieżącego katalogu). Zapisz cały temat w jednym pliku, nadpisując poprzednią wersję. Nie twórz ani nie zmieniaj innych plików.
- Plik zacznij od nagłówka \`# ${topic.title}\`. Pisz po polsku, w Markdown (tabele, bloki kodu z językiem, cytaty \`> ⚠️\` na pułapki).
- Dopasuj materiał do rodzaju nauki z intencji. Gdy to nie programowanie (np. język obcy), zamiast przykładów kodu daj przykłady właściwe dla dziedziny (zdania z tłumaczeniem, dialogi, wymowa, tabele odmian, ćwiczenia), a porównania odnoś do tego, co uczeń zna w tej dziedzinie (np. język polski). Nie rób żadnych analogii ani porównań do programowania, IT czy kodu (żadnych „jak w programowaniu”, funkcji, kompilatorów, bloków kodu), nawet jeśli styl lub tło ucznia wspominają programowanie – takie sformułowanie w stylu (np. „jak w książkach do nauki programowania”) oznacza tylko sposób tłumaczenia: prosto, krok po kroku, z przykładami. Porównuj wyłącznie z tym, co pasuje do dziedziny (przy języku obcym: z językiem polskim, innymi językami, codziennymi sytuacjami). Ta zasada ma pierwszeństwo przed instrukcjami skilla o porównaniach i ramkach „Jak to wygląda w …”.
- Jeśli fakty mogą być nieaktualne (wersje, API, zalecane narzędzia), sprawdź je w sieci (WebSearch/WebFetch), jeśli masz te narzędzia.
${note ? `\n# Dodatkowe uwagi ucznia do tej wersji\n${note}\n` : ''}
Na końcu odpowiedz jednym krótkim zdaniem po polsku, co zapisałeś.`;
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

function publicJob(j) {
  if (!j) return null;
  const { proc, timer, ...rest } = j;
  return { ...rest, log: rest.log.slice(-40) };
}

export function getJob(key) { return publicJob(jobs().get(key)); }
export function runningJob() {
  for (const j of jobs().values()) if (j.status === 'running') return publicJob(j);
  return null;
}

export function startGeneration({ project, chapter, topic, note, length }) {
  const running = runningJob();
  if (running) throw new Error(`Trwa już generowanie tematu „${running.title}”. Poczekaj albo je przerwij.`);
  const settings = generatorSettings();
  const lengthId = lengthById(length) ? length : defaultLength(project);
  const prompt = buildPrompt(project, chapter, topic, note, lengthId);
  // Zachowaj obecną treść w historii, zanim Claude ją nadpisze
  try { archiveCurrent(project, topic); } catch { /* brak treści */ }
  const out = topicFilePath(project, topic);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const before = fs.existsSync(out) ? fs.statSync(out).mtimeMs : 0;

  const allowed = ['Read', 'Glob', 'Grep', `Write(./${TOPICS_DIR}/**)`, `Edit(./${TOPICS_DIR}/**)`];
  if (settings.allowWeb) allowed.push('WebSearch', 'WebFetch');
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--strict-mcp-config',
    '--allowedTools', ...allowed, '--disallowedTools', 'Bash', 'PowerShell'];
  if (settings.model) args.push('--model', settings.model);

  const job = {
    key: topic.key, title: topic.title, projectId: project.id, status: 'running',
    length: lengthId, note: note || '',
    startedAt: new Date().toISOString(), finishedAt: null, log: ['Uruchamiam Claude Code…'], error: null, result: null, cost: null,
  };
  let proc;
  try {
    proc = spawn(/* turbopackIgnore: true */ settings.claudePath, args, { cwd: /* turbopackIgnore: true */ project.path, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) {
    throw new Error(`Nie mogę uruchomić Claude Code (${settings.claudePath}): ${e.message}`);
  }
  job.proc = proc;
  jobs().set(topic.key, job);

  const add = (line) => { job.log.push(line); if (job.log.length > 200) job.log.shift(); };
  let buf = '';
  let stderr = '';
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
    clearTimeout(job.timer);
    job.finishedAt = new Date().toISOString();
    const written = fs.existsSync(out) && fs.statSync(out).mtimeMs > before;
    if (job.status === 'cancelled') { add('Przerwano.'); }
    else if (written && !job.error) {
      job.status = 'done';
      try { archiveCurrent(project, topic, { length: lengthId, note, createdAt: job.finishedAt }); } catch (e) { add(`Nie zapisano historii: ${e.message}`); }
      add('Gotowe ✓');
    }
    else {
      job.status = 'error';
      job.error = job.error || (stderr.trim() ? stderr.trim().slice(-600) : written ? null : `Claude zakończył pracę (kod ${code}), ale nie zapisał pliku tematu.`);
      add(`Błąd: ${job.error}`);
    }
    delete job.proc;
  });
  job.timer = setTimeout(() => { add('Przekroczono limit 20 minut – przerywam.'); cancelGeneration(topic.key); }, TIMEOUT_MS);

  proc.stdin.end(prompt, 'utf8');
  return publicJob(job);
}

export function cancelGeneration(key) {
  const j = jobs().get(key);
  if (!j || j.status !== 'running') return publicJob(j);
  j.status = 'cancelled';
  j.finishedAt = new Date().toISOString();
  if (j.proc?.pid) {
    if (process.platform === 'win32') execFile('taskkill', ['/PID', String(j.proc.pid), '/T', '/F'], () => {});
    else j.proc.kill('SIGTERM');
  }
  return publicJob(j);
}
