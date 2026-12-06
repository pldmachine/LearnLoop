'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

const elapsed = (from, to) => {
  const s = Math.max(0, Math.round(((to ? new Date(to) : new Date()) - new Date(from)) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const slugify = (s) => s.normalize('NFKD').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const isReview = (tryb) => /rekrutac|przypominam/i.test(tryb || '');
const LANG_RE = /(język|jezyk|angielsk|niemieck|hiszpańsk|hiszpansk|francusk|włosk|wlosk|rosyjsk|japońsk|japonsk|chińsk|chinsk|ukraińsk|ukrainsk|english|german|spanish|french|italian)/i;
// Podpowiedź rodzaju nauki z nazwy (użytkownik może zmienić ręcznie).
function guessKind(text, fields) {
  const opts = fields.find((f) => f.id === 'dziedzina')?.options || [];
  return LANG_RE.test(text) ? opts[1] : opts[0];
}

export default function NewProjectForm({ fields, prefill, stylByKind = {}, initialJob }) {
  const router = useRouter();
  const [job, setJob] = useState(initialJob);
  const [tech, setTech] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const firstKind = fields.find((f) => f.id === 'dziedzina')?.options[0];
  const [values, setValues] = useState({ dziedzina: firstKind, tryb: fields.find((f) => f.id === 'tryb')?.options[0], styl: stylByKind[firstKind] || '', ...prefill });
  const [kindTouched, setKindTouched] = useState(false);
  const [stylTouched, setStylTouched] = useState(false);
  // Zmiana rodzaju nauki podmienia podpowiedź stylu na tę z projektu tej samej dziedziny (jeśli styl nie był edytowany).
  const setKind = (k) => setValues((x) => (x.dziedzina === k ? x : { ...x, dziedzina: k, ...(stylTouched ? {} : { styl: stylByKind[k] || '' }) }));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  const running = job?.status === 'running';
  const set = (id, v) => setValues((x) => ({ ...x, [id]: v }));

  useEffect(() => {
    if (!running) return;
    const t = setInterval(async () => {
      tick((x) => x + 1);
      try {
        const d = await api('GET', '/api/new-project');
        setJob(d.job);
        if (d.job?.status === 'done') router.refresh();
      } catch { /* serwer chwilowo niedostępny */ }
    }, 2000);
    return () => clearInterval(t);
  }, [running, router]);

  async function start(e) {
    e.preventDefault();
    setError(null); setBusy(true);
    try { setJob((await api('POST', '/api/new-project', { tech, slug: slug || slugify(tech), values })).job); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function cancel() {
    try { setJob((await api('DELETE', '/api/new-project', { action: 'cancel' })).job); } catch (e) { setError(e.message); }
  }
  async function discard(confirmFirst) {
    if (confirmFirst && !confirm(`Usunąć pliki, które Claude zdążył zapisać (${job.workDir})? Tego nie da się cofnąć.`)) return;
    try { await api('DELETE', '/api/new-project', { action: 'discard' }); setJob(null); setError(null); } catch (e) { setError(e.message); }
  }

  if (job) {
    const done = job.steps.filter((s) => s.done).length;
    const pct = job.status === 'done' ? 100 : Math.round((done / job.steps.length) * 90);
    return (
      <div className={`gen-status gen-${job.status} newproj-status`}>
        <div className="gen-status-head">
          {running && <span className="spinner" />}
          <b>{{ running: `Tworzę projekt „${job.tech}”…`, error: 'Błąd tworzenia projektu', cancelled: 'Przerwano', done: `Projekt „${job.tech}” gotowy` }[job.status]}</b>
          <span className="muted small">tryb {job.mode} · {elapsed(job.startedAt, job.finishedAt)}{job.cost != null ? ` · $${job.cost.toFixed(2)}` : ''}</span>
          {running && <button className="btn danger-btn small" onClick={cancel}>■ Przerwij</button>}
        </div>
        <div className="bar newproj-bar" title={`${done} z ${job.steps.length} etapów`}><span style={{ width: `${pct}%` }} /></div>
        <ul className="newproj-steps">
          {job.steps.map((s) => <li key={s.id} className={s.done ? 'ok' : ''}>{s.done ? '✅' : running ? '⏳' : '⬜'} {s.label}</li>)}
        </ul>
        <details open={running}>
          <summary className="small muted">Co robi Claude ({job.log.length})</summary>
          <ul className="gen-log">{job.log.slice(-15).map((l, i) => <li key={i}>{l}</li>)}</ul>
        </details>
        {job.status === 'done' && (
          <>
            {job.result && <p className="small">{job.result}</p>}
            <p className="small muted">{job.chapters} rozdz. · {job.topics} tematów · {job.finalDir}</p>
            <div className="form-row">
              <Link className="btn" href={`/p/${job.slug}`}>Otwórz projekt →</Link>
              <button className="btn ghost" onClick={() => discard(false)}>Utwórz kolejny</button>
            </div>
          </>
        )}
        {job.error && <pre className="gen-error">{job.error}</pre>}
        {(job.status === 'error' || job.status === 'cancelled') && (
          <div className="form-row">
            <button className="btn ghost" onClick={() => discard(true)}>🗑 Odrzuć i zacznij od nowa</button>
          </div>
        )}
        {error && <p className="warn small">{error}</p>}
      </div>
    );
  }

  return (
    <form className="settings-form" onSubmit={start}>
      <label className="field">
        <span>Czego chcesz się nauczyć</span>
        <input className="text-input" required autoFocus value={tech} placeholder="np. Node.js, język angielski, hiszpański, gitara, statystyka…"
          onChange={(e) => {
            setTech(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
            if (!kindTouched) { const k = guessKind(e.target.value, fields); if (k) setKind(k); }
          }} />
      </label>
      <label className="field">
        <span>Nazwa folderu (id projektu)</span>
        <input className="text-input" value={slug} pattern="[a-z0-9][a-z0-9\-]*" placeholder="np. nodejs, angielski"
          onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} />
        <small className="muted">Stała – do niej przypięta jest historia powtórek.</small>
      </label>
      {fields.map((f) => (
        <label key={f.id} className="field">
          <span>{f.label}</span>
          {f.type === 'select' ? (
            <select value={values[f.id] || ''} onChange={(e) => { if (f.id === 'dziedzina') { setKindTouched(true); setKind(e.target.value); } else set(f.id, e.target.value); }}>
              {f.id !== 'tryb' && f.id !== 'dziedzina' && <option value="">— wybierz —</option>}
              {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
              {values[f.id] && !f.options.includes(values[f.id]) && <option value={values[f.id]}>{values[f.id]}</option>}
            </select>
          ) : (
            <textarea rows={2} value={values[f.id] || ''} placeholder={f.placeholder} onChange={(e) => { set(f.id, e.target.value); if (f.id === 'styl') setStylTouched(true); }} />
          )}
          {f.id === 'tryb' && (
            <small className="muted">
              {isReview(values.tryb)
                ? 'Tryb powtórki: plan części → tematów (zwykle 50–90), bez słownika i rozdziałów A1–C1.'
                : 'Tryb nauki: 12–20 rozdziałów z poziomami A1–C1 (przy języku obcym = poziomy CEFR), słownik i pełny rozdział 01.'}
            </small>
          )}
        </label>
      ))}
      <div className="form-row">
        <button className="btn" disabled={busy || !tech.trim()}>✨ Utwórz projekt z AI</button>
        {error && <span className="warn small">{error}</span>}
      </div>
    </form>
  );
}
