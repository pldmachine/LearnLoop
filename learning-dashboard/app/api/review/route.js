// Zgodność wstecz: + / − dla tematu (inc = nowa iteracja z czasem 0, dec = usuń najpóźniejszą).
import { addIteration, removeLatest, getIterations } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { key, action } = await req.json().catch(() => ({}));
  if (typeof key !== 'string' || !key || !['inc', 'dec'].includes(action)) {
    return Response.json({ error: 'Wymagane: key (string) i action (inc|dec)' }, { status: 400 });
  }
  const list = action === 'inc' ? addIteration(key).list : removeLatest(key);
  return Response.json({ key, iterations: list });
}

export async function GET(req) {
  const key = new URL(req.url).searchParams.get('key');
  return Response.json({ key, iterations: key ? getIterations(key) : [] });
}
