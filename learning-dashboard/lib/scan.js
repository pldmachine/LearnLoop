// Skanuje bazy wiedzy utworzone skillem "nauka-technologii":
//   <projekt>/README.md            – plan (tabele z rozdziałami), postęp
//   <projekt>/rozdzialy/NN-*.md     – rozdziały; tematy = nagłówki "## "
import fs from 'node:fs';
import path from 'node:path';
import { migrateKeys } from './db.js';

const CONFIG_PATH = process.env.LEARNING_CONFIG || path.join(/* turbopackIgnore: true */ process.cwd(), 'config', 'projects.json');
const LEVEL_RE = /^(A1|A2|B1|B2|C1)\b/;
// Nagłówki "## ", które nie są materiałem do powtarzania
const SKIP_TOPIC_RE = /^[^\p{L}\d]*(tematy|spis treści|ściąga|pułapki|ćwiczenia|test|testy|słownik|materiały|dodatkowe materiały|podsumowanie|nawigacja|historia)(?![\p{L}\d])|🧪|🏋|📋|⚠️/iu;
// Numer tematu w nagłówku, np. "1.1 Typy danych" albo "3.10. Generyki"
const NUM_RE = /^(\d+(?:\.\d+)+)\.?\s+(.+)$/;
// Tytuł rozdziału z H1 bez przedrostka "Rozdział 1:" / "01 –"
const cleanChapterTitle = (t) => t.replace(/^rozdział\s+\d+\s*[:.–—-]\s*/i, '').replace(/^\d{1,3}\s*[:.–—-]\s+/, '').trim();

export function slugify(s) {
  return s
    .normalize('NFKD')
    .replace(/ł/g, 'l').replace(/Ł/g, 'L')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (e) {
    return { scanRoots: [], projects: [], error: `Nie mogę odczytać ${CONFIG_PATH}: ${e.message}` };
  }
}

export const STRUCT_FILE = 'struktura.json';
export const STRUCT_FORMAT = 'nauka-technologii/v1';

function isKnowledgeBase(dir) {
  return ['README.md', 'rozdzialy', STRUCT_FILE].some((f) => fs.existsSync(path.join(dir, f)));
}

function readStruct(dir) {
  const f = path.join(dir, STRUCT_FILE);
  if (!fs.existsSync(f)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
    return validateStruct(data) ? null : data;
  } catch { return null; }
}

/** Zwraca opis błędu albo null, gdy plik ma poprawny format. */
export function validateStruct(d) {
  if (!d || typeof d !== 'object') return 'To nie jest obiekt JSON.';
  if (d.format !== STRUCT_FORMAT) return `Pole "format" musi mieć wartość "${STRUCT_FORMAT}".`;
  if (typeof d.slug !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(d.slug)) return 'Pole "slug" musi być małymi literami/cyframi/myślnikami.';
  if (!Array.isArray(d.chapters)) return 'Brak tablicy "chapters".';
  for (const ch of d.chapters) {
    if (!ch || ch.id === undefined || !Array.isArray(ch.topics)) return 'Każdy rozdział potrzebuje "id" i tablicy "topics".';
    for (const t of ch.topics) if (!t || t.id === undefined || !t.title) return `Temat w rozdziale ${ch.id} bez "id" lub "title".`;
  }
  return null;
}

/** Ścieżka, pod którą zapisywany jest importowany projekt. */
export function importTargetDir(slug) {
  const cfg = readConfig();
  const root = (cfg.scanRoots || [])[0];
  if (!root) throw new Error('Brak scanRoots w config/projects.json.');
  return path.join(root, slug);
}

/** Lista projektów: jawnie skonfigurowane + wykryte w scanRoots (bez duplikatów ścieżek). */
export function listProjectDefs() {
  const cfg = readConfig();
  const defs = [];
  const seenPaths = new Set();
  const seenIds = new Set();
  const norm = (p) => path.resolve(p).toLowerCase();

  for (const p of cfg.projects || []) {
    if (!p?.path) continue;
    const id = p.id || readStruct(p.path)?.slug || slugify(p.name || path.basename(p.path));
    defs.push({ id, name: p.name || path.basename(p.path), path: p.path });
    seenPaths.add(norm(p.path));
    seenIds.add(id);
  }
  for (const root of cfg.scanRoots || []) {
    let entries = [];
    try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith('.') || e.name === 'node_modules') continue;
      const full = path.join(root, e.name);
      if (seenPaths.has(norm(full)) || norm(full) === norm(process.cwd()) || !isKnowledgeBase(full)) continue;
      const st = readStruct(full);
      let id = st?.slug || slugify(e.name);
      while (seenIds.has(id)) id += '-2';
      defs.push({ id, name: st?.tech || e.name, path: full, discovered: true });
      seenPaths.add(norm(full));
      seenIds.add(id);
    }
  }
  return { defs, configError: cfg.error, configPath: CONFIG_PATH };
}

function stripMd(s) {
  return s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // linki
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitRow(line) {
  const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|');
  return cells.map((c) => c.trim());
}

function parseReadme(text) {
  const lines = text.split(/\r?\n/);
  const title = (lines.find((l) => /^#\s/.test(l)) || '').replace(/^#\s+/, '').trim();
  const progressMatch = text.match(/Postęp całkowity\s*\|\s*\**\s*(\d+)\s*%/i);
  const updatedMatch = text.match(/Ostatnia aktualizacja:\**\s*([0-9]{4}-[0-9]{2}-[0-9]{2})/i);

  const chapters = [];
  let part = null;
  for (const line of lines) {
    const h = line.match(/^###\s+(.+)/);
    if (h) { part = stripMd(h[1]); continue; }
    if (/^##\s/.test(line)) { part = null; }
    const m = line.match(/^\|\s*(\d{1,3})\s*\|/);
    if (!m) continue;
    const c = splitRow(line);
    const linkMatch = (c[1] || '').match(/\]\(([^)]+)\)/);
    chapters.push({
      num: m[1].padStart(2, '0'),
      name: stripMd(c[1] || ''),
      file: linkMatch ? decodeURI(linkMatch[1]) : null,
      status: stripMd(c[2] || ''),
      level: stripMd(c[3] || ''),
      percent: stripMd(c[4] || ''),
      plannedTopics: stripMd(c[5] || ''),
      part,
    });
  }
  return {
    title,
    progress: progressMatch ? Number(progressMatch[1]) : null,
    updated: updatedMatch ? updatedMatch[1] : null,
    chapters,
  };
}

function parseChapterFile(text) {
  const lines = text.split(/\r?\n/);
  const title = cleanChapterTitle(stripMd((lines.find((l) => /^#\s/.test(l)) || '').replace(/^#\s+/, '')));
  const topics = [];
  let inCode = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) { inCode = !inCode; continue; }
    if (inCode) continue;
    const m = line.match(/^##\s+(.+?)(?:\s+#+)?\s*$/);
    if (!m) continue;
    const heading = stripMd(m[1]);
    if (SKIP_TOPIC_RE.test(heading)) continue;
    const lvl = heading.match(LEVEL_RE);
    const num = heading.match(NUM_RE);
    topics.push({ title: heading, level: lvl ? lvl[1] : null, num: num ? num[1] : null });
  }
  // Gdy rozdział ma tematy numerowane (1.1, 1.2…) albo poziomy (A1…C1), pozostałe nagłówki to nie tematy.
  const structured = topics.filter((t) => t.num || t.level);
  return { title, topics: structured.length ? structured : topics };
}

function listChapterFiles(projectPath) {
  const dir = path.join(projectPath, 'rozdzialy');
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.md')).map((f) => path.join(dir, f));
  } catch {
    try {
      files = fs.readdirSync(projectPath)
        .filter((f) => /^\d{1,3}-.*\.md$/i.test(f))
        .map((f) => path.join(projectPath, f));
    } catch { /* brak folderu */ }
  }
  return files.sort();
}

// Klucz tematu: numerowany ("1.1") → "<projekt>/1.1" (tak samo jak id w struktura.json),
// pozostałe → "<projekt>/<rozdział>/<slug nagłówka>". legacyKey = stary klucz (do przeniesienia historii).
function uniqueKeys(topics, prefix, projectId) {
  const used = new Map();
  const uniq = (k) => { const n = (used.get(k) || 0) + 1; used.set(k, n); return n > 1 ? `${k}-${n}` : k; };
  return topics.map((t) => {
    const slugKey = uniq(`${prefix}/${slugify(t.title) || 'temat'}`);
    const key = t.num ? uniq(`${projectId}/${t.num}`) : slugKey;
    return { ...t, key, legacyKey: key !== slugKey ? slugKey : undefined };
  });
}

/** Pełny projekt: rozdziały + tematy z kluczami do bazy powtórek. */
export function scanProject(def) {
  const exists = fs.existsSync(def.path);
  const result = { ...def, exists, title: def.name, source: 'README.md', mode: 'nauka', progress: null, updated: null, chapters: [], warnings: [] };
  if (!exists) { result.warnings.push(`Folder nie istnieje: ${def.path}`); return result; }

  const struct = readStruct(def.path);
  if (struct) return fromStruct(result, struct);

  const readmePath = path.join(def.path, 'README.md');
  let readme = { title: '', progress: null, updated: null, chapters: [] };
  if (fs.existsSync(readmePath)) readme = parseReadme(fs.readFileSync(readmePath, 'utf8'));
  else result.warnings.push('Brak README.md – rozdziały tylko z plików.');
  if (readme.title) result.title = readme.title;
  result.progress = readme.progress;
  result.updated = readme.updated;

  const files = listChapterFiles(def.path);
  const byNum = new Map();
  for (const f of files) {
    const m = path.basename(f).match(/^(\d{1,3})/);
    byNum.set(m ? m[1].padStart(2, '0') : path.basename(f, '.md'), f);
  }

  const chapters = [];
  const usedFiles = new Set();
  for (const row of readme.chapters) {
    let file = byNum.get(row.num) || null;
    if (!file && row.file) {
      const candidate = path.join(def.path, row.file);
      if (fs.existsSync(candidate)) file = candidate;
    }
    if (file) usedFiles.add(file);
    chapters.push(buildChapter(def, row, file));
  }
  for (const [num, file] of byNum) {
    if (usedFiles.has(file)) continue;
    chapters.push(buildChapter(def, { num, name: '', part: null }, file));
  }
  chapters.sort((a, b) => a.num.localeCompare(b.num, undefined, { numeric: true }));
  result.chapters = chapters;
  migrateKeys(chapters.flatMap((c) => c.topics.filter((t) => t.legacyKey).map((t) => [t.legacyKey, t.key])));
  return result;
}

function buildChapter(def, row, file) {
  const prefix = `${def.id}/${row.num}`;
  let topics = [];
  let name = row.name;
  if (file) {
    const parsed = parseChapterFile(fs.readFileSync(file, 'utf8'));
    if (!name) name = parsed.title || path.basename(file, '.md');
    topics = parsed.topics;
  } else if (row.plannedTopics) {
    topics = row.plannedTopics
      .split(/\s*[,;·•]\s*/)
      .filter(Boolean)
      .map((t) => ({ title: t, level: null, planned: true }));
  }
  return {
    num: row.num,
    name: name || row.num,
    part: row.part || null,
    status: row.status || (file ? '' : ''),
    level: row.level || '',
    percent: row.percent || '',
    file,
    hasFile: Boolean(file),
    topics: uniqueKeys(topics, prefix, def.id),
  };
}

function fromStruct(result, d) {
  result.source = STRUCT_FILE;
  result.mode = d.tryb || 'nauka';
  if (d.tech) result.title = d.tech;
  result.updated = d.updated || null;
  result.progress = typeof d.progress === 'number' ? d.progress : null;
  result.chapters = d.chapters.map((ch) => ({
    num: String(ch.id),
    name: ch.title || String(ch.id),
    part: ch.part || null,
    status: ch.status || '',
    level: ch.level || '',
    percent: ch.percent !== undefined && ch.percent !== null && ch.percent !== '' ? `${ch.percent}`.replace(/%?$/, '%') : '',
    file: ch.file ? path.join(result.path, ch.file) : null,
    hasFile: ch.planned !== true,
    topics: ch.topics.map((t) => ({
      title: t.title,
      level: t.level || null,
      planned: t.planned === true,
      num: /^\d+(\.\d+)+$/.test(String(t.id)) ? String(t.id) : null,
      key: `${result.id}/${t.id}`,
    })),
  }));
  return result;
}

/** Odstępy powtórek w dniach – z config/projects.json (intervalsDays). */
export function getIntervals() {
  const v = readConfig().intervalsDays;
  return Array.isArray(v) && v.length && v.every((n) => Number.isFinite(n) && n > 0) ? v : [1, 3, 7, 14, 30, 90];
}

/** Projekt + temat po id projektu i id tematu (część klucza po "<projekt>/"). */
export function findProjectTopic(projectId, topicId) {
  const def = listProjectDefs().defs.find((d) => d.id === projectId);
  if (!def) return null;
  const project = scanProject(def);
  const key = `${project.id}/${topicId}`;
  for (const ch of project.chapters) {
    const topic = ch.topics.find((t) => t.key === key);
    if (topic) return { project, chapter: ch, topic };
  }
  return { project, chapter: null, topic: null };
}

export { NUM_RE, cleanChapterTitle };

export function scanAll() {
  const { defs, configError, configPath } = listProjectDefs();
  return { projects: defs.map(scanProject), configError, configPath };
}

/** Szuka tematu po kluczu "<projekt>/<...>"; zwraca opis do wyświetlenia albo null. */
export function findTopic(key) {
  if (!key) return null;
  const projectId = key.split('/')[0];
  const def = listProjectDefs().defs.find((d) => d.id === projectId);
  if (!def) return null;
  const p = scanProject(def);
  for (const ch of p.chapters) for (const t of ch.topics) {
    if (t.key === key) {
      return { key, title: t.title, level: t.level || null, chapter: `${ch.num} ${ch.name}`, projectId: p.id, projectName: p.name };
    }
  }
  return null;
}
