// CRUD pojedynczych iteracji tematu.
//   GET    ?key=…            → lista jednego tematu;  ?prefix=projekt/ → mapa tematów projektu
//   POST   { key, date?, seconds? }        → dodaj
//   PATCH  { key, id, date?, seconds? }    → zmień
//   DELETE { key, id }                     → usuń
import { getAllIterations, getIterations, addIteration, updateIteration, deleteIteration, getActiveTopic } from '@/lib/db';

export const dynamic = 'force-dynamic';

const bad = (msg) => Response.json({ error: msg }, { status: 400 });
async function body(req) { return req.json().catch(() => ({})); }

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const key = sp.get('key');
  const prefix = sp.get('prefix');
  if (key) return Response.json({ key, iterations: getIterations(key) });
  const all = getAllIterations();
  const map = prefix ? Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(prefix))) : all;
  return Response.json({ iterations: map, activeTopic: getActiveTopic() });
}

export async function POST(req) {
  const { key, date, seconds } = await body(req);
  if (typeof key !== 'string' || !key) return bad('Wymagane: key');
  try { return Response.json({ key, iterations: addIteration(key, { date, seconds }).list }); }
  catch (e) { return bad(e.message); }
}

export async function PATCH(req) {
  const { key, id, date, seconds } = await body(req);
  if (typeof key !== 'string' || !key || !id) return bad('Wymagane: key i id');
  try { return Response.json({ key, iterations: updateIteration(key, id, { date, seconds }) }); }
  catch (e) { return bad(e.message); }
}

export async function DELETE(req) {
  const { key, id } = await body(req);
  if (typeof key !== 'string' || !key || !id) return bad('Wymagane: key i id');
  return Response.json({ key, iterations: deleteIteration(key, id) });
}
