// Odtwarzanie / pobieranie zapisanego MP4 tematu (z obsługą Range, żeby działało przewijanie).
//   GET ?projectId&topicId[&download=1]   (&srt=1 → napisy .srt z lokalnego generatora)
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { findProjectTopic } from '@/lib/scan';
import { videoFilePath } from '@/lib/video';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const found = findProjectTopic(sp.get('projectId') || '', sp.get('topicId') || '');
  if (!found?.topic) return new Response('Nie znaleziono tematu.', { status: 404 });
  const file = videoFilePath(found.project, found.topic);
  if (sp.get('srt')) { // napisy z lokalnego generatora
    const srt = file.replace(/\.mp4$/, '.srt');
    if (!fs.existsSync(srt)) return new Response('Brak napisów.', { status: 404 });
    return new Response(fs.readFileSync(srt), { headers: { 'Content-Type': 'application/x-subrip; charset=utf-8', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(srt))}` } });
  }
  if (!fs.existsSync(file)) return new Response('Brak pliku MP4.', { status: 404 });
  const size = fs.statSync(file).size;
  const headers = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' };
  if (sp.get('download')) headers['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(file))}`;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (m) {
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })), {
      status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) },
    });
  }
  return new Response(Readable.toWeb(fs.createReadStream(file)), { headers: { ...headers, 'Content-Length': String(size) } });
}
