'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';

const WIDTH_KEY = 'nauka:qa-width';
const fmt = (iso) => new Date(iso).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

// Pytania do agenta o temat: lista (prawa kolumna, u góry) + przycisk „Zadaj pytanie” przypięty w prawym dolnym rogu.
export default function QuestionsPanel({ projectId, topicId, initial }) {
  const [list, setList] = useState(initial);
  const [open, setOpen] = useState({});
  const [formOpen, setFormOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const ta = useRef(null);
  const pending = list.some((q) => q.status === 'pending');
  const qs = `projectId=${encodeURIComponent(projectId)}&topicId=${encodeURIComponent(topicId)}`;

  useEffect(() => { setList(initial); }, [initial]);
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(async () => {
      try {
        const d = await api('GET', `/api/questions?${qs}`);
        setList((old) => {
          // świeżo odpowiedziane pytanie rozwiń automatycznie
          const nowDone = d.questions.filter((q) => q.status !== 'pending' && old.find((o) => o.id === q.id)?.status === 'pending');
          if (nowDone.length) setOpen((o) => ({ ...o, ...Object.fromEntries(nowDone.map((q) => [q.id, true])) }));
          return d.questions;
        });
      } catch { /* serwer chwilowo niedostępny */ }
    }, 2000);
    return () => clearInterval(t);
  }, [pending, qs]);
  useEffect(() => { if (formOpen) ta.current?.focus(); }, [formOpen]);

  // Szerokość panelu: przeciąganie lewej krawędzi, zapamiętana w localStorage
  const panel = useRef(null);
  const clampW = (w) => Math.round(Math.max(260, Math.min(w, window.innerWidth - 420, 1000)));
  const applyW = (w) => panel.current?.closest('.study')?.style.setProperty('--qa-w', `${w}px`);
  useEffect(() => {
    const saved = Number(localStorage.getItem(WIDTH_KEY));
    if (saved) applyW(clampW(saved));
  }, [list.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  function startResize(e) {
    e.preventDefault();
    document.body.classList.add('resizing');
    let w = null;
    const move = (ev) => { w = clampW(window.innerWidth - ev.clientX); applyW(w); };
    const up = () => {
      document.body.classList.remove('resizing');
      window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up);
      if (w) localStorage.setItem(WIDTH_KEY, String(w));
    };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  }
  function resetWidth() { localStorage.removeItem(WIDTH_KEY); panel.current?.closest('.study')?.style.removeProperty('--qa-w'); }

  async function send() {
    if (!text.trim() || busy) return;
    setBusy(true); setError(null);
    try {
      const d = await api('POST', '/api/questions', { projectId, topicId, question: text });
      setList(d.questions); setText(''); setFormOpen(false);
    } catch (e) { setError(e.message); }
    setBusy(false);
  }
  async function remove(q) {
    if (!confirm(`Usunąć pytanie „${q.question.slice(0, 80)}”${q.status === 'pending' ? ' (odpowiedź jest w trakcie)' : ''}?`)) return;
    try { setList((await api('DELETE', '/api/questions', { projectId, topicId, id: q.id })).questions); }
    catch (e) { setError(e.message); }
  }

  return (
    <>
      {list.length > 0 && (
        <aside className="qa-panel" ref={panel}>
          <div className="qa-resize" onMouseDown={startResize} onDoubleClick={resetWidth}
            title="Przeciągnij, żeby zmienić szerokość (dwuklik: domyślna)" role="separator" aria-orientation="vertical" />
          <div className="qa-head">💬 Pytania <span className="muted small">({list.length})</span></div>
          <ul className="qa-list">
            {list.map((q) => (
              <li key={q.id} className={`qa-item qa-${q.status}`}>
                <div className="qa-q">
                  <button className="qa-title" onClick={() => setOpen((o) => ({ ...o, [q.id]: !o[q.id] }))} aria-expanded={!!open[q.id]}>
                    <span className="qa-caret">{open[q.id] ? '▾' : '▸'}</span>
                    <span>{q.question}</span>
                  </button>
                  <button className="qa-del" onClick={() => remove(q)} title="Usuń pytanie" aria-label="Usuń pytanie">🗑</button>
                </div>
                <div className="qa-meta muted">
                  {fmt(q.createdAt)}
                  {q.status === 'pending' && <> · <span className="spinner" /> agent odpowiada…</>}
                  {q.status === 'error' && <> · <span className="warn">błąd</span></>}
                </div>
                {open[q.id] && q.status === 'done' && <div className="md qa-answer" dangerouslySetInnerHTML={{ __html: q.answerHtml }} />}
                {open[q.id] && q.status === 'error' && <pre className="gen-error">{q.error}</pre>}
              </li>
            ))}
          </ul>
        </aside>
      )}

      {formOpen ? (
        <div className="qa-form" role="dialog" aria-label="Zadaj pytanie">
          <div className="qa-form-head"><b>Zadaj pytanie o ten temat</b></div>
          <textarea ref={ta} rows={5} value={text} onChange={(e) => setText(e.target.value)}
            placeholder="Np. Czym to się różni od …? Pokaż przykład z …"
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); if (e.key === 'Escape') setFormOpen(false); }} />
          {error && <p className="warn small">{error}</p>}
          <div className="qa-form-actions">
            <span className="muted small">Ctrl+Enter wysyła</span>
            <button className="btn ghost" onClick={() => setFormOpen(false)}>Zamknij</button>
            <button className="btn" onClick={send} disabled={busy || !text.trim()}>{busy ? 'Wysyłam…' : 'Wyślij'}</button>
          </div>
        </div>
      ) : (
        <button className="qa-fab btn" onClick={() => setFormOpen(true)}>💬 Zadaj pytanie</button>
      )}
    </>
  );
}
