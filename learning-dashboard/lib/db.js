// Lekka wbudowana baza NoSQL (lowdb 8, plik JSONL): data/reviews.jsonl
// Struktura:
//   iterations:  { "<projekt>/<temat>": [{ id, date: ISO, seconds }] }   – iteracje nauki tematu
//   activeTopic: "<projekt>/<temat>" | null                              – temat wybrany do publikacji z Pomodoro
// Stary format { reviews: { key: [ISO] } } jest migrowany przy starcie (czas = 0).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { open } from 'lowdb';

const DB_PATH = process.env.LEARNING_DB || path.join(/* turbopackIgnore: true */ process.cwd(), 'data', 'reviews.jsonl');

const newId = () => crypto.randomBytes(5).toString('hex');
const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

function getDb() {
  if (!globalThis.__learningDb) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const db = open(DB_PATH, { iterations: {}, activeTopic: null });
    const old = db.data.reviews;
    if (!db.data.iterations || old) {
      const iterations = { ...(db.data.iterations || {}) };
      for (const [key, dates] of Object.entries(old || {})) {
        iterations[key] = [...(iterations[key] || []), ...dates.map((date) => ({ id: newId(), date, seconds: 0 }))].sort(byDate);
      }
      db.update((d) => {
        d.iterations = iterations;
        if (d.activeTopic === undefined) d.activeTopic = null;
        delete d.reviews;
      });
    }
    if (!db.data.versions) db.update((d) => { d.versions = {}; });
    globalThis.__learningDb = db;
  }
  return globalThis.__learningDb;
}

const plain = (x) => JSON.parse(JSON.stringify(x));

export function getIterations(key) {
  return plain(getDb().data.iterations[key] || []);
}

export function getAllIterations() {
  return plain(getDb().data.iterations);
}

/** Zapis całej listy tematu (zawsze nowa tablica – lowdb 8 gubi zmiany w świeżo utworzonych tablicach). */
function setIterations(key, list) {
  const sorted = [...list].sort(byDate);
  getDb().update((d) => {
    if (sorted.length) d.iterations[key] = sorted;
    else delete d.iterations[key];
  });
  return getIterations(key);
}

function cleanSeconds(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < 0) throw new Error('Czas musi być liczbą sekund ≥ 0.');
  return n;
}
function cleanDate(v) {
  const d = v ? new Date(v) : new Date();
  if (Number.isNaN(d.getTime())) throw new Error('Niepoprawna data.');
  return d.toISOString();
}

export function addIteration(key, { date, seconds = 0 } = {}) {
  const it = { id: newId(), date: cleanDate(date), seconds: cleanSeconds(seconds) };
  return { iteration: it, list: setIterations(key, [...getIterations(key), it]) };
}

export function updateIteration(key, id, patch) {
  const list = getIterations(key);
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) throw new Error('Nie ma takiej iteracji.');
  const it = { ...list[i] };
  if (patch.date !== undefined) it.date = cleanDate(patch.date);
  if (patch.seconds !== undefined) it.seconds = cleanSeconds(patch.seconds);
  list[i] = it;
  return setIterations(key, list);
}

export function deleteIteration(key, id) {
  return setIterations(key, getIterations(key).filter((x) => x.id !== id));
}

/** Usuwa najpóźniejszą iterację (przycisk −). */
export function removeLatest(key) {
  const list = getIterations(key);
  list.pop();
  return setIterations(key, list);
}

export function getActiveTopic() {
  return getDb().data.activeTopic || null;
}

export function setActiveTopic(key) {
  getDb().update((d) => { d.activeTopic = key || null; });
  return getActiveTopic();
}

export function totals(list) {
  const total = list.reduce((s, x) => s + (x.seconds || 0), 0);
  return { count: list.length, total, avg: list.length ? Math.round(total / list.length) : 0 };
}

/** Przenosi historię ze starych kluczy tematów na nowe (pary [stary, nowy]). Bezpieczne do wielokrotnego wywołania. */
export function migrateKeys(pairs) {
  const db = getDb();
  const todo = pairs.filter(([o, n]) => o && n && o !== n && (db.data.iterations[o] || db.data.activeTopic === o));
  if (!todo.length) return 0;
  db.update((d) => {
    for (const [o, n] of todo) {
      if (d.iterations[o]) {
        d.iterations[n] = plain([...(d.iterations[n] || []), ...d.iterations[o]]).sort(byDate);
        delete d.iterations[o];
      }
      if (d.activeTopic === o) d.activeTopic = n;
    }
  });
  return todo.length;
}

// ---------- Wersje wygenerowanych treści tematów ----------
// versions: { "<projekt>/<temat>": [{ id, file (względem folderu projektu), length, note, createdAt, hash }] }
export function getVersions(key) {
  return plain(getDb().data.versions?.[key] || []);
}
export function addVersion(key, v) {
  const list = [...getVersions(key), { id: newId(), ...v }];
  getDb().update((d) => { d.versions[key] = list; });
  return list[list.length - 1];
}
export function deleteVersion(key, id) {
  const list = getVersions(key).filter((v) => v.id !== id);
  getDb().update((d) => { d.versions[key] = list; });
  return list;
}

// ---------- Pytania do agenta o temat ----------
// questions: { "<projekt>/<temat>": [{ id, question, status: pending|done|error, answer, error, createdAt, answeredAt }] }
export function getQuestions(key) {
  return plain(getDb().data.questions?.[key] || []);
}
export function addQuestion(key, question) {
  const q = { id: newId(), question, status: 'pending', answer: null, error: null, createdAt: new Date().toISOString(), answeredAt: null };
  const list = [...getQuestions(key), q];
  getDb().update((d) => { if (!d.questions) d.questions = {}; d.questions[key] = list; });
  return q;
}
export function updateQuestion(key, id, patch) {
  const list = getQuestions(key).map((q) => (q.id === id ? { ...q, ...patch } : q));
  getDb().update((d) => { if (!d.questions) d.questions = {}; d.questions[key] = list; });
  return list.find((q) => q.id === id) || null;
}
export function deleteQuestion(key, id) {
  const list = getQuestions(key).filter((q) => q.id !== id);
  getDb().update((d) => { if (!d.questions) d.questions = {}; d.questions[key] = list; });
  return list;
}

// ---------- Filmy z X Pilot ----------
// videos: { "<projekt>/<temat>": { status, script, style, duration, conversationId, messageId, outline, previewUrl, renderId, file, cost, error, … } }
export function getVideo(key) {
  const v = getDb().data.videos?.[key];
  return v ? plain(v) : null;
}
export function setVideo(key, patch) {
  const v = { ...(getVideo(key) || {}), pollError: null, ...patch, updatedAt: new Date().toISOString() };
  getDb().update((d) => { d.videos = { ...(d.videos || {}), [key]: v }; });
  return getVideo(key);
}
