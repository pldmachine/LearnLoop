'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, setActive, onActiveChange, onRefreshTick } from '@/lib/client';
import { schedule, scheduleLabel } from '@/lib/schedule';
import { formatDuration } from '@/lib/format';

function Row({ item, intervals, active }) {
  const [list, setList] = useState(item.iterations);
  const [busy, setBusy] = useState(false);
  const s = schedule(list.map((x) => x.date), intervals);
  const done = list.length > item.iterations.length;
  const total = list.reduce((a, x) => a + (x.seconds || 0), 0);

  async function change(action) {
    setBusy(true);
    try { setList((await api('POST', '/api/review', { key: item.key, action })).iterations); } finally { setBusy(false); }
  }

  return (
    <tr className={`${done ? 'done' : ''} ${active === item.key ? 'is-active' : ''}`}>
      <td className="radio">
        <input type="radio" name="active-topic-due" checked={active === item.key} title="Publikuj czas z Pomodoro do tego tematu"
          onChange={() => setActive(item.key)} />
      </td>
      <td><Link href={`/p/${item.projectId}`}>{item.projectName}</Link></td>
      <td className="muted">{item.chapter}</td>
      <td><Link href={`/p/${item.projectId}#t-${encodeURIComponent(item.key)}`} className="plain">{item.level && <span className="lvl">{item.level}</span>}{item.title}</Link></td>
      <td className="counter">
        {done && <button onClick={() => change('dec')} disabled={busy} aria-label="Cofnij iterację">−</button>}
        <span className="count">{list.length}</span>
        <button onClick={() => change('inc')} disabled={busy || done} aria-label="Dodaj iterację">+</button>
      </td>
      <td className="num-cell">{total ? formatDuration(total) : '—'}</td>
      <td className={`due due-${s.state}`}>{done ? `✓ następna ${scheduleLabel(s)}` : scheduleLabel(s)}</td>
    </tr>
  );
}

export default function DueList({ items, intervals, initialActive }) {
  const router = useRouter();
  const [active, setA] = useState(initialActive);
  useEffect(() => {
    const off1 = onActiveChange((a) => setA(a?.key || null));
    const off2 = onRefreshTick(() => router.refresh(), 30000);
    return () => { off1(); off2(); };
  }, [router]);

  if (!items.length) return <p className="muted">Nic zaległego – na dziś wszystko przerobione. 🎉</p>;
  return (
    <table className="topics due-list">
      <thead><tr><th>🍅</th><th>Projekt</th><th>Rozdział</th><th>Temat</th><th>Iteracje</th><th>Czas</th><th>Termin</th></tr></thead>
      <tbody>{items.map((it) => <Row key={`${it.key}:${it.iterations.length}`} item={it} intervals={intervals} active={active} />)}</tbody>
    </table>
  );
}
