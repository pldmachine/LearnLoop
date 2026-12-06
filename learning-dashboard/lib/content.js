// Treść tematów do trybu nauki.
// Kolejność źródeł: 1) <projekt>/tematy/<id>.md (wygenerowane / pisane ręcznie),
//                   2) sekcja w plikach rozdziałów (rozdzialy/, czesci/, NN-*.md) z nagłówkiem "## <numer> …" albo tytułem tematu.
import fs from 'node:fs';
import path from 'node:path';
import { renderHtml } from '@tanstack/markdown/html';
import hljs from 'highlight.js';

export const TOPICS_DIR = 'tematy';
const CHAPTER_DIRS = ['rozdzialy', 'czesci'];

export const topicIdOf = (project, topic) => topic.key.slice(project.id.length + 1);
export const topicFileName = (id) => `${String(id).replace(/[\\/:*?"<>|]+/g, '__')}.md`;
export const topicFilePath = (project, topic) => path.join(project.path, TOPICS_DIR, topicFileName(topicIdOf(project, topic)));

function listMarkdownSources(projectPath) {
  const files = [];
  for (const d of CHAPTER_DIRS) {
    try {
      for (const f of fs.readdirSync(path.join(/* turbopackIgnore: true */ projectPath, d))) if (f.toLowerCase().endsWith('.md')) files.push(path.join(/* turbopackIgnore: true */ projectPath, d, f));
    } catch { /* brak folderu */ }
  }
  try {
    for (const f of fs.readdirSync(projectPath)) if (/^\d{1,3}-.*\.md$/i.test(f)) files.push(path.join(projectPath, f));
  } catch { /* brak folderu */ }
  return files.sort();
}

const norm = (s) => s.toLowerCase().replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim();

/** Wycina sekcje z plików rozdziałów: [{ file, level, num, title, start, end }] (indeksy linii). */
function indexSections(file) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const heads = [];
  let inCode = false;
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) { inCode = !inCode; return; }
    if (inCode) return;
    const m = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (m) heads.push({ i, level: m[1].length, text: m[2] });
  });
  const out = [];
  heads.forEach((h, k) => {
    if (h.level < 2 || h.level > 3) return;
    const next = heads.slice(k + 1).find((x) => x.level <= h.level);
    const num = h.text.match(/^(\d+(?:\.\d+)+)(?![\d.]*\d)/);
    out.push({ file, level: h.level, num: num ? num[1] : null, title: h.text, start: h.i, end: next ? next.i : lines.length, lines });
  });
  return out;
}

/** Indeks treści projektu: które tematy mają plik w tematy/ i które sekcję w rozdziałach. */
export function contentIndex(project) {
  const generated = new Set();
  try {
    for (const f of fs.readdirSync(path.join(project.path, TOPICS_DIR))) if (f.endsWith('.md')) generated.add(f);
  } catch { /* brak */ }
  const sections = [];
  for (const f of listMarkdownSources(project.path)) {
    try { sections.push(...indexSections(f)); } catch { /* pomiń */ }
  }
  const findSection = (topic) => {
    if (topic.num) {
      const s = sections.find((x) => x.num === topic.num);
      if (s) return s;
    }
    const t = norm(topic.title);
    return sections.find((x) => norm(x.title) === t) || null;
  };
  const has = (topic) => {
    if (generated.has(topicFileName(topicIdOf(project, topic)))) return 'generated';
    const s = findSection(topic);
    // Sekcja z samym nagłówkiem i 1–2 liniami to jeszcze nie treść
    if (s && s.lines.slice(s.start + 1, s.end).filter((l) => l.trim()).length > 2) return 'chapter';
    return null;
  };
  return { has, findSection };
}

/** Zwraca { source, markdown, file, mtime } albo null. */
export function getTopicContent(project, topic) {
  const f = topicFilePath(project, topic);
  if (fs.existsSync(f)) {
    return { source: 'generated', markdown: fs.readFileSync(f, 'utf8'), file: f, mtime: fs.statSync(f).mtime.toISOString() };
  }
  const s = contentIndex(project).findSection(topic);
  if (s) {
    const body = s.lines.slice(s.start, s.end);
    if (body.slice(1).filter((l) => l.trim()).length > 2) {
      // Podnieś poziomy nagłówków, żeby temat zaczynał się od H1
      const shift = s.level - 1;
      const md = body.map((l) => l.replace(/^(#{2,6})(\s)/, (m, h, sp) => '#'.repeat(Math.max(1, h.length - shift)) + sp)).join('\n');
      return { source: 'chapter', markdown: md, file: s.file, mtime: fs.statSync(s.file).mtime.toISOString() };
    }
  }
  return null;
}

function highlight(code, lang) {
  try {
    const l = (lang || '').toLowerCase().replace(/^c#$/, 'csharp');
    if (l && hljs.getLanguage(l)) return hljs.highlight(code, { language: l, ignoreIllegals: true }).value;
    return hljs.highlightAuto(code).value;
  } catch {
    return code.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }
}

// Surowy HTML w Markdown jest wyłączony (bezpieczeństwo). Wyjątek: rozwijane odpowiedzi <details>/<summary>,
// które renderer zostawia jako tekst – zamieniamy je na prawdziwe znaczniki (bez atrybutów poza `open`).
const D = /&lt;details(?:\s+open)?&gt;/g;
function enableDetails(html) {
  return html
    .replace(/<p>\s*(&lt;details(?:\s+open)?&gt;)\s*&lt;summary&gt;([\s\S]*?)&lt;\/summary&gt;\s*<\/p>/g, (_, d, sum) => `${openTag(d)}<summary>${sum}</summary>`)
    .replace(/<p>\s*(&lt;details(?:\s+open)?&gt;)\s*<\/p>/g, (_, d) => openTag(d))
    .replace(/<p>\s*&lt;summary&gt;([\s\S]*?)&lt;\/summary&gt;\s*<\/p>/g, '<summary>$1</summary>')
    .replace(/<p>\s*&lt;\/details&gt;\s*<\/p>/g, '</details>')
    .replace(D, (d) => openTag(d))
    .replace(/&lt;(\/?)summary&gt;/g, '<$1summary>')
    .replace(/&lt;\/details&gt;/g, '</details>');
}
const openTag = (escaped) => (escaped.includes('open') ? '<details open>' : '<details>');

export function markdownToHtml(md) {
  return enableDetails(renderHtml(md, { highlighter: highlight, headingAnchors: false }));
}
