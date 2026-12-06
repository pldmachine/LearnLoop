// Lokalny generator filmów (bez X Pilot, prawie za darmo):
//   scenariusz (ten sam co dla X Pilot) → slajdy HTML (Edge/Chrome przez playwright-core, zrzuty 1920×1080)
//   → lektor Edge TTS (msedge-tts, polskie głosy neuronowe) → ffmpeg (ffmpeg-static) składa MP4.
// Jeden film naraz. Stan w bazie (videos[key]): status 'building', build: { step, done, total, log }.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { markdownToHtml } from './content.js';
import { getVideo, setVideo } from './db.js';

export const LOCAL_VOICES = [
  { id: 'pl-PL-MarekNeural', title: 'Marek', tags: ['male'] },
  { id: 'pl-PL-ZofiaNeural', title: 'Zofia', tags: ['female'] },
];
export const DEFAULT_LOCAL_VOICE = LOCAL_VOICES[0].id;
const W = 1920, H = 1080, FPS = 30, PAD = 0.7; // pauza po narracji sceny [s]
const SAMPLES_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), 'data', 'voice-samples');

const running = () => (globalThis.__localVideo ||= { key: null });

// ---------- Scenariusz → sceny ----------
export function parseScript(script) {
  const text = String(script || '').replace(/\r/g, '');
  const title = (text.match(/^# (.+)$/m) || [, 'Film'])[1].trim();
  const scenes = [];
  for (const block of text.split(/^## /m).slice(1)) {
    const lines = block.split('\n');
    const head = lines.shift().replace(/^Scena\s*\d+\s*[:.–-]\s*/i, '').trim();
    const body = lines.join('\n');
    const field = (name) => {
      const m = body.match(new RegExp(`\\*\\*${name}:\\*\\*([\\s\\S]*?)(?=\\n\\*\\*(?:Cel|Narracja|Na ekranie|Wizualizacja):\\*\\*|$)`));
      return m ? m[1].trim() : '';
    };
    const narration = field('Narracja');
    if (!narration) continue;
    scenes.push({ title: head, narration, screen: field('Na ekranie') });
  }
  return { title, scenes };
}

// ---------- Slajdy ----------
const css = () => {
  let hl = '';
  try { hl = fs.readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), 'node_modules', 'highlight.js', 'styles', 'github-dark.css'), 'utf8'); } catch { /* bez kolorów */ }
  return `${hl}
  * { box-sizing: border-box; }
  html, body { margin:0; width:${W}px; height:${H}px; }
  body { font-family: 'Segoe UI', 'Noto Sans', Inter, Arial, sans-serif; color:#0f172a; background: linear-gradient(135deg,#ffffff 0%,#eef2ff 100%); }
  .slide { position:absolute; inset:0; padding: 90px 120px 110px; display:flex; flex-direction:column; }
  .kicker { font-size: 30px; color:#3b6ee8; font-weight:600; letter-spacing:.02em; margin-bottom: 14px; }
  h1 { font-size: 68px; line-height:1.1; margin:0 0 46px; font-weight:700; }
  .content { flex:1; display:flex; flex-direction:column; justify-content:center; gap: 28px; font-size: 40px; line-height:1.45; }
  .content p { margin: 0; }
  .content ul, .content ol { margin:0; padding-left: 1.2em; }
  .content li { margin: 14px 0; }
  .content li.hidden { visibility:hidden; }
  .content code { font-family: 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; font-size: .9em; background:#e2e8f0; padding: 2px 10px; border-radius: 8px; }
  .content pre { margin:0; background:#0d1117; border-radius: 22px; padding: 38px 46px; box-shadow: 0 20px 50px rgba(15,23,42,.25); }
  .content pre code { background:none; padding:0; font-size: 34px; line-height:1.55; color:#e6edf3; }
  .content table { border-collapse: collapse; font-size: 34px; background:#fff; border-radius: 16px; overflow:hidden; box-shadow: 0 10px 30px rgba(15,23,42,.08); }
  .content th, .content td { padding: 18px 28px; border-bottom: 2px solid #e2e8f0; text-align:left; }
  .content th { background:#1e293b; color:#fff; font-weight:600; }
  .content blockquote { margin:0; padding: 20px 30px; border-left: 8px solid #f59e0b; background:#fffbeb; border-radius: 10px; }
  .foot { position:absolute; left:120px; right:120px; bottom:48px; display:flex; align-items:center; gap:24px; font-size:24px; color:#64748b; }
  .bar { flex:1; height:8px; background:#e2e8f0; border-radius:4px; overflow:hidden; }
  .bar i { display:block; height:100%; background:#3b6ee8; }
  .cover { justify-content:center; background: linear-gradient(135deg,#1e293b 0%,#3b6ee8 100%); color:#fff; }
  .cover h1 { font-size: 92px; margin-bottom: 30px; }
  .cover .kicker { color:#bfdbfe; font-size: 36px; }
  `;
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function slideHtml({ kicker, title, contentHtml, index, total, cover }) {
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>${css()}</style></head><body>
<div class="slide${cover ? ' cover' : ''}">
  <div class="kicker">${esc(kicker)}</div>
  <h1>${esc(title)}</h1>
  ${cover ? '' : `<div class="content">${contentHtml}</div>`}
</div>
${cover ? '' : `<div class="foot"><span>${index} / ${total}</span><div class="bar"><i style="width:${Math.round((index / total) * 100)}%"></i></div></div>`}
</body></html>`;
}

/** Kroki sceny: listy odsłaniane punkt po punkcie, reszta od razu. Zwraca listę HTML treści. */
function sceneSteps(screenMd) {
  const html = screenMd ? markdownToHtml(screenMd) : '';
  const items = (html.match(/<li>/g) || []).length;
  if (items < 2 || items > 6) return [html];
  const steps = [];
  for (let k = 1; k <= items; k++) {
    let i = 0;
    steps.push(html.replace(/<li>/g, () => (++i > k ? '<li class="hidden">' : '<li>')));
  }
  return steps;
}

async function launchBrowser() {
  const { chromium } = await import('playwright-core');
  const tries = [{ channel: 'msedge' }, { channel: 'chrome' }];
  let last;
  for (const t of tries) {
    try { return await chromium.launch({ ...t, headless: true }); } catch (e) { last = e; }
  }
  throw new Error(`Nie mogę uruchomić Edge ani Chrome do rysowania slajdów: ${last?.message?.split('\n')[0]}`);
}

// ---------- Głos ----------
const xml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const speakable = (s) => String(s).replace(/`([^`]*)`/g, '$1').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();

async function tts(text, voice, outFile) {
  const { MsEdgeTTS, OUTPUT_FORMAT } = await import('msedge-tts');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tts-'));
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    const t = new MsEdgeTTS();
    try {
      await t.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioFilePath } = await t.toFile(dir, xml(speakable(text)));
      fs.copyFileSync(audioFilePath, outFile);
      fs.rmSync(dir, { recursive: true, force: true });
      return outFile;
    } catch (e) { lastErr = e; } finally { try { t.close(); } catch { /* już zamknięte */ } }
  }
  throw new Error(`Edge TTS nie odpowiada: ${lastErr?.message || lastErr}`);
}

export async function localVoiceSample(voice) {
  if (!LOCAL_VOICES.some((v) => v.id === voice)) throw new Error('Nieznany głos.');
  const file = path.join(SAMPLES_DIR, `edge-${voice}.mp3`);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(SAMPLES_DIR, { recursive: true });
    await tts('Cześć! Dziś zobaczysz, skąd obiekt bierze metody, których sam nie ma. Zaczynajmy.', voice, file);
  }
  return file;
}

// ---------- ffmpeg ----------
async function ffmpegPath() {
  const m = await import('ffmpeg-static');
  const p = m.default || m;
  if (!p || !fs.existsSync(p)) throw new Error('Brak ffmpeg (pakiet ffmpeg-static). Uruchom npm install w learning-dashboard.');
  return p;
}
function run(bin, args, cwd) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { cwd, windowsHide: true, maxBuffer: 64 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`ffmpeg: ${String(stderr || err.message).trim().split('\n').slice(-4).join(' ')}`));
      else resolve(String(stderr));
    });
  });
}
async function duration(ff, file) {
  const out = await run(ff, ['-hide_banner', '-i', file, '-f', 'null', '-']).catch((e) => e.message);
  const all = [...String(out).matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop() || String(out).match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!all) throw new Error('Nie mogę odczytać długości nagrania.');
  return Number(all[1]) * 3600 + Number(all[2]) * 60 + Number(all[3]);
}

// ---------- Budowa filmu ----------
export function buildLocalVideo(found, { voice } = {}) {
  const key = found.topic.key;
  if (running().key) throw new Error('Trwa tworzenie innego filmu – poczekaj, aż się skończy.');
  const v = getVideo(key);
  if (!v?.script) throw new Error('Najpierw przygotuj scenariusz.');
  const { title, scenes } = parseScript(v.script);
  if (!scenes.length) throw new Error('W scenariuszu nie ma scen z „**Narracja:**”.');
  const useVoice = LOCAL_VOICES.some((x) => x.id === voice) ? voice : (v.localVoice || DEFAULT_LOCAL_VOICE);
  running().key = key;
  running().cancel = false;
  const total = scenes.length * 2 + 2;
  setVideo(key, { status: 'building', engine: 'local', localVoice: useVoice, error: null, errorStep: null, file: null, build: { done: 0, total, step: 'Przygotowuję…' }, startedAt: new Date().toISOString() });
  build(found, title, scenes, useVoice, total).catch((e) => {
    if (running().cancel) return; // przerwane przez użytkownika – stan już ustawiony
    setVideo(key, { status: 'error', errorStep: 'local', error: e.message });
  }).finally(() => { running().key = null; });
  return getVideo(key);
}

export function cancelLocal(key) {
  if (running().key === key) running().cancel = true;
}

async function build(found, title, scenes, voice, total) {
  const key = found.topic.key;
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'learnloop-film-'));
  let done = 0;
  const step = (text) => {
    if (running().cancel) throw new Error('Przerwano.');
    setVideo(key, { build: { done, total, step: text } });
  };
  const ff = await ffmpegPath();
  const kicker = `${found.project.name} · ${found.topic.title}`;
  const n = scenes.length;

  // 1. Głos dla każdej sceny
  const audio = [];
  for (let i = 0; i < n; i++) {
    step(`Lektor: scena ${i + 1} z ${n}`);
    const f = path.join(work, `a${i}.mp3`);
    await tts(scenes[i].narration, voice, f);
    audio.push({ file: f, sec: await duration(ff, f) });
    done++;
  }

  // 2. Slajdy
  step('Rysuję slajdy…');
  const browser = await launchBrowser();
  const shots = []; // [scena][krok] → png
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    const shoot = async (html, file) => { await page.setContent(html, { waitUntil: 'load' }); await page.screenshot({ path: file }); return file; };
    const coverFile = await shoot(slideHtml({ kicker, title, cover: true }), path.join(work, 'cover.png'));
    shots.push([coverFile]);
    done++;
    for (let i = 0; i < n; i++) {
      step(`Slajdy: scena ${i + 1} z ${n}`);
      const files = [];
      const steps = sceneSteps(scenes[i].screen);
      for (let k = 0; k < steps.length; k++) {
        files.push(await shoot(slideHtml({ kicker, title: scenes[i].title, contentHtml: steps[k], index: i + 1, total: n }), path.join(work, `s${i}_${k}.png`)));
      }
      shots.push(files);
      done++;
    }
  } finally { await browser.close(); }

  // 3. Segmenty wideo
  const enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2'];
  const segs = [];
  const segment = async (name, images, audioFile, sec) => {
    const list = path.join(work, `${name}.txt`);
    const per = sec / images.length;
    const lines = images.flatMap((img) => [`file '${img.replace(/\\/g, '/')}'`, `duration ${per.toFixed(3)}`]);
    lines.push(`file '${images[images.length - 1].replace(/\\/g, '/')}'`);
    fs.writeFileSync(list, lines.join('\n'));
    const out = path.join(work, `${name}.mp4`);
    const fadeOut = Math.max(0, sec - 0.3).toFixed(2);
    const vf = `scale=${W}:${H},fps=${FPS},fade=t=in:st=0:d=0.3:color=white,fade=t=out:st=${fadeOut}:d=0.3:color=white`;
    const args = ['-y', '-hide_banner', '-f', 'concat', '-safe', '0', '-i', list];
    if (audioFile) args.push('-i', audioFile, '-af', `apad=whole_dur=${sec.toFixed(3)}`);
    else args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
    args.push('-vf', vf, '-t', sec.toFixed(3), ...enc, out);
    await run(ff, args, work);
    segs.push(out);
  };
  step('Składam film…');
  await segment('seg_cover', shots[0], null, 3);
  for (let i = 0; i < n; i++) {
    step(`Składam film: scena ${i + 1} z ${n}`);
    await segment(`seg_${String(i).padStart(2, '0')}`, shots[i + 1], audio[i].file, audio[i].sec + PAD);
  }

  // 4. Złączenie i zapis
  step('Zapisuję MP4…');
  const { videoFilePath } = await import('./video.js');
  const file = videoFilePath(found.project, found.topic);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const listAll = path.join(work, 'all.txt');
  fs.writeFileSync(listAll, segs.map((s) => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
  const tmp = `${file}.part.mp4`;
  await run(ff, ['-y', '-hide_banner', '-f', 'concat', '-safe', '0', '-i', listAll, '-c', 'copy', '-movflags', '+faststart', tmp], work);
  fs.renameSync(tmp, file);
  done = total;
  const seconds = Math.round(3 + audio.reduce((s, a) => s + a.sec + PAD, 0));
  setVideo(key, { status: 'done', file, previewUrl: null, conversationId: null, build: { done, total, step: 'Gotowe', seconds } });
  fs.rmSync(work, { recursive: true, force: true });
}

export const isBuilding = (key) => running().key === key;
