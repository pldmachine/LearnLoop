// Publikacja z Pomodoro: { seconds } → nowa iteracja (data = teraz) dla aktywnego tematu.
import { getActiveTopic, addIteration } from '@/lib/db';
import { findTopic } from '@/lib/scan';
import { describeActive } from '@/lib/active';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { seconds } = await req.json().catch(() => ({}));
  const sec = Math.round(Number(seconds));
  if (!Number.isFinite(sec) || sec < 1) {
    return Response.json({ error: 'Brak czasu do opublikowania (0 s).' }, { status: 400 });
  }
  const key = getActiveTopic();
  if (!key) {
    return Response.json({ error: 'Nie wybrano tematu. Zaznacz temat w aplikacji Nauka.' }, { status: 409 });
  }
  if (!findTopic(key)) {
    return Response.json({ error: 'Wybrany temat już nie istnieje. Zaznacz inny w aplikacji Nauka.' }, { status: 409 });
  }
  const { iteration } = addIteration(key, { seconds: sec });
  return Response.json({ ok: true, iteration, active: describeActive() });
}
