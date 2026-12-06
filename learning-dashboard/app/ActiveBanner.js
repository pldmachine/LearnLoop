'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, setActive, onActiveChange, onRefreshTick, onChanged } from '@/lib/client';
import { formatDuration } from '@/lib/format';

// Pasek w nagłówku: który temat dostanie czas ze stopera.
export default function ActiveBanner() {
  const [active, setA] = useState(undefined);
  useEffect(() => {
    const load = () => api('GET', '/api/active').then((d) => setA(d.active)).catch(() => {});
    load();
    const off1 = onActiveChange(setA);
    const off2 = onRefreshTick(load);
    const off3 = onChanged(load);
    return () => { off1(); off2(); off3(); };
  }, []);
  if (active === undefined) return null;
  if (!active) return <span className="active-banner muted">⏱ Brak tematu – otwórz temat albo zaznacz go kółkiem</span>;
  return (
    <span className={`active-banner ${active.missing ? 'warn' : ''}`}>
      ⏱ → {active.projectId
        ? <Link href={`/p/${active.projectId}#t-${encodeURIComponent(active.key)}`}><b>{active.title}</b></Link>
        : <b>{active.title}</b>}
      {active.projectName && <span className="muted"> · {active.projectName}</span>}
      <span className="muted"> · {active.count} iter. · {formatDuration(active.total)}</span>
      <button className="link-btn" title="Odznacz temat" onClick={() => setActive(null)}>✕</button>
    </span>
  );
}
