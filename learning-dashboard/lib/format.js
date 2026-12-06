export function daysAgo(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = new Date(d); day.setHours(0, 0, 0, 0);
  return Math.round((today - day) / 86400000);
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('pl-PL', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function agoLabel(iso) {
  const n = daysAgo(iso);
  if (n === null) return 'nigdy';
  if (n === 0) return 'dziś';
  if (n === 1) return 'wczoraj';
  return `${n} dni temu`;
}

/** Klasa koloru wg świeżości ostatniej powtórki. */
export function freshness(iso) {
  const n = daysAgo(iso);
  if (n === null) return 'never';
  if (n <= 7) return 'fresh';
  if (n <= 30) return 'aging';
  return 'stale';
}

/** 3725 → "1:02:05", 754 → "12:34", 0 → "0:00" */
export function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
}

/** "25" → 1500 (minuty), "12:34" → 754, "1:02:05" → 3725. Zwraca null przy błędzie. */
export function parseDuration(text) {
  const t = String(text ?? '').trim().replace(',', '.');
  if (t === '') return 0;
  if (/^\d+(\.\d+)?$/.test(t)) return Math.round(parseFloat(t) * 60);
  const parts = t.split(':');
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const nums = parts.map(Number);
  const [h, m, s] = nums.length === 3 ? nums : [0, ...nums];
  if (m > 59 && nums.length === 3) return null;
  if (s > 59) return null;
  return h * 3600 + m * 60 + s;
}

/** ISO → wartość dla <input type="datetime-local"> w czasie lokalnym. */
export function toLocalInput(iso) {
  const d = iso ? new Date(iso) : new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
