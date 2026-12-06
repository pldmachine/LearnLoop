'use client';
// Pomocnicze funkcje przeglądarki: wywołania API i synchronizacja aktywnego tematu między komponentami.
export async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Błąd ${res.status}`);
  return data;
}

const EVT = 'nauka:active-topic';
export async function setActive(key) {
  const { active } = await api('PUT', '/api/active', { key });
  window.dispatchEvent(new CustomEvent(EVT, { detail: active }));
  return active;
}
export function onActiveChange(fn) {
  const h = (e) => fn(e.detail);
  window.addEventListener(EVT, h);
  return () => window.removeEventListener(EVT, h);
}

/** Wywołuje fn przy powrocie do karty i co `ms` gdy karta jest widoczna (np. po publikacji z Pomodoro). */
export function onRefreshTick(fn, ms = 10000) {
  const vis = () => { if (document.visibilityState === 'visible') fn(); };
  window.addEventListener('focus', vis);
  document.addEventListener('visibilitychange', vis);
  const t = setInterval(vis, ms);
  return () => { window.removeEventListener('focus', vis); document.removeEventListener('visibilitychange', vis); clearInterval(t); };
}

const CHANGED = 'nauka:iterations-changed';
/** Informuje inne komponenty (np. pasek aktywnego tematu), że iteracje się zmieniły. */
export function notifyChanged() { window.dispatchEvent(new Event(CHANGED)); }
export function onChanged(fn) { window.addEventListener(CHANGED, fn); return () => window.removeEventListener(CHANGED, fn); }
