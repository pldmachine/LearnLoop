// Długości tematu i historia wygenerowanych wersji.
// Aktualna treść: <projekt>/tematy/<id>.md. Każda wersja: <projekt>/tematy/historia/<id>/<data>_<długość>.md + wpis w bazie.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { topicFilePath, topicFileName, topicIdOf, TOPICS_DIR } from './content.js';
import { getVersions, addVersion, deleteVersion as dbDeleteVersion } from './db.js';

export const LENGTHS = [
  { id: 'krotki', label: 'Krótki', time: 'ok. 5 min',
    prompt: 'KRÓTKI (ok. 5 minut czytania) – prosto i na poziomie podstaw. Tylko najważniejsza idea tematu, jeden prosty przykład, 1–2 najczęstsze pułapki, krótkie podsumowanie i 3 pytania kontrolne. Bez szczegółów wewnętrznych i przypadków brzegowych.' },
  { id: 'sredni', label: 'Średni', time: 'ok. 10–15 min',
    prompt: 'ŚREDNI (ok. 10–15 minut czytania) – poziom praktyczny. Jak to działa, 2–3 przykłady z życia, typowe pułapki, porównania z tym, co uczący się zna, podsumowanie i 4–5 pytań kontrolnych.' },
  { id: 'dlugi', label: 'Długi', time: 'ok. 20–30 min',
    prompt: 'DŁUGI (ok. 20–30 minut czytania) – dokładnie i zaawansowanie. Oprócz podstaw: mechanizmy wewnętrzne („pod spodem”), przypadki brzegowe, wydajność, kompromisy projektowe, więcej przykładów (także trudniejszych), pytania kontrolne na poziomie seniora i zagadki „co wypisze ten kod?”.' },
];
export const lengthById = (id) => LENGTHS.find((l) => l.id === id) || null;

/** Domyślna długość z intencji projektu („Krótko…/Średnio…/Wyczerpująco…”). */
export function lengthFromIntent(text) {
  const t = String(text || '').toLowerCase();
  if (t.startsWith('kr')) return 'krotki';
  if (t.startsWith('wycz') || t.startsWith('dł') || t.startsWith('dl')) return 'dlugi';
  return 'sredni';
}

const hashOf = (text) => crypto.createHash('sha1').update(text).digest('hex').slice(0, 16);
const stamp = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
};
const historyDir = (project, topic) =>
  path.join(project.path, TOPICS_DIR, 'historia', topicFileName(topicIdOf(project, topic)).replace(/\.md$/, ''));

/** Lista wersji (od najnowszej) z oznaczeniem aktualnej. */
export function listVersions(project, topic) {
  const cur = topicFilePath(project, topic);
  const curHash = fs.existsSync(cur) ? hashOf(fs.readFileSync(cur, 'utf8')) : null;
  return getVersions(topic.key)
    .filter((v) => fs.existsSync(path.join(project.path, v.file)))
    .map((v) => ({ ...v, current: v.hash === curHash, lengthLabel: lengthById(v.length)?.label || 'nieznana' }))
    .reverse();
}

/** Zapisuje aktualną treść tematu jako wersję (jeśli jeszcze jej nie ma w historii). */
export function archiveCurrent(project, topic, { length = null, note = '', createdAt } = {}) {
  const cur = topicFilePath(project, topic);
  if (!fs.existsSync(cur)) return null;
  const text = fs.readFileSync(cur, 'utf8');
  const hash = hashOf(text);
  const existing = getVersions(topic.key).find((v) => v.hash === hash);
  if (existing) return existing;
  const when = createdAt ? new Date(createdAt) : fs.statSync(cur).mtime;
  const dir = historyDir(project, topic);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${stamp(when)}_${length || 'nieznana'}.md`);
  fs.writeFileSync(file, text, 'utf8');
  return addVersion(topic.key, {
    file: path.relative(project.path, file), length, note: note || '', createdAt: when.toISOString(), hash,
  });
}

export function readVersion(project, topic, versionId) {
  const v = getVersions(topic.key).find((x) => x.id === versionId);
  if (!v) return null;
  const f = path.join(project.path, v.file);
  if (!fs.existsSync(f)) return null;
  return { version: { ...v, lengthLabel: lengthById(v.length)?.label || 'nieznana' }, markdown: fs.readFileSync(f, 'utf8'), file: f };
}

/** Ustawia wybraną wersję jako aktualną treść tematu. */
export function restoreVersion(project, topic, versionId) {
  const r = readVersion(project, topic, versionId);
  if (!r) throw new Error('Nie ma takiej wersji.');
  archiveCurrent(project, topic);
  const cur = topicFilePath(project, topic);
  fs.mkdirSync(path.dirname(cur), { recursive: true });
  fs.writeFileSync(cur, r.markdown, 'utf8');
  return r.version;
}

/** Usuwa wersję z historii (plik + wpis w bazie). Jeśli była aktualna, aktualną zostaje najnowsza pozostała (albo temat zostaje bez treści). */
export function deleteVersion(project, topic, versionId) {
  const v = getVersions(topic.key).find((x) => x.id === versionId);
  if (!v) throw new Error('Nie ma takiej wersji.');
  const cur = topicFilePath(project, topic);
  const wasCurrent = fs.existsSync(cur) && hashOf(fs.readFileSync(cur, 'utf8')) === v.hash;
  const f = path.join(project.path, v.file);
  if (fs.existsSync(f)) fs.rmSync(f);
  const rest = dbDeleteVersion(topic.key, versionId).filter((x) => fs.existsSync(path.join(project.path, x.file)));
  if (wasCurrent) {
    const newest = rest[rest.length - 1];
    if (newest) fs.writeFileSync(cur, fs.readFileSync(path.join(project.path, newest.file), 'utf8'), 'utf8');
    else fs.rmSync(cur);
  }
  return { wasCurrent, remaining: rest.length };
}
