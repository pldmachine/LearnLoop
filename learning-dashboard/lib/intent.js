// Ustawienia nauki projektu: <projekt>/intencja.md (czytelne dla Ciebie i dla Claude przy generowaniu).
import fs from 'node:fs';
import path from 'node:path';

export const INTENT_FILE = 'intencja.md';

export const DOMAIN_OPTIONS = ['Technologia / programowanie', 'Język obcy', 'Inna dziedzina (np. muzyka, matematyka, biznes)'];

export const INTENT_FIELDS = [
  { id: 'dziedzina', label: 'Rodzaj nauki', type: 'select', options: DOMAIN_OPTIONS },
  { id: 'tryb', label: 'Tryb nauki', type: 'select',
    options: ['Uczę się od podstaw', 'Przypominam sobie (znam, ale część wypadła z pamięci)', 'Przygotowanie do rozmowy rekrutacyjnej', 'Przygotowanie do egzaminu / certyfikatu', 'Pogłębiam (mam doświadczenie, chcę zejść głębiej)'] },
  { id: 'cel', label: 'Po co się uczę', type: 'text', placeholder: 'np. rozmowa na stanowisko senior frontend, swobodna rozmowa po angielsku w pracy, egzamin FCE…' },
  { id: 'tlo', label: 'Co już znam (tło)', type: 'text', placeholder: 'np. C#/.NET 10 lat, React 3 lata, Windows… albo: angielski ok. B1, rozumiem teksty, gorzej z mówieniem' },
  { id: 'poziom', label: 'Docelowy poziom', type: 'select', options: ['A1–A2 (podstawy)', 'B1 (praktyka)', 'B2 (swobodnie, umiem wyjaśnić dlaczego)', 'C1 (mechanizmy wewnętrzne)'] },
  { id: 'styl', label: 'Styl tłumaczenia', type: 'text', placeholder: 'np. prosto, pełnymi zdaniami, dużo przykładów (kod, zdania, dialogi), porównania do tego, co znam…' },
  { id: 'dlugosc', label: 'Długość tematu', type: 'select', options: ['Krótko (ok. 5 min czytania)', 'Średnio (ok. 10–15 min)', 'Wyczerpująco (20+ min)'] },
  { id: 'uwagi', label: 'Dodatkowe uwagi', type: 'text', placeholder: 'np. zawsze dodaj sekcję „Jak o tym mówić na rozmowie” i pytania kontrolne' },
];

const intentPath = (project) => path.join(project.path, INTENT_FILE);

export function readIntent(project) {
  const values = Object.fromEntries(INTENT_FIELDS.map((f) => [f.id, '']));
  let raw = '';
  try { raw = fs.readFileSync(intentPath(project), 'utf8'); } catch { return { values, raw: '', exists: false }; }
  const byLabel = new Map(INTENT_FIELDS.map((f) => [f.label.toLowerCase(), f.id]));
  let cur = null;
  const buf = {};
  for (const line of raw.split(/\r?\n/)) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) { cur = byLabel.get(h[1].toLowerCase()) || null; if (cur) buf[cur] = []; continue; }
    if (cur) buf[cur].push(line);
  }
  for (const [k, v] of Object.entries(buf)) values[k] = v.join('\n').trim().replace(/^—$/, '');
  return { values, raw, exists: true };
}

export function writeIntent(project, values) {
  const parts = [`# Intencja nauki – ${project.name}`, '',
    '> Plik czytany przez Claude przy generowaniu treści tematów. Edytujesz go w aplikacji Nauka (⚙ Ustawienia nauki) albo ręcznie.', ''];
  for (const f of INTENT_FIELDS) {
    parts.push(`## ${f.label}`, '', String(values[f.id] ?? '').trim() || '—', '');
  }
  fs.writeFileSync(intentPath(project), parts.join('\n'), 'utf8');
  return readIntent(project);
}
