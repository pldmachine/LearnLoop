'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ImportButton() {
  const input = useRef(null);
  const router = useRouter();
  const [msg, setMsg] = useState(null);

  async function onFiles(files) {
    const results = [];
    for (const f of files) {
      const res = await fetch('/api/import', { method: 'POST', body: await f.text() });
      const j = await res.json();
      results.push(res.ok
        ? `✅ ${j.slug}: ${j.updated ? 'zaktualizowano' : 'dodano'} (${j.chapters} rozdz., ${j.topics} tematów)`
        : `❌ ${f.name}: ${j.error}`);
    }
    setMsg(results.join('\n'));
    if (input.current) input.current.value = '';
    router.refresh();
  }

  return (
    <div className="import">
      <button className="btn" onClick={() => input.current?.click()}>⬆ Importuj projekt (struktura.json)</button>
      <input ref={input} type="file" accept=".json,application/json" multiple hidden
        onChange={(e) => e.target.files?.length && onFiles([...e.target.files])} />
      {msg && <pre className="import-msg">{msg}</pre>}
    </div>
  );
}
