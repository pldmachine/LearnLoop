// Pytania do agenta o temat.
//   GET    ?projectId&topicId              → lista pytań (z odpowiedzią w HTML)
//   POST   { projectId, topicId, question } → zadaj pytanie (odpowiedź liczy się w tle)
//   DELETE { projectId, topicId, id }       → usuń pytanie (przerywa liczenie)
import { findProjectTopic } from '@/lib/scan';
import { deleteQuestion } from '@/lib/db';
import { askQuestion, kill, listQuestions as listFor } from '@/lib/ask';

export const dynamic = 'force-dynamic';

function topicOr404(projectId, topicId) {
  const found = projectId && topicId ? findProjectTopic(projectId, topicId) : null;
  return found?.topic ? found : null;
}

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const found = topicOr404(sp.get('projectId'), sp.get('topicId'));
  if (!found) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  return Response.json({ questions: listFor(found.topic.key) });
}

export async function POST(req) {
  const { projectId, topicId, question } = await req.json().catch(() => ({}));
  const found = topicOr404(projectId, topicId);
  if (!found) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  const text = String(question || '').trim();
  if (!text) return Response.json({ error: 'Wpisz pytanie.' }, { status: 400 });
  if (text.length > 4000) return Response.json({ error: 'Pytanie jest za długie (maks. 4000 znaków).' }, { status: 400 });
  askQuestion({ ...found, question: text });
  return Response.json({ questions: listFor(found.topic.key) });
}

export async function DELETE(req) {
  const { projectId, topicId, id } = await req.json().catch(() => ({}));
  const found = topicOr404(projectId, topicId);
  if (!found) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  kill(id);
  deleteQuestion(found.topic.key, id);
  return Response.json({ questions: listFor(found.topic.key) });
}
