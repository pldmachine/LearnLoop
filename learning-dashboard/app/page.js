import Link from 'next/link';
import { scanAll, getIntervals } from '@/lib/scan';
import { schedule } from '@/lib/schedule';
import DueList from './DueList';
import { getAllIterations, getActiveTopic } from '@/lib/db';
import { agoLabel, freshness, formatDuration } from '@/lib/format';
import ImportButton from './ImportButton';

export const dynamic = 'force-dynamic';

function stats(project, iters) {
  let topics = 0, touched = 0, total = 0, seconds = 0, last = null;
  for (const ch of project.chapters) for (const t of ch.topics) {
    topics++;
    const list = iters[t.key] || [];
    if (!list.length) continue;
    touched++; total += list.length;
    for (const x of list) seconds += x.seconds || 0;
    const l = list[list.length - 1].date; if (!last || l > last) last = l;
  }
  return { topics, touched, total, seconds, last };
}

export default function Home() {
  const { projects, configError, configPath } = scanAll();
  const reviews = getAllIterations();
  const intervals = getIntervals();
  const dueItems = [];
  for (const p of projects) for (const ch of p.chapters) for (const t of ch.topics) {
    const list = reviews[t.key] || [];
    const sc = schedule(list.map((x) => x.date), intervals);
    if (sc.state !== 'overdue' && sc.state !== 'today') continue;
    dueItems.push({
      key: t.key, projectId: p.id, projectName: p.name, chapter: `${ch.num} ${ch.name}`,
      title: t.level ? t.title.replace(/^(A1|A2|B1|B2|C1)\s*[–—:-]?\s*/, '') : t.title,
      level: t.level, iterations: list, daysUntil: sc.daysUntil,
    });
  }
  dueItems.sort((a, b) => a.daysUntil - b.daysUntil);
  return (
    <>
      <div className="head-row">
        <h1>Projekty nauki</h1>
        <div className="head-actions">
          <Link href="/nowy" className="btn">✨ Nowy projekt z AI</Link>
          <ImportButton />
        </div>
      </div>
      {configError && <p className="warn">{configError}</p>}
      <section className="due-section">
        <h2>Na dziś wg harmonogramu {dueItems.length > 0 && <span className="badge due-overdue">{dueItems.length}</span>}</h2>
        <DueList items={dueItems} intervals={intervals} initialActive={getActiveTopic()} />
      </section>
      <h2>Projekty</h2>
      <div className="grid">
        {projects.map((p) => {
          const s = stats(p, reviews);
          return (
            <Link key={p.id} href={`/p/${p.id}`} className={`card ${p.exists ? '' : 'missing'}`}>
              <div className="card-title">{p.name}</div>
              {p.title && p.title !== p.name && <div className="muted small">{p.title}</div>}
              {p.mode === 'powtórka' && <div className="badge inline">tryb powtórki</div>}
              {!p.exists ? (
                <div className="warn small">Brak folderu: {p.path}</div>
              ) : (
                <>
                  {p.progress !== null && (
                    <div className="bar" title={`Postęp z README: ${p.progress}%`}>
                      <span style={{ width: `${p.progress}%` }} />
                    </div>
                  )}
                  <div className="kv">
                    <span>Postęp</span><b>{p.progress !== null ? `${p.progress}%` : '—'}</b>
                    <span>Rozdziały</span><b>{p.chapters.filter((c) => c.hasFile).length} / {p.chapters.length}</b>
                    <span>Tematy rozpoczęte</span><b>{s.touched} / {s.topics}</b>
                    <span>Iteracji łącznie</span><b>{s.total}</b>
                    <span>Czas nauki</span><b>{s.seconds ? formatDuration(s.seconds) : '—'}</b>
                    <span>Ostatnia iteracja</span><b className={`fr-${freshness(s.last)}`}>{agoLabel(s.last)}</b>
                  </div>
                </>
              )}
            </Link>
          );
        })}
      </div>
      <p className="muted small footer">
        Nowy projekt: „✨ Nowy projekt z AI” (Claude zakłada bazę wiedzy), zaimportuj <code>struktura.json</code> przyciskiem powyżej, wrzuć folder bazy do jednego z <code>scanRoots</code> albo dopisz go w <code>{configPath}</code>. Lista odświeża się przy każdym wejściu na stronę.
      </p>
    </>
  );
}
