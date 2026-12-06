// Nowy projekt nauki generowany przez Claude Code (skill nauka-technologii).
//   GET                                  → stan zadania (postęp, etapy, wynik)
//   POST   { tech, slug?, values }       → start (values = pola intencji)
//   DELETE { action: 'cancel' | 'discard' } → przerwij / odrzuć wynik i wyczyść stan
import { startNewProject, getNewProjectJob, cancelNewProject, discardNewProject } from '@/lib/newProject';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ job: getNewProjectJob() });
}

export async function POST(req) {
  const { tech, slug, values } = await req.json().catch(() => ({}));
  try {
    return Response.json({ job: startNewProject({ tech, slug, values: values || {} }) });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 409 });
  }
}

export async function DELETE(req) {
  const { action } = await req.json().catch(() => ({}));
  try {
    return Response.json({ job: action === 'discard' ? discardNewProject() : cancelNewProject() });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 409 });
  }
}
