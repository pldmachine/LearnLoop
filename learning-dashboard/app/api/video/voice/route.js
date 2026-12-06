// Głosy lektora X Pilot.
//   GET ?edge=<głos>       → próbka darmowego głosu Edge TTS (lokalny silnik)
//   GET                    → lista głosów polskich (v2 natywne + v1 z próbką)
//   GET ?id&version        → zapisana próbka głosu (mp3)
//   POST { id, version }   → wygeneruj próbkę głosu v2 (płatne, jednorazowo)
import fs from 'node:fs';
import { listVoices, voiceSample } from '@/lib/video';
import { localVoiceSample } from '@/lib/localVideo';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  if (sp.get('edge')) { // próbka darmowego głosu Edge TTS (generowana przy pierwszym odsłuchu)
    try { return new Response(fs.readFileSync(await localVoiceSample(sp.get('edge'))), { headers: { 'Content-Type': 'audio/mpeg' } }); }
    catch (e) { return new Response(e.message, { status: 500 }); }
  }
  if (sp.get('id')) {
    try {
      const file = await voiceSampleIfExists(sp.get('id'), sp.get('version'));
      if (!file) return new Response('Brak próbki.', { status: 404 });
      return new Response(fs.readFileSync(file), { headers: { 'Content-Type': 'audio/mpeg' } });
    } catch (e) { return new Response(e.message, { status: 500 }); }
  }
  try { return Response.json({ voices: await listVoices() }); }
  catch (e) { return Response.json({ error: e.message, voices: [] }, { status: 400 }); }
}

async function voiceSampleIfExists(id, version) {
  const { default: path } = await import('node:path');
  const file = path.join(/* turbopackIgnore: true */ process.cwd(), 'data', 'voice-samples', `v${Number(version)}-${String(id).replace(/[^\w-]/g, '')}.mp3`);
  return fs.existsSync(file) ? file : null;
}

export async function POST(req) {
  const { id, version } = await req.json().catch(() => ({}));
  if (!id) return Response.json({ error: 'Brak głosu.' }, { status: 400 });
  try {
    await voiceSample(id, Number(version) || 2);
    return Response.json({ url: `/api/video/voice?id=${encodeURIComponent(id)}&version=${Number(version) || 2}` });
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
