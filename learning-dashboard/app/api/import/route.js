import fs from 'node:fs';
import path from 'node:path';
import { validateStruct, importTargetDir, STRUCT_FILE } from '@/lib/scan';

export const dynamic = 'force-dynamic';

// Przyjmuje zawartość struktura.json i zapisuje ją do <scanRoot>/<slug>/struktura.json.
// Ponowny import tego samego slug nadpisuje strukturę; historia powtórek zostaje (klucz = slug/id tematu).
export async function POST(req) {
  let data;
  try {
    data = JSON.parse((await req.text()).replace(/^﻿/, ''));
  } catch {
    return Response.json({ error: 'Plik nie jest poprawnym JSON.' }, { status: 400 });
  }
  const err = validateStruct(data);
  if (err) return Response.json({ error: err }, { status: 400 });

  const dir = importTargetDir(data.slug);
  const file = path.join(dir, STRUCT_FILE);
  const existed = fs.existsSync(file);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  const topics = data.chapters.reduce((n, c) => n + c.topics.length, 0);
  return Response.json({ slug: data.slug, file, updated: existed, chapters: data.chapters.length, topics });
}
