// Pytania do agenta o czytany temat: claude -p w tle (tylko odczyt + sieć), odpowiedź zapisywana w bazie.
import { spawn, execFile } from 'node:child_process';
import { getTopicContent, markdownToHtml } from './content.js';
import { readIntent, INTENT_FIELDS } from './intent.js';
import { generatorSettings } from './generator.js';
import { addQuestion, updateQuestion, getQuestions } from './db.js';

const TIMEOUT_MS = 10 * 60 * 1000;
const procs = () => (globalThis.__askProcs ||= new Map());

function buildPrompt(project, chapter, topic, question) {
  const content = getTopicContent(project, topic);
  const intent = readIntent(project);
  const intentText = intent.exists
    ? INTENT_FIELDS.map((f) => `- ${f.label}: ${intent.values[f.id] || '—'}`).join('\n')
    : '(brak – przyjmij: dorosły, uczy się praktycznie)';
  const earlier = getQuestions(topic.key).filter((q) => q.status === 'done').slice(-5)
    .map((q) => `**Pytanie:** ${q.question}\n**Odpowiedź:** ${q.answer}`).join('\n\n');

  return `Jesteś cierpliwym mentorem w aplikacji do nauki „Nauka”. Uczeń czyta materiał tematu i zadaje pytanie. Odpowiedz na nie.

# Projekt i temat
- Dziedzina: ${project.title || project.name}
- Rozdział: ${chapter ? `${chapter.num} – ${chapter.name}` : '—'}
- Temat: ${topic.title}
- Folder projektu (bieżący katalog): ${project.path} – możesz czytać inne pliki bazy wiedzy, jeśli to pomoże.

# Intencja ucznia
${intentText}

# Treść tematu, który uczeń czyta
${content ? content.markdown : '(Temat nie ma jeszcze treści – odpowiadaj z własnej wiedzy.)'}
${earlier ? `\n# Wcześniejsze pytania ucznia do tego tematu\n${earlier}\n` : ''}
# Pytanie ucznia
${question}

# Jak odpowiadać
- Po polsku, w Markdown (bloki kodu z językiem, listy, tabele gdy pomagają).
- Konkretnie i zwięźle: zacznij od bezpośredniej odpowiedzi, potem krótkie wyjaśnienie i, jeśli pasuje, mały przykład (kod przy programowaniu; zdania, dialog lub tabela przy języku obcym i innych dziedzinach).
- Odwołuj się do treści tematu, gdy to pomaga („jak w sekcji o …”). Jeśli pytanie wykracza poza temat, odpowiedz i tak.
- Dopasuj odpowiedź do rodzaju nauki z intencji. Gdy to nie technologia / programowanie: Nie rób żadnych analogii ani porównań do programowania, IT czy kodu (żadnych „jak w programowaniu”, funkcji, kompilatorów, bloków kodu), nawet jeśli styl lub tło ucznia wspominają programowanie – takie sformułowanie w stylu (np. „jak w książkach do nauki programowania”) oznacza tylko sposób tłumaczenia: prosto, krok po kroku, z przykładami. Porównuj wyłącznie z tym, co pasuje do dziedziny (przy języku obcym: z językiem polskim, innymi językami, codziennymi sytuacjami).
- Jeśli fakty mogą być nieaktualne (wersje, API), sprawdź je w sieci (WebSearch/WebFetch).
- Nie zmieniaj żadnych plików. Odpowiedź napisz jako swoją ostatnią wiadomość, bez wstępów typu „Oto odpowiedź”.`;
}

export function askQuestion({ project, chapter, topic, question }) {
  const q = addQuestion(topic.key, question);
  const settings = generatorSettings();
  const allowed = ['Read', 'Glob', 'Grep'];
  if (settings.allowWeb) allowed.push('WebSearch', 'WebFetch');
  const args = ['-p', '--output-format', 'json', '--strict-mcp-config',
    '--allowedTools', ...allowed, '--disallowedTools', 'Bash', 'PowerShell', 'Write', 'Edit', 'NotebookEdit'];
  if (settings.model) args.push('--model', settings.model);

  let proc;
  try {
    proc = spawn(settings.claudePath, args, { cwd: /* turbopackIgnore: true */ project.path, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (e) {
    return updateQuestion(topic.key, q.id, { status: 'error', error: `Nie mogę uruchomić Claude Code: ${e.message}` });
  }
  procs().set(q.id, proc);
  let out = '', err = '';
  proc.stdout.setEncoding('utf8'); proc.stdout.on('data', (d) => { out += d; });
  proc.stderr.setEncoding('utf8'); proc.stderr.on('data', (d) => { err += d; if (err.length > 4000) err = err.slice(-4000); });
  const timer = setTimeout(() => kill(q.id), TIMEOUT_MS);
  proc.on('error', (e) => { err += `\n${e.message}`; });
  proc.on('close', (code) => {
    clearTimeout(timer);
    procs().delete(q.id);
    if (!getQuestions(topic.key).some((x) => x.id === q.id)) return; // usunięte w trakcie
    let res = null;
    try { res = JSON.parse(out.trim().split('\n').pop()); } catch { /* brak JSON */ }
    const answeredAt = new Date().toISOString();
    if (res && !res.is_error && res.result?.trim()) updateQuestion(topic.key, q.id, { status: 'done', answer: res.result.trim(), answeredAt });
    else updateQuestion(topic.key, q.id, {
      status: 'error', answeredAt,
      error: (res?.is_error && res.result) || err.trim().slice(-600) || `Claude zakończył pracę (kod ${code}) bez odpowiedzi.`,
    });
  });
  proc.stdin.end(buildPrompt(project, chapter, topic, question), 'utf8');
  return q;
}

/** Przerywa liczenie odpowiedzi (np. gdy pytanie zostało usunięte). */
export function kill(id) {
  const p = procs().get(id);
  if (!p?.pid) return;
  if (process.platform === 'win32') execFile('taskkill', ['/PID', String(p.pid), '/T', '/F'], () => {});
  else p.kill('SIGTERM');
}

export const isRunning = (id) => procs().has(id);

/** Lista pytań tematu (od najnowszego) z odpowiedzią w HTML. Pytania bez działającego procesu (restart) → błąd. */
export function listQuestions(key) {
  return getQuestions(key).map((q) => {
    if (q.status === 'pending' && !isRunning(q.id)) {
      q = updateQuestion(key, q.id, { status: 'error', error: 'Przerwane (aplikacja została uruchomiona ponownie). Zadaj pytanie jeszcze raz.' });
    }
    return { ...q, answerHtml: q.answer ? markdownToHtml(q.answer) : null };
  }).reverse();
}
