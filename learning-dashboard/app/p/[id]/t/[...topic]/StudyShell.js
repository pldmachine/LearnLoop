'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const dot = { generated: '●', chapter: '◐' };
const dotTitle = { generated: 'Ma treść (tematy/)', chapter: 'Ma treść w pliku rozdziału' };

// Układ trybu nauki: wąski panel z rozdziałami i tematami (zwijany ☰) + treść.
export default function StudyShell({ nav, currentKey, projectName, projectHref, aside, children }) {
  const [open, setOpen] = useState(true);
  const current = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('nauka:sidebar');
    if (saved === 'closed') setOpen(false);
  }, []);
  useEffect(() => { current.current?.scrollIntoView({ block: 'center' }); }, [currentKey]);

  const toggle = () => setOpen((o) => { localStorage.setItem('nauka:sidebar', o ? 'closed' : 'open'); return !o; });

  return (
    <div className={`study ${open ? '' : 'nav-closed'}`}>
      <aside className="study-nav">
        <div className="study-nav-head">
          <button className="burger" onClick={toggle} title={open ? 'Zwiń menu' : 'Rozwiń menu'} aria-label="Menu">☰</button>
          {open && <Link href={projectHref} className="study-nav-project">{projectName}</Link>}
        </div>
        {open && (
          <div className="study-nav-list">
            {nav.map((ch) => (
              <div key={ch.num} className="nav-chapter">
                <div className="nav-chapter-name">{ch.num} {ch.name}</div>
                {ch.topics.map((t) => (
                  <Link key={t.key} href={t.href} ref={t.key === currentKey ? current : null}
                    className={`nav-topic ${t.key === currentKey ? 'current' : ''}`}>
                    <span className="nav-dot" title={t.has ? dotTitle[t.has] : 'Brak treści'}>{t.has ? dot[t.has] : '○'}</span>
                    {t.title}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}
      </aside>
      <section className="study-main">{children}</section>
      {aside}
    </div>
  );
}
