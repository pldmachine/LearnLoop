// Generowanie treści tematu przez Claude Code w tle.
//   POST   { projectId, topicId, note? } → start
//   GET    ?key=…                         → stan zadania (postęp, wynik)
//   DELETE { key }                        → przerwij
import { findProjectTopic } from '@/lib/scan';
import { startGeneration, getJob, cancelGeneration, runningJob } from '@/lib/generator';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { projectId, topicId, note, length } = await req.json().catch(() => ({}));
  const found = projectId && topicId ? findProjectTopic(projectId, topicId) : null;
  if (!found?.topic) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  try {
    const job = startGeneration({ ...found, note: typeof note === 'string' ? note.trim().slice(0, 2000) : '', length });
    return Response.json({ job });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 409 });
  }
}

export async function GET(req) {
  const key = new URL(req.url).searchParams.get('key');
  return Response.json({ job: key ? getJob(key) : null, running: runningJob() });
}

export async function DELETE(req) {
  const { key } = await req.json().catch(() => ({}));
  return Response.json({ job: cancelGeneration(key) });
}
