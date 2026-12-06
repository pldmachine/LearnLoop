// Lokalny generator filmów (bez X Pilot, prawie za darmo):
//   scenariusz → zdanie po zdaniu: lektor Edge TTS (msedge-tts) + stan slajdu (podświetlone linie kodu, odsłonięte
//   elementy diagramu / listy, wersja kodu, napis) → zrzuty slajdów (Edge/Chrome przez playwright-core, diagramy Mermaid)
//   → ffmpeg (ffmpeg-static): płynne przejścia (xfade) + głos → MP4, do tego napisy .srt obok filmu.
// Znaczniki w narracji (nie są czytane): [[3-5]] podświetl linie 3–5, [[0]] bez podświetlenia,
// [[+]] pokaż kolejny węzeł diagramu / punkt listy, [[>]] następna wersja kodu (kolejny blok kodu).
// Jeden film naraz. Stan w bazie (videos[key]): status 'building', build: { step, done, total }.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import hljs from 'highlight.js';
import { markdownToHtml } from './content.js';
import { getVideo, setVideo } from './db.js';

export const LOCAL_VOICES = [
  { id: 'pl-PL-MarekNeural', title: 'Marek', tags: ['male'] },
  { id: 'pl-PL-ZofiaNeural', title: 'Zofia', tags: ['female'] },
];
export const DEFAULT_LOCAL_VOICE = LOCAL_VOICES[0].id;
const W = 1920, H = 1080, FPS = 30;
const PAD = 0.7;   // pauza na końcu sceny [s]
const FADE = 0.25; // przejście między stanami slajdu [s]
const COVER = 3;   // plansza tytułowa [s]
const SAMPLES_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), 'data', 'voice-samples');
const MERMAID_JS = path.join(/* turbopackIgnore: true */ process.cwd(), 'node_modules', 'mermaid', 'dist', 'mermaid.min.js');

const running = () => (globalThis.__localVideo ||= { key: null });
export const MARKER_RE = /\[\[\s*([^\]]*?)\s*\]\]/g;
export const stripMarkers = (s) => String(s || '').replace(MARKER_RE, '').replace(/[ \t]{2,}/g, ' ');
// Fragmenty w języku obcym: [en]How are you?[/en], [de]…[/de], [en-GB]…[/en-GB] – czytane natywnym głosem.
export const LANG_RE = /\[([a-z]{2,3}(?:-[A-Z]{2})?)\]([\s\S]*?)\[\/\1\]/g;
export const stripLang = (s) => String(s || '').replace(LANG_RE, '$2');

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
    if (!stripMarkers(narration).trim()) continue;
    scenes.push({ title: head, narration, screen: field('Na ekranie') });
  }
  return { title, scenes };
}

/** Treść slajdu: bloki kodu (wersje), diagram Mermaid i reszta (Markdown). */
function screenParts(md) {
  const code = [];
  let mermaid = null;
  const rest = String(md || '').replace(/```([\w+-]*)[^\n]*\n([\s\S]*?)```/g, (_, lang, body) => {
    if (lang.toLowerCase() === 'mermaid') { mermaid = mermaid || body.trim(); return ''; }
    code.push({ lang: lang || 'plaintext', lines: body.replace(/\s+$/, '').split('\n') });
    return '';
  }).trim();
  return { code, mermaid, rest };
}

/** Narracja → jednostki (zdania) ze stanem slajdu. */
function sceneUnits(narration, parts, listItems) {
  const tokens = String(narration).split(/(\[\[[^\]]*\]\])/);
  const plus = (narration.match(/\[\[\s*\+\s*\]\]/g) || []).length;
  const revealTotal = parts.mermaid ? Infinity : listItems;
  const state = { anim: plus > 0, hl: null, codeIdx: 0, reveal: plus ? 0 : revealTotal };
  const units = [];
  for (const tok of tokens) {
    const m = tok.match(/^\[\[\s*(.*?)\s*\]\]$/);
    if (m) {
      const a = m[1];
      if (a === '+') state.reveal = state.reveal === Infinity ? Infinity : state.reveal + 1;
      else if (a === '>') { state.codeIdx = Math.min(state.codeIdx + 1, Math.max(0, parts.code.length - 1)); state.hl = null; }
      else if (/^0$|^-$/.test(a)) state.hl = null;
      else {
        const r = a.match(/^(\d+)\s*(?:[-–]\s*(\d+))?$/);
        if (r) state.hl = [Number(r[1]), Number(r[2] || r[1])];
      }
      continue;
    }
    const kept = [];
    // Obcy fragment zakończony kropką / pytajnikiem kończy też zdanie (\u0003 = koniec zdania).
    const safe = tok.replace(/\s+/g, ' ').trim().replace(LANG_RE, (m, _l, inner) => `\u0001${kept.push(m) - 1}\u0002${/[.!?…]["”»]?\s*$/.test(inner) ? '\u0003' : ''}`);
    const sentences = safe.match(/[^.!?…\u0003]+(?:[.!?…\u0003]+["”»]?|$)/g) || [];
    for (const s of sentences) {
      const text = s.replace(/\u0003/g, '').trim().replace(/\u0001(\d+)\u0002/g, (_, i) => kept[Number(i)]);
      if (text.length > 1) units.push({ text, state: { ...state } });
    }
  }
  // Diagram bez znaczników [[+]] – pokazany od razu cały.
  if (parts.mermaid && !plus) units.forEach((u) => { u.state.reveal = Infinity; });
  // Lista z mniejszą liczbą [[+]] niż punktów: pozostałe punkty pokaż przy ostatnim zdaniu sceny.
  if (!parts.mermaid && plus && plus < listItems && units.length) units[units.length - 1].state.reveal = listItems;
  return units;
}

// ---------- Slajdy ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function codeHtml({ lang, lines }, idx) {
  const language = hljs.getLanguage(lang) ? lang : 'plaintext';
  const rows = lines.map((l, i) => {
    const h = l.trim() ? hljs.highlight(l, { language, ignoreIllegals: true }).value : '&nbsp;';
    return `<div class="ln" data-n="${i + 1}"><span class="num">${i + 1}</span><span class="src">${h}</span></div>`;
  }).join('');
  return `<div class="code" data-idx="${idx}"><div class="code-bar"><i></i><i></i><i></i><span>${esc(language)}</span></div><pre>${rows}</pre></div>`;
}

const css = () => {
  let hl = '';
  try { hl = fs.readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), 'node_modules', 'highlight.js', 'styles', 'github-dark.css'), 'utf8'); } catch { /* bez kolorów */ }
  return `${hl}
  * { box-sizing: border-box; }
  html, body { margin:0; width:${W}px; height:${H}px; overflow:hidden; }
  body { font-family: 'Segoe UI', 'Noto Sans', Inter, Arial, sans-serif; color:#0f172a; background: linear-gradient(135deg,#ffffff 0%,#eef2ff 100%); }
  .slide { position:absolute; inset:0; display:flex; flex-direction:column; }
  /* Nagłówek jak pasek strony: tło, akcent z lewej i linia oddzielająca od treści */
  header { flex:none; display:flex; align-items:center; gap: 34px; padding: 34px 110px 30px; background:#ffffff;
    border-bottom: 3px solid #dbe4ff; box-shadow: 0 6px 24px rgba(15,23,42,.06); }
  header .accent { width: 10px; align-self: stretch; border-radius: 5px; background: linear-gradient(180deg,#3b6ee8,#6d9bff); }
  header .titles { min-width:0; }
  .kicker { font-size: 26px; color:#64748b; font-weight:600; letter-spacing:.04em; text-transform: uppercase; margin-bottom: 6px; }
  h1 { font-size: 56px; line-height:1.12; margin:0; font-weight:700; color:#0f172a; }
  .slide > .content { padding: 46px 110px 70px; }
  .content { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:center; gap: 26px; }
  .text { font-size: 38px; line-height:1.45; }
  .text p { margin: 0 0 10px; }
  .text ul, .text ol { margin:0; padding-left: 1.2em; }
  .text li { margin: 10px 0; transition: none; }
  .text li.hidden { visibility:hidden; }
  .text li.fresh { color:#3b6ee8; }
  .text code { font-family: 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; font-size:.88em; background:#e2e8f0; padding: 2px 10px; border-radius: 8px; }
  .text table { border-collapse: collapse; font-size: 32px; background:#fff; border-radius: 16px; overflow:hidden; box-shadow: 0 10px 30px rgba(15,23,42,.08); }
  .text th, .text td { padding: 14px 26px; border-bottom: 2px solid #e2e8f0; text-align:left; }
  .text th { background:#1e293b; color:#fff; font-weight:600; }
  .text blockquote { margin:0; padding: 16px 26px; border-left: 8px solid #f59e0b; background:#fffbeb; border-radius: 10px; }
  .visual { display:flex; gap: 40px; align-items:center; justify-content:center; min-height:0; }
  .visual > * { flex: 1 1 0; min-width:0; }
  .visual > .codes { flex: 1.35 1 0; }
  .code { display:none; background:#0d1117; border-radius: 22px; box-shadow: 0 20px 50px rgba(15,23,42,.25); overflow:hidden; }
  .code.on { display:block; }
  .code-bar { display:flex; align-items:center; gap:10px; padding: 14px 22px; background:#161b22; color:#8b949e; font: 22px 'Cascadia Code', Consolas, monospace; }
  .code-bar i { width:14px; height:14px; border-radius:50%; background:#30363d; display:inline-block; }
  .code-bar span { margin-left: 12px; }
  .code pre { margin:0; padding: 22px 0; font: 32px/1.55 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; color:#e6edf3; }
  .ln { display:flex; padding: 0 36px 0 0; border-left: 8px solid transparent; }
  .ln .num { width: 70px; text-align:right; padding-right: 26px; color:#484f58; flex: none; }
  .ln .src { white-space: pre; }
  .code.focus .ln { opacity: .38; }
  .code.focus .ln.hl { opacity: 1; background: rgba(56,139,253,.18); border-left-color:#3b82f6; }
  .diagram { display:flex; justify-content:center; align-items:center; }
  .diagram svg { display:block; }
  .diagram .node.hidden, .diagram .flowchart-link.hidden, .diagram .label.hidden, .diagram .edgeLabel.hidden, .diagram marker.hidden { opacity: 0; }
  .diagram .node.fresh rect, .diagram .node.fresh polygon, .diagram .node.fresh circle, .diagram .node.fresh path { stroke:#f59e0b !important; stroke-width: 4px !important; }
  .sub { position:absolute; left: 50%; bottom: 96px; transform: translateX(-50%); width: max-content; max-width: 1500px; text-align:center; font-size: 34px; line-height:1.35; color:#fff; background: rgba(15,23,42,.84); padding: 12px 28px; border-radius: 14px; }
  .sub:empty { display:none; }
  .sub em.fx { font-style: normal; color:#fcd34d; font-weight:600; }
  .foot { position:absolute; left:110px; right:110px; bottom:44px; display:flex; align-items:center; gap:24px; font-size:24px; color:#64748b; }
  .bar { flex:1; height:8px; background:#e2e8f0; border-radius:4px; overflow:hidden; }
  .bar i { display:block; height:100%; background:#3b6ee8; }
  .cover { justify-content:center; padding: 0 110px 80px; background: linear-gradient(135deg,#1e293b 0%,#3b6ee8 100%); color:#fff; }
  .cover .kicker { text-transform:none; letter-spacing:0; }
  .cover h1 { font-size: 88px; margin-bottom: 30px; }
  .cover .kicker { color:#bfdbfe; font-size: 34px; }
  `;
};

function slideHtml({ kicker, title, parts, index, total, cover }) {
  const text = parts?.rest ? markdownToHtml(parts.rest) : '';
  const codes = (parts?.code || []).map(codeHtml).join('');
  const visual = codes || parts?.mermaid ? `<div class="visual">${codes ? `<div class="codes">${codes}</div>` : ''}${parts?.mermaid ? '<div class="diagram" id="diagram"></div>' : ''}</div>` : '';
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><style>${css()}</style></head><body>
<div class="slide${cover ? ' cover' : ''}">
  ${cover
    ? `<div class="kicker">${esc(kicker)}</div><h1>${esc(title)}</h1>`
    : `<header><div class="accent"></div><div class="titles"><div class="kicker">${esc(kicker)}</div><h1>${esc(title)}</h1></div></header>
  <div class="content">${text ? `<div class="text">${text}</div>` : ''}${visual}</div>`}
</div>
</body></html>`;
}

// Wykonywane w przeglądarce: zmniejsza czcionki, aż kod i treść zmieszczą się na slajdzie (wszystkie wersje kodu naraz).
function fitSlide() {
  const content = document.querySelector('.content');
  if (!content) return;
  const codes = [...document.querySelectorAll('.code')];
  const pres = codes.map((c) => c.querySelector('pre'));
  const text = document.querySelector('.text');
  const tooWide = () => codes.some((c, i) => {
    c.style.display = 'block';
    const over = pres[i].scrollWidth > c.clientWidth + 1;
    c.style.display = '';
    return over;
  });
  const tooTall = () => {
    let over = false;
    codes.forEach((c) => { c.style.display = 'block'; });
    codes.forEach((c, i) => { codes.forEach((d, j) => { d.style.display = i === j ? 'block' : 'none'; }); if (content.scrollHeight > content.clientHeight + 1) over = true; });
    codes.forEach((c) => { c.style.display = ''; });
    if (!codes.length && content.scrollHeight > content.clientHeight + 1) over = true;
    return over;
  };
  // Diagram: wypełnij wolne miejsce (Mermaid rysuje go małego), proporcje trzyma viewBox.
  const svg = document.querySelector('#diagram svg');
  if (svg) {
    const box = svg.parentElement;
    const h = Math.max(300, content.clientHeight - (text ? text.offsetHeight + 26 : 0));
    svg.removeAttribute('style');
    svg.setAttribute('width', String(box.clientWidth));
    svg.setAttribute('height', String(Math.min(h - 10, 640)));
  }
  let codeSize = 32, textSize = 38;
  for (let i = 0; i < 30 && (tooWide() || tooTall()); i++) {
    if (codeSize > 18) codeSize -= 2;
    if (textSize > 26) textSize -= 1;
    pres.forEach((p) => { p.style.fontSize = `${codeSize}px`; });
    if (text) text.style.fontSize = `${textSize}px`;
  }
}

// Wykonywane w przeglądarce: ustawia stan slajdu (podświetlenie, odsłonięte elementy, wersja kodu, napis).
function applyState({ hl, codeIdx, reveal, sub, anim }) {
  document.querySelectorAll('.code').forEach((c, i) => {
    c.classList.toggle('on', i === codeIdx);
    c.classList.toggle('focus', !!hl);
    c.querySelectorAll('.ln').forEach((l) => {
      const n = Number(l.dataset.n);
      l.classList.toggle('hl', !!hl && n >= hl[0] && n <= hl[1]);
    });
  });
  const r = reveal === null ? Infinity : reveal;
  const svg = document.querySelector('#diagram svg');
  if (svg) {
    const nodes = [...svg.querySelectorAll('g.node')];
    const name = (n) => (n.id.match(/flowchart-(.+)-\d+$/) || [])[1];
    const shown = new Set(nodes.slice(0, r).map(name));
    nodes.forEach((n, i) => { n.classList.toggle('hidden', i >= r); n.classList.toggle('fresh', anim && r !== Infinity && i === r - 1); });
    const edgeVisible = (id) => {
      const m = String(id || '').match(/^L_(.+)_(.+)_\d+$/);
      return !m || (shown.has(m[1]) && shown.has(m[2]));
    };
    svg.querySelectorAll('path.flowchart-link').forEach((p) => p.classList.toggle('hidden', !edgeVisible(p.dataset.id || p.id.replace(/^.*?(L_)/, 'L_'))));
    svg.querySelectorAll('.edgeLabels g.label[data-id]').forEach((g) => {
      const vis = edgeVisible(g.dataset.id);
      g.classList.toggle('hidden', !vis);
      g.parentElement?.classList.toggle('hidden', !vis);
    });
  } else {
    const items = [...document.querySelectorAll('.text li')];
    items.forEach((li, i) => { li.classList.toggle('hidden', i >= r); li.classList.toggle('fresh', anim && i === r - 1); });
  }
  const s = document.getElementById('sub');
  if (s) s.innerHTML = sub || '';
}

async function launchBrowser() {
  const { chromium } = await import('playwright-core');
  let last;
  for (const channel of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel, headless: true }); } catch (e) { last = e; }
  }
  throw new Error(`Nie mogę uruchomić Edge ani Chrome do rysowania slajdów: ${last?.message?.split('\n')[0]}`);
}

// ---------- Głos ----------
const xml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const speakable = (s) => stripLang(stripMarkers(s)).replace(/`([^`]*)`/g, '$1').replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();

// Głosy dla fragmentów obcojęzycznych: płeć jak u lektora; dla innych języków – pierwszy pasujący głos z listy Edge.
const FOREIGN_VOICES = {
  en: ['en-US-AndrewNeural', 'en-US-AvaNeural'], 'en-us': ['en-US-AndrewNeural', 'en-US-AvaNeural'], 'en-gb': ['en-GB-RyanNeural', 'en-GB-SoniaNeural'],
  de: ['de-DE-ConradNeural', 'de-DE-KatjaNeural'], es: ['es-ES-AlvaroNeural', 'es-ES-ElviraNeural'], fr: ['fr-FR-HenriNeural', 'fr-FR-DeniseNeural'],
  it: ['it-IT-DiegoNeural', 'it-IT-ElsaNeural'], pt: ['pt-PT-DuarteNeural', 'pt-PT-RaquelNeural'], ru: ['ru-RU-DmitryNeural', 'ru-RU-SvetlanaNeural'],
  uk: ['uk-UA-OstapNeural', 'uk-UA-PolinaNeural'], cs: ['cs-CZ-AntoninNeural', 'cs-CZ-VlastaNeural'], nl: ['nl-NL-MaartenNeural', 'nl-NL-ColetteNeural'],
  ja: ['ja-JP-KeitaNeural', 'ja-JP-NanamiNeural'], zh: ['zh-CN-YunxiNeural', 'zh-CN-XiaoxiaoNeural'], ko: ['ko-KR-InJoonNeural', 'ko-KR-SunHiNeural'],
};
async function foreignVoice(lang, baseVoice) {
  const female = LOCAL_VOICES.find((v) => v.id === baseVoice)?.tags.includes('female') ? 1 : 0;
  const known = FOREIGN_VOICES[lang.toLowerCase()];
  if (known) return known[female];
  try {
    globalThis.__edgeVoices ||= await (async () => { const { MsEdgeTTS } = await import('msedge-tts'); const t = new MsEdgeTTS(); try { return await t.getVoices(); } finally { try { t.close(); } catch { /* */ } } })();
    const list = globalThis.__edgeVoices.filter((v) => v.Locale.toLowerCase().startsWith(lang.toLowerCase()));
    const g = list.find((v) => v.Gender === (female ? 'Female' : 'Male')) || list[0];
    if (g) return g.ShortName;
  } catch { /* brak listy */ }
  return baseVoice;
}

/** Zdanie z fragmentami [xx]…[/xx]: każdy kawałek swoim głosem, potem sklejenie w jedno nagranie. */
async function tts(text, voice, outFile) {
  const parts = [];
  let last = 0;
  for (const m of String(text).matchAll(LANG_RE)) {
    if (m.index > last) parts.push({ voice, text: text.slice(last, m.index) });
    parts.push({ voice: await foreignVoice(m[1], voice), text: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ voice, text: text.slice(last) });
  const spoken = parts.filter((p) => /[\p{L}\p{N}]/u.test(speakable(p.text)));
  if (spoken.length <= 1) return ttsOne(spoken[0]?.text ?? stripLang(text), spoken[0]?.voice ?? voice, outFile);
  const files = [];
  for (let i = 0; i < spoken.length; i++) {
    const f = outFile.replace(/\.mp3$/, `_p${i}.mp3`);
    await ttsOne(spoken[i].text, spoken[i].voice, f);
    files.push(f);
  }
  const ff = await ffmpegPath();
  const args = ['-y', '-hide_banner'];
  files.forEach((f) => args.push('-i', f));
  args.push('-filter_complex', `${files.map((_, i) => `[${i}:a]`).join('')}concat=n=${files.length}:v=0:a=1[a]`, '-map', '[a]', '-c:a', 'libmp3lame', '-b:a', '96k', outFile);
  await run(ff, args);
  files.forEach((f) => fs.rmSync(f, { force: true }));
  return outFile;
}

// Nagrania zdań są zapamiętywane (folder tymczasowy), więc ponowne złożenie filmu po poprawce slajdów nie czeka na lektora.
const TTS_CACHE = path.join(os.tmpdir(), 'learnloop-tts');
async function ttsOne(text, voice, outFile) {
  const cached = path.join(TTS_CACHE, `${crypto.createHash('sha1').update(`${voice}
${speakable(text)}`).digest('hex')}.mp3`);
  if (fs.existsSync(cached)) { fs.copyFileSync(cached, outFile); return outFile; }
  await ttsFresh(text, voice, outFile);
  try { fs.mkdirSync(TTS_CACHE, { recursive: true }); fs.copyFileSync(outFile, cached); } catch { /* bez pamięci podręcznej */ }
  return outFile;
}
async function ttsFresh(text, voice, outFile) {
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
const ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2'];

/** Klip sceny: obrazy (każdy przez swój czas) z przejściami xfade + dźwięki jednostek po kolei. */
async function sceneClip(ff, work, name, images, durs, audios, total) {
  const args = ['-y', '-hide_banner'];
  images.forEach((img, i) => {
    const len = durs[i] + (i < images.length - 1 ? FADE : 0);
    args.push('-loop', '1', '-framerate', String(FPS), '-t', len.toFixed(3), '-i', img);
  });
  audios.forEach((a) => args.push('-i', a));
  if (!audios.length) args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
  const f = [];
  let v = '[0:v]', acc = 0;
  for (let i = 1; i < images.length; i++) {
    acc += durs[i - 1];
    const out = `[v${i}]`;
    f.push(`${v}[${i}:v]xfade=transition=fade:duration=${FADE}:offset=${acc.toFixed(3)}${out}`);
    v = out;
  }
  f.push(`${v}scale=${W}:${H},format=yuv420p,fade=t=in:st=0:d=0.3:color=white,fade=t=out:st=${Math.max(0, total - 0.3).toFixed(3)}:d=0.3:color=white[vout]`);
  if (audios.length) {
    const ins = audios.map((_, i) => `[${images.length + i}:a]`).join('');
    f.push(`${ins}concat=n=${audios.length}:v=0:a=1,aresample=48000,apad=whole_dur=${total.toFixed(3)}[aout]`);
  }
  const out = path.join(work, `${name}.mp4`);
  args.push('-filter_complex', f.join(';'), '-map', '[vout]');
  if (audios.length) args.push('-map', '[aout]');
  else args.push('-map', `${images.length}:a`);
  args.push('-t', total.toFixed(3), ...ENC, out);
  await run(ff, args, work);
  return out;
}

const srtTime = (t) => {
  const ms = Math.round(t * 1000);
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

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
  setVideo(key, { status: 'building', engine: 'local', localVoice: useVoice, error: null, errorStep: null, file: null, build: { done: 0, total: 1, step: 'Przygotowuję…' }, startedAt: new Date().toISOString() });
  build(found, title, scenes, useVoice).catch((e) => {
    if (running().cancel) return; // przerwane przez użytkownika – stan już ustawiony
    setVideo(key, { status: 'error', errorStep: 'local', error: e.message });
  }).finally(() => { running().key = null; });
  return getVideo(key);
}

export function cancelLocal(key) {
  if (running().key === key) running().cancel = true;
}
export const isBuilding = (key) => running().key === key;

async function build(found, title, scenes, voice) {
  const key = found.topic.key;
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'learnloop-film-'));
  const ff = await ffmpegPath();
  const kicker = `${found.project.name} · ${found.topic.title}`;
  const n = scenes.length;

  // Plan: sceny → części slajdu → jednostki (zdania ze stanem)
  const plan = scenes.map((s) => {
    const parts = screenParts(s.screen);
    const listItems = parts.rest ? (markdownToHtml(parts.rest).match(/<li>/g) || []).length : 0;
    return { ...s, parts, units: sceneUnits(s.narration, parts, listItems) };
  });
  const unitCount = plan.reduce((a, s) => a + s.units.length, 0);
  const total = unitCount * 2 + n + 2;
  let done = 0;
  const step = (text) => {
    if (running().cancel) throw new Error('Przerwano.');
    setVideo(key, { build: { done, total, step: text } });
  };

  // 1. Lektor: każde zdanie osobno (dokładna synchronizacja slajdów i napisów)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < plan[i].units.length; k++) {
      step(`Lektor: scena ${i + 1} z ${n}, zdanie ${k + 1} z ${plan[i].units.length}`);
      const u = plan[i].units[k];
      u.audio = path.join(work, `a${i}_${k}.mp3`);
      await tts(u.text, voice, u.audio);
      u.sec = await duration(ff, u.audio);
      done++;
    }
  }

  // 2. Slajdy (zrzut na każde zdanie)
  step('Rysuję slajdy…');
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.setContent(slideHtml({ kicker, title, cover: true }), { waitUntil: 'load' });
    plan.cover = path.join(work, 'cover.png');
    await page.screenshot({ path: plan.cover });
    done++;
    for (let i = 0; i < n; i++) {
      step(`Slajdy: scena ${i + 1} z ${n}`);
      const sc = plan[i];
      await page.setContent(slideHtml({ kicker, title: sc.title, parts: sc.parts, index: i + 1, total: n }), { waitUntil: 'load' });
      if (sc.parts.mermaid) {
        await page.addScriptTag({ path: MERMAID_JS });
        const err = await page.evaluate(async (src) => {
          try {
            window.mermaid.initialize({ startOnLoad: false, theme: 'base', securityLevel: 'loose',
              themeVariables: { fontFamily: 'Segoe UI, Arial, sans-serif', fontSize: '26px', primaryColor: '#e0e7ff', primaryBorderColor: '#3b6ee8', lineColor: '#475569', primaryTextColor: '#0f172a' },
              flowchart: { htmlLabels: true, curve: 'basis', nodeSpacing: 60, rankSpacing: 70 } });
            const { svg } = await window.mermaid.render('dg', src);
            document.getElementById('diagram').innerHTML = svg;
            return null;
          } catch (e) { return String(e?.message || e); }
        }, sc.parts.mermaid);
        if (err) setVideo(key, { build: { done, total, step: `Diagram w scenie ${i + 1} nie wyszedł: ${err.slice(0, 120)}` } });
      }
      await page.evaluate(fitSlide);
      sc.images = [];
      for (let k = 0; k < sc.units.length; k++) {
        const u = sc.units[k];
        const sub = esc(stripMarkers(u.text)).replace(LANG_RE, (_, lang, t) => `<em class="fx" lang="${lang}">${t}</em>`);
        await page.evaluate(applyState, { ...u.state, reveal: u.state.reveal === Infinity ? null : u.state.reveal, sub });
        const img = path.join(work, `s${i}_${k}.png`);
        await page.screenshot({ path: img });
        sc.images.push(img);
        done++;
      }
    }
  } finally { await browser.close(); }

  // 3. Klipy scen z przejściami i napisy SRT
  const segs = [];
  const srt = [];
  let t = COVER;
  step('Składam film…');
  segs.push(await sceneClip(ff, work, 'seg_cover', [plan.cover], [COVER], [], COVER));
  for (let i = 0; i < n; i++) {
    step(`Składam film: scena ${i + 1} z ${n}`);
    const sc = plan[i];
    const durs = sc.units.map((u, k) => u.sec + (k === sc.units.length - 1 ? PAD : 0));
    const sceneTotal = durs.reduce((a, b) => a + b, 0);
    sc.units.forEach((u, k) => {
      srt.push(`${srt.length + 1}\n${srtTime(t)} --> ${srtTime(t + u.sec)}\n${stripLang(stripMarkers(u.text))}\n`);
      t += durs[k];
    });
    segs.push(await sceneClip(ff, work, `seg_${String(i).padStart(2, '0')}`, sc.images, durs, sc.units.map((u) => u.audio), sceneTotal));
    done++;
  }

  // 4. Złączenie i zapis (MP4 + SRT)
  step('Zapisuję MP4…');
  const { videoFilePath } = await import('./video.js');
  const file = videoFilePath(found.project, found.topic);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const listAll = path.join(work, 'all.txt');
  fs.writeFileSync(listAll, segs.map((s) => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
  const tmp = `${file}.part.mp4`;
  await run(ff, ['-y', '-hide_banner', '-f', 'concat', '-safe', '0', '-i', listAll, '-c', 'copy', '-movflags', '+faststart', tmp], work);
  fs.renameSync(tmp, file);
  fs.writeFileSync(file.replace(/\.mp4$/, '.srt'), srt.join('\n'), 'utf8');
  setVideo(key, { status: 'done', file, previewUrl: null, conversationId: null, build: { done: total, total, step: 'Gotowe', seconds: Math.round(t) } });
  fs.rmSync(work, { recursive: true, force: true });
}
