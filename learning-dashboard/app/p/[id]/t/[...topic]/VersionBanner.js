'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

export default function VersionBanner({ projectId, topicId, version }) {
  const router = useRouter();
  const [err, setErr] = useState(null);
  const when = new Date(version.createdAt).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  async function restore() {
    try {
      await api('POST', '/api/versions', { projectId, topicId, versionId: version.id });
      router.replace(location.pathname); router.refresh();
    } catch (e) { setErr(e.message); }
  }
  return (
    <div className="version-banner">
      <span>📜 Czytasz wcześniejszą wersję z <b>{when}</b> · długość: <b>{version.lengthLabel}</b>{version.note && <> · uwagi: „{version.note}”</>}</span>
      <span className="vb-actions">
        <button className="btn ghost small" onClick={() => router.push(location.pathname)}>Wróć do aktualnej</button>
        <button className="btn small" onClick={restore}>Ustaw jako aktualną</button>
      </span>
      {err && <span className="warn small">{err}</span>}
    </div>
  );
}
