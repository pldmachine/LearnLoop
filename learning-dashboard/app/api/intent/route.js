import { listProjectDefs, scanProject } from '@/lib/scan';
import { readIntent, writeIntent, INTENT_FIELDS } from '@/lib/intent';

export const dynamic = 'force-dynamic';

function project(id) {
  const def = listProjectDefs().defs.find((d) => d.id === id);
  return def ? scanProject(def) : null;
}

export async function GET(req) {
  const p = project(new URL(req.url).searchParams.get('projectId'));
  if (!p) return Response.json({ error: 'Nie ma takiego projektu.' }, { status: 404 });
  return Response.json({ fields: INTENT_FIELDS, ...readIntent(p) });
}

export async function PUT(req) {
  const { projectId, values } = await req.json().catch(() => ({}));
  const p = project(projectId);
  if (!p) return Response.json({ error: 'Nie ma takiego projektu.' }, { status: 404 });
  if (!p.exists) return Response.json({ error: 'Folder projektu nie istnieje.' }, { status: 400 });
  const clean = Object.fromEntries(INTENT_FIELDS.map((f) => [f.id, String(values?.[f.id] ?? '').slice(0, 4000)]));
  return Response.json(writeIntent(p, clean));
}
