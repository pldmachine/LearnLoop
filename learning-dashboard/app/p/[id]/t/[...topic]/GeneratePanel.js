'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

const elapsed = (from, to) => {
  const s = Math.max(0, Math.round(((to ? new Date(to) : new Date()) - new Date(from)) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const fmt = (iso) => new Date(iso).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// Pasek nad treścią: wybór wersji z historii, długość tematu, uwagi i przycisk Generuj + postęp generowania.
export default function GeneratePanel({
  projectId, topicId, topicKey, hasContent, contentSource, lengths, defaultLength,
  versions, viewingId, initialJob, initialRunning, exportMd, exportName,
}) {
  const router = useRouter();
  const [job, setJob] = useState(initialJob);
  const [other, setOther] = useState(initialRunning && initialRunning.key !== topicKey ? initialRunning : null);
  const [length, setLength] = useState(defaultLength);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [, tick] = useState(0);
  const running = job?.status === 'running';
  const current = versions.find((v) => v.current);
  const selected = viewingId || current?.id || '';

  useEffect(() => {
    if (!running) return;
    const t = setInterval(async () => {
      tick((x) => x + 1);
      try {
        const d = await api('GET', `/api/generate?key=${encodeURIComponent(topicKey)}`);
        setJob(d.job);
        if (d.job?.status === 'done') { router.replace(location.pathname, { scroll: false }); router.refresh(); }
      } catch { /* serwer chwilowo niedostępny */ }
    }, 1500);
    return () => clearInterval(t);
  }, [running, topicKey, router]);

  async function start() {
    setError(null);
    try {
      const d = await api('POST', '/api/generate', { projectId, topicId, length });
      setJob(d.job); setOther(null);
    } catch (e) { setError(e.message); }
  }
  async function cancel() {
    try { setJob((await api('DELETE', '/api/generate', { key: topicKey })).job); } catch (e) { setError(e.message); }
  }
  async function removeVersion() {
    const v = versions.find((x) => x.id === selected);
    if (!v) return;
    const msg = `Usunąć wersję z ${fmt(v.createdAt)} (${v.lengthLabel})?` + (v.current ? ' To aktualna wersja – jej miejsce zajmie poprzednia z historii.' : '') + ' Tego nie da się cofnąć.';
    if (!confirm(msg)) return;
    try {
      await api('DELETE', '/api/versions', { projectId, topicId, versionId: v.id });
      router.replace(location.pathname, { scroll: false }); router.refresh();
    } catch (e) { setError(e.message); }
  }
  // Eksport oglądanej wersji tematu do .md: systemowe okno „Zapisz jako” (Chrome/Edge), w innych przeglądarkach zwykłe pobranie.
  async function exportTopic() {
    setError(null);
    const blob = new Blob([exportMd], { type: 'text/markdown;charset=utf-8' });
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: exportName,
          types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }],
        });
        const w = await handle.createWritable();
        await w.write(blob);
        await w.close();
        setSaved(`✓ Zapisano ${handle.name}`);
        setTimeout(() => setSaved(null), 4000);
      } catch (e) {
        if (e.name !== 'AbortError') setError(`Nie udało się zapisać pliku: ${e.message}`);
      }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = exportName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function pickVersion(id) {
    const v = versions.find((x) => x.id === id);
    router.push(v?.current || !id ? location.pathname : `${location.pathname}?v=${id}`, { scroll: false });
  }

  return (
    <div className="toolbar">
      <div className="toolbar-row">
        <div className="tb-group">
          <span className="tb-label">Wersja</span>
          {versions.length ? (
            <select value={selected} onChange={(e) => pickVersion(e.target.value)}>
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {fmt(v.createdAt)} · {v.lengthLabel}{v.current ? ' · aktualna' : ''}{v.note ? ` · „${v.note.slice(0, 30)}”` : ''}
                </option>
              ))}
            </select>
          ) : (
            <span className="muted small">{hasContent ? (contentSource === 'chapter' ? 'z pliku rozdziału' : 'aktualna (bez historii)') : 'brak – wygeneruj pierwszą'}</span>
          )}
          {selected && !running && (
            <button className="btn ghost small icon-btn" onClick={removeVersion}
            title={versions.find((v) => v.id === selected)?.current ? 'Usuń tę wersję (aktualną zostanie poprzednia)' : 'Usuń tę wersję z historii'}>🗑</button>
          )}
        </div>

        <div className="tb-group">
          <span className="tb-label">Długość</span>
          <div className="segmented" role="radiogroup" aria-label="Długość tematu">
            {lengths.map((l) => (
              <button key={l.id} type="button" role="radio" aria-checked={length === l.id}
                className={length === l.id ? 'on' : ''} onClick={() => setLength(l.id)} title={`${l.time}: ${l.prompt}`} disabled={running}>
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <span className="tb-spacer" />
        {exportMd && !running && (
          <button className="btn ghost" onClick={exportTopic} title="Zapisz oglądaną wersję tematu jako plik Markdown (zapyta, gdzie zapisać)">⬇ Eksport MD</button>
        )}
        {running
          ? <button className="btn danger-btn" onClick={cancel}>■ Przerwij</button>
          : <button className="btn" onClick={start} title="Wygeneruj nową wersję tematu w wybranej długości">✨ Generuj</button>}
      </div>

      {other && !running && <p className="muted small tb-msg">Trwa generowanie innego tematu: „{other.title}”.</p>}
      {error && <p className="warn small tb-msg">{error}</p>}
      {saved && <p className="muted small tb-msg">{saved}</p>}
      {job && (running || job.status === 'error' || job.status === 'cancelled') && (
        <div className={`gen-status gen-${job.status}`}>
          <div className="gen-status-head">
            {running && <span className="spinner" />}
            <b>{{ running: 'Generuję…', error: 'Błąd generowania', cancelled: 'Przerwano', done: 'Gotowe' }[job.status]}</b>
            <span className="muted small">{lengths.find((l) => l.id === job.length)?.label || ''} · {elapsed(job.startedAt, job.finishedAt)}</span>
          </div>
          <ul className="gen-log">{job.log.slice(-6).map((l, i) => <li key={i}>{l}</li>)}</ul>
          {job.error && <pre className="gen-error">{job.error}</pre>}
        </div>
      )}
    </div>
  );
}
