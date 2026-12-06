// Temat aktywny = ten, do którego Pomodoro publikuje czas. Jeden na całą aplikację.
//   GET            → { active: { key, title, chapter, projectName, … } | null }
//   PUT { key }    → ustaw (key: null = odznacz)
import { setActiveTopic } from '@/lib/db';
import { describeActive } from '@/lib/active';
import { findTopic } from '@/lib/scan';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ active: describeActive() });
}

export async function PUT(req) {
  const { key } = await req.json().catch(() => ({}));
  if (key && !findTopic(key)) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  setActiveTopic(key || null);
  return Response.json({ active: describeActive() });
}
