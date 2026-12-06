'use client';
import { useState } from 'react';
import { api } from '@/lib/client';

export default function IntentForm({ projectId, fields, initial }) {
  const [values, setValues] = useState(initial);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (id, v) => setValues((x) => ({ ...x, [id]: v }));

  async function save(e) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try { setValues((await api('PUT', '/api/intent', { projectId, values })).values); setMsg('✓ Zapisano'); }
    catch (err) { setMsg(`❌ ${err.message}`); }
    finally { setBusy(false); }
  }

  return (
    <form className="settings-form" onSubmit={save}>
      {fields.map((f) => (
        <label key={f.id} className="field">
          <span>{f.label}</span>
          {f.type === 'select' ? (
            <select value={values[f.id] || ''} onChange={(e) => set(f.id, e.target.value)}>
              <option value="">— wybierz —</option>
              {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
              {values[f.id] && !f.options.includes(values[f.id]) && <option value={values[f.id]}>{values[f.id]}</option>}
            </select>
          ) : (
            <textarea rows={3} value={values[f.id] || ''} placeholder={f.placeholder} onChange={(e) => set(f.id, e.target.value)} />
          )}
        </label>
      ))}
      <div className="form-row">
        <button className="btn" disabled={busy}>Zapisz</button>
        {msg && <span className="small">{msg}</span>}
      </div>
    </form>
  );
}
