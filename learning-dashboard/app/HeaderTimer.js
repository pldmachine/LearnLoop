'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, notifyChanged } from '@/lib/client';

// Stoper w nagłówku: liczy czas spędzony nad tematem. ⬆ zapisuje go jako iterację aktywnego tematu i zeruje.
// Stan w localStorage (przetrwa przeładowanie, wspólny dla kart): { running, startedAt, acc }.
const KEY = 'nauka:timer';
const EMPTY = { running: false, startedAt: 0, acc: 0 };

const fmt = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(r)}` : `${p(m)}:${p(r)}`;
};
const elapsedOf = (s) => s.acc + (s.running ? (Date.now() - s.startedAt) / 1000 : 0);

export default function HeaderTimer() {
  const router = useRouter();
  const [st, setSt] = useState(null);
  const [msg, setMsg] = useState(null);
  const [, tick] = useState(0);
  const stRef = useRef(null);
  stRef.current = st;

  const save = useCallback((next) => { setSt(next); localStorage.setItem(KEY, JSON.stringify(next)); }, []);

  useEffect(() => {
    try { setSt({ ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') }); } catch { setSt(EMPTY); }
    const onStorage = (e) => { if (e.key === KEY) setSt(e.newValue ? JSON.parse(e.newValue) : EMPTY); };
    window.addEventListener('storage', onStorage);
    const t = setInterval(() => {
      tick((x) => x + 1);
      const s = stRef.current;
      if (s) document.title = s.running ? `⏱ ${fmt(elapsedOf(s))} · Nauka` : 'Nauka – iteracje';
    }, 1000);
    return () => { window.removeEventListener('storage', onStorage); clearInterval(t); };
  }, []);

  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 6000); return () => clearTimeout(t); }, [msg]);

  if (!st) return null;
  const sec = elapsedOf(st);

  const toggle = () => save(st.running
    ? { running: false, startedAt: 0, acc: sec }
    : { running: true, startedAt: Date.now(), acc: st.acc });
  const reset = () => {
    if (sec >= 60 && !confirm(`Wyzerować ${fmt(sec)} bez zapisywania?`)) return;
    save(EMPTY);
  };
  async function publish() {
    const s = Math.floor(elapsedOf(stRef.current));
    if (s < 1) { setMsg('Brak czasu do zapisania – uruchom stoper ▶.'); return; }
    try {
      const d = await api('POST', '/api/active/publish', { seconds: s });
      save(EMPTY);
      notifyChanged();
      router.refresh();
      setMsg(`✓ Zapisano ${fmt(s)} do „${d.active?.title}”. Iteracji: ${d.active?.count}.`);
    } catch (e) {
      setMsg(`${e.message} Stoper nie został wyzerowany.`);
    }
  }

  return (
    <div className={`hp ${st.running ? 'hp-running' : ''}`}>
      <span className="hp-time" title="Czas spędzony nad tematem (od ostatniego zapisu)">⏱ {fmt(sec)}</span>
      <button onClick={toggle} title={st.running ? 'Pauza' : 'Start'} aria-label={st.running ? 'Pauza' : 'Start'}>{st.running ? '⏸' : '▶'}</button>
      <button onClick={reset} title="Wyzeruj bez zapisywania" aria-label="Wyzeruj">↺</button>
      <button onClick={publish} className="hp-pub" title="Zapisz czas jako iterację bieżącego tematu i wyzeruj" aria-label="Zapisz czas">⬆</button>
      {msg && <span className="hp-msg">{msg}</span>}
    </div>
  );
}
