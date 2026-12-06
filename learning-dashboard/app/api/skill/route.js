import { readSkill, writeSkill, SKILL_PATH } from '@/lib/generator';

export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json({ path: SKILL_PATH, text: readSkill() });
}

export async function PUT(req) {
  const { text } = await req.json().catch(() => ({}));
  if (typeof text !== 'string' || !text.trim()) return Response.json({ error: 'Pusta treść skilla.' }, { status: 400 });
  writeSkill(text);
  return Response.json({ path: SKILL_PATH, text: readSkill() });
}
