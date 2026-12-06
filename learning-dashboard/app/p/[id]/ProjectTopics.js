'use client';
import { Fragment, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, setActive, onActiveChange, onRefreshTick, notifyChanged } from '@/lib/client';
import { agoLabel, formatDate, formatDuration, parseDuration, toLocalInput } from '@/lib/format';
import { schedule, scheduleLabel } from '@/lib/schedule';

const stripLevel = (t) => (t.level ? t.title.replace(/^(A1|A2|B1|B2|C1)\s*[–—:-]?\s*/, '') : t.title);
const sum = (list) => list.reduce((s, x) => s + (x.seconds || 0), 0);

export default function ProjectTopics({ projectId, parts, initialIterations, initialActive, intervals }) {
  const [iters, setIters] = useState(initialIterations);
  const [active, setActiveKey] = useState(initialActive);
  const [open, setOpen] = useState(() => new Set());
  const [error, setError] = useState(null);

  const reload = useCallback(() => {
    api('GET', `/api/iterations?prefix=${encodeURIComponent(projectId + '/')}`)
      .then((d) => { setIters(d.iterations); setActiveKey(d.activeTopic); })
      .catch(() => {});
  }, [projectId]);

  useEffect(() => {
    const off1 = onActiveChange((a) => setActiveKey(a?.key || null));
    const off2 = onRefreshTick(reload);
    // Przewiń do tematu z linku (#t-…) i rozwiń go
    const h = decodeURIComponent(location.hash.replace(/^#t-/, ''));
    if (h) setOpen(new Set([h]));
    return () => { off1(); off2(); };
  }, [reload]);

  const setList = (key, list) => {
    setIters((m) => {
      const n = { ...m };
      if (list.length) n[key] = list; else delete n[key];
      return n;
    });
    if (key === active) notifyChanged();
  };

  async function run(fn) {
    setError(null);
    try { await fn(); } catch (e) { setError(e.message); }
  }

  const toggle = (key) => setOpen((s) => { const n = new Set(s); n.has(key) ? n.delete(key) : n.add(key); return n; });

  return (
    <>
      {error && <p className="warn">{error}</p>}
      {parts.map((part) => (
        <section key={part.name}>
          <h2>{part.name}</h2>
          {part.chapters.map((ch) => {
            const lists = ch.topics.map((t) => iters[t.key] || []);
            const done = lists.filter((l) => l.length).length;
            const due = lists.filter((l) => ['overdue', 'today'].includes(schedule(l.map((x) => x.date), intervals).state)).length;
            const chTime = lists.reduce((s, l) => s + sum(l), 0);
            return (
              <details key={ch.num} className="chapter" open={ch.hasFile || ch.topics.some((t) => t.key === active)}>
                <summary>
                  <span className="num">{ch.num}</span>
                  <span className="ch-name">{ch.name}</span>
                  <span className="badges">
                    {ch.status && <span className="badge">{ch.status}</span>}
                    {ch.level && ch.level !== '—' && <span className="badge">{ch.level}</span>}
                    {ch.percent && <span className="badge">{ch.percent}</span>}
                    <span className="badge">{done}/{ch.topics.length} tematów</span>
                    {chTime > 0 && <span className="badge">⏱ {formatDuration(chTime)}</span>}
                    {due > 0 && <span className="badge due-overdue">{due} na dziś</span>}
                    {!ch.hasFile && <span className="badge dim">plan</span>}
                  </span>
                </summary>
                {ch.fileLink && <p className="small"><a href={ch.fileLink}>📄 otwórz plik rozdziału</a></p>}
                {ch.topics.length === 0 ? (
                  <p className="muted small">Brak tematów.</p>
                ) : (
                  <table className="topics">
                    <thead>
                      <tr>
                        <th title="Temat, do którego Pomodoro publikuje czas">🍅</th>
                        <th>Temat</th><th>Iteracje</th><th>Czas łączny</th><th>Średnio</th><th>Ostatnia</th><th>Następna</th><th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {ch.topics.map((t) => {
                        const list = iters[t.key] || [];
                        const total = sum(list);
                        const last = list.length ? list[list.length - 1].date : null;
                        const s = schedule(list.map((x) => x.date), intervals);
                        const isOpen = open.has(t.key);
                        return (
                          <Fragment key={t.key}>
                            <tr id={`t-${t.key}`} className={`${t.planned ? 'planned' : ''} ${active === t.key ? 'is-active' : ''}`}>
                              <td className="radio">
                                <input type="radio" name="active-topic" checked={active === t.key}
                                  title="Publikuj czas z Pomodoro do tego tematu"
                                  onChange={() => run(async () => setActiveKey((await setActive(t.key))?.key || null))} />
                              </td>
                              <td>
                                <div className="topic-cell">
                                  <button className="link-btn topic-title" onClick={() => toggle(t.key)}>
                                    {t.level && <span className="lvl">{t.level}</span>}{stripLevel(t)}
                                  </button>
                                  <Link href={t.href} className={`study-link ${t.has ? 'has' : ''}`}
                                    title={t.has ? 'Otwórz tryb nauki (temat ma treść)' : 'Otwórz tryb nauki (treść do wygenerowania)'}>
                                    {t.has ? '📖' : '✨'} Ucz się →
                                  </Link>
                                </div>
                              </td>
                              <td className="counter">
                                <button onClick={() => run(async () => setList(t.key, (await api('POST', '/api/review', { key: t.key, action: 'dec' })).iterations))}
                                  disabled={!list.length} aria-label="Usuń ostatnią iterację" title="Usuń ostatnią iterację">−</button>
                                <span className="count">{list.length}</span>
                                <button onClick={() => run(async () => setList(t.key, (await api('POST', '/api/review', { key: t.key, action: 'inc' })).iterations))}
                                  aria-label="Dodaj iterację" title="Dodaj iterację (teraz, czas 0 – czas możesz wpisać w szczegółach)">+</button>
                              </td>
                              <td className="num-cell">{total ? formatDuration(total) : '—'}</td>
                              <td className="num-cell">{list.length && total ? formatDuration(total / list.length) : '—'}</td>
                              <td title={last ? formatDate(last) : ''}>{last ? agoLabel(last) : '—'}</td>
                              <td className={`due due-${s.state}`} title={s.due ? `Termin: ${s.due.toLocaleDateString('pl-PL')} (odstęp ${s.interval} dni)` : 'Jeszcze bez iteracji'}>
                                {scheduleLabel(s)}
                              </td>
                              <td>
                                <button className="link-btn expander" onClick={() => toggle(t.key)} aria-expanded={isOpen} title="Szczegóły iteracji">
                                  {isOpen ? '▾' : '▸'}
                                </button>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr className="sub-row">
                                <td></td>
                                <td colSpan={7}>
                                  <IterationTable topicKey={t.key} list={list} onList={(l) => setList(t.key, l)} run={run} />
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </details>
            );
          })}
        </section>
      ))}
    </>
  );
}

function IterationTable({ topicKey, list, onList, run }) {
  const [editId, setEditId] = useState(null);
  const [draft, setDraft] = useState({ date: '', time: '' });
  const [add, setAdd] = useState(() => ({ date: toLocalInput(), time: '' }));
  const [formErr, setFormErr] = useState(null);

  function read(d) {
    const seconds = parseDuration(d.time);
    if (seconds === null) { setFormErr('Czas wpisz jako minuty (np. 25) albo mm:ss / g:mm:ss.'); return null; }
    if (!d.date) { setFormErr('Podaj datę.'); return null; }
    setFormErr(null);
    return { date: new Date(d.date).toISOString(), seconds };
  }

  return (
    <div className="iter-box">
      <table className="iter-table">
        <thead><tr><th>#</th><th>Data</th><th>Czas</th><th></th></tr></thead>
        <tbody>
          {list.map((it, i) => editId === it.id ? (
            <tr key={it.id}>
              <td>{i + 1}</td>
              <td><input type="datetime-local" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></td>
              <td><input className="time-input" value={draft.time} placeholder="mm:ss" onChange={(e) => setDraft({ ...draft, time: e.target.value })} /></td>
              <td className="actions">
                <button className="btn small" onClick={() => {
                  const v = read(draft); if (!v) return;
                  run(async () => { onList((await api('PATCH', '/api/iterations', { key: topicKey, id: it.id, ...v })).iterations); setEditId(null); });
                }}>Zapisz</button>
                <button className="btn ghost small" onClick={() => { setEditId(null); setFormErr(null); }}>Anuluj</button>
              </td>
            </tr>
          ) : (
            <tr key={it.id}>
              <td>{i + 1}</td>
              <td>{formatDate(it.date)}</td>
              <td className="num-cell">{formatDuration(it.seconds)}</td>
              <td className="actions">
                <button className="btn ghost small" onClick={() => { setEditId(it.id); setDraft({ date: toLocalInput(it.date), time: formatDuration(it.seconds) }); }}>Edytuj</button>
                <button className="btn ghost small danger" onClick={() => {
                  if (!confirm(`Usunąć iterację #${i + 1} z ${formatDate(it.date)}?`)) return;
                  run(async () => onList((await api('DELETE', '/api/iterations', { key: topicKey, id: it.id })).iterations));
                }}>Usuń</button>
              </td>
            </tr>
          ))}
          <tr className="add-row">
            <td>+</td>
            <td><input type="datetime-local" value={add.date} onChange={(e) => setAdd({ ...add, date: e.target.value })} /></td>
            <td><input className="time-input" value={add.time} placeholder="np. 25 lub 12:30" onChange={(e) => setAdd({ ...add, time: e.target.value })} /></td>
            <td className="actions">
              <button className="btn small" onClick={() => {
                const v = read(add); if (!v) return;
                run(async () => { onList((await api('POST', '/api/iterations', { key: topicKey, ...v })).iterations); setAdd({ date: toLocalInput(), time: '' }); });
              }}>Dodaj iterację</button>
            </td>
          </tr>
        </tbody>
      </table>
      {formErr && <p className="warn small">{formErr}</p>}
      <p className="muted small">Czas: minuty (25), mm:ss (12:30) albo g:mm:ss (1:05:00).</p>
    </div>
  );
}
