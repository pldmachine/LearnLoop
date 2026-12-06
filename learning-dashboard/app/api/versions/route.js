// Historia wersji treści tematu.
//   POST { projectId, topicId, versionId } → ustaw wersję jako aktualną
//   DELETE { projectId, topicId, versionId } → usuń wersję z historii
import { findProjectTopic } from '@/lib/scan';
import { restoreVersion, deleteVersion } from '@/lib/versions';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { projectId, topicId, versionId } = await req.json().catch(() => ({}));
  const found = projectId && topicId ? findProjectTopic(projectId, topicId) : null;
  if (!found?.topic) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  try { return Response.json({ version: restoreVersion(found.project, found.topic, versionId) }); }
  catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}

export async function DELETE(req) {
  const { projectId, topicId, versionId } = await req.json().catch(() => ({}));
  const found = projectId && topicId ? findProjectTopic(projectId, topicId) : null;
  if (!found?.topic) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  try { return Response.json(deleteVersion(found.project, found.topic, versionId)); }
  catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
