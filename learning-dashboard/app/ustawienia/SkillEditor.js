'use client';
import { useState } from 'react';
import { api } from '@/lib/client';

export default function SkillEditor({ initial }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [msg, setMsg] = useState(null);
  async function save() {
    setMsg(null);
    try { const d = await api('PUT', '/api/skill', { text }); setText(d.text); setSaved(d.text); setMsg('✓ Zapisano'); }
    catch (e) { setMsg(`❌ ${e.message}`); }
  }
  return (
    <div className="skill-editor">
      <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} rows={24} />
      <div className="form-row">
        <button className="btn" onClick={save} disabled={text === saved}>Zapisz</button>
        {text !== saved && <button className="btn ghost" onClick={() => setText(saved)}>Cofnij zmiany</button>}
        {msg && <span className="small">{msg}</span>}
      </div>
    </div>
  );
}
