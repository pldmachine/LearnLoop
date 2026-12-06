'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

const ACTIVE = ['scripting', 'outlining', 'producing', 'rendering', 'building'];
const elapsed = (from) => {
  const s = Math.max(0, Math.round((Date.now() - new Date(from)) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const kr = (n) => (n == null ? '—' : `${Math.round(n)} kr.`);
const mmss = (s) => (s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '—');

// Film z tematu. Scenariusz (Claude), potem silnik: lokalny (slajdy + Edge TTS + ffmpeg, za darmo)
// albo X Pilot (plan scen → film, płatny) → MP4.
export default function VideoPanel({ projectId, topicId, initial, hasKey, styles, durations, localVoices, hasContent }) {
  const [v, setV] = useState(initial);
  const [open, setOpen] = useState(initial.status !== 'new');
  const [script, setScript] = useState(initial.script || '');
  const [style, setStyle] = useState(initial.style || styles[0].id);
  const [duration, setDuration] = useState(initial.duration || durations[0].id);
  const [revise, setRevise] = useState('');
  const [voices, setVoices] = useState(null);
  const [voice, setVoice] = useState(initial.voice ? `${initial.voice.version}:${initial.voice.id}` : '2:2889');
  const [playing, setPlaying] = useState(null);
  const [engine, setEngine] = useState(initial.engine || 'local');
  const [localVoice, setLocalVoice] = useState(initial.localVoice || localVoices[0].id);
  const xpilot = engine === 'xpilot';
  const [credits, setCredits] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [, tick] = useState(0);
  const active = ACTIVE.includes(v.status);
  const q = `projectId=${encodeURIComponent(projectId)}&topicId=${encodeURIComponent(topicId)}`;

  const apply = (nv) => {
    setV((old) => {
      if (nv.script && nv.script !== old.script) setScript(nv.script);
      return nv;
    });
  };

  useEffect(() => {
    if (!open || !hasKey) return;
    api('GET', `/api/video?${q}&credits=1`).then((d) => { setCredits(d.credits ?? null); apply(d.video); }).catch(() => {});
  }, [open, hasKey, q, v.status === 'preview']); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open || !hasKey || voices || !xpilot) return;
    api('GET', '/api/video/voice').then((d) => setVoices(d.voices || [])).catch(() => setVoices([]));
  }, [open, hasKey, voices, xpilot]);

  const voiceObj = () => { const [version, id] = voice.split(':'); return { id, version: Number(version) }; };
  function playLocal() {
    setPlaying(localVoice);
    const a = new Audio(`/api/video/voice?edge=${encodeURIComponent(localVoice)}`);
    a.onended = a.onerror = () => setPlaying(null);
    a.play().catch(() => setPlaying(null));
  }
  async function playSample() {
    const cur = voices?.find((x) => `${x.version}:${x.id}` === voice);
    if (!cur) return;
    let url = cur.sample;
    if (!url) {
      if (!confirm(`Wygenerować próbkę głosu „${cur.title}” w X Pilot? To płatne, ale tanie (krótkie zdanie), i robi się tylko raz – próbka zostaje zapisana.`)) return;
      setPlaying(voice);
      try {
        url = (await api('POST', '/api/video/voice', { id: cur.id, version: cur.version })).url;
        setVoices((vs) => vs.map((x) => (x === cur ? { ...x, sample: url } : x)));
      } catch (e) { setError(e.message); setPlaying(null); return; }
    }
    setPlaying(voice);
    const a = new Audio(url);
    a.onended = a.onerror = () => setPlaying(null);
    a.play().catch(() => setPlaying(null));
  }

  useEffect(() => {
    if (!active) return;
    const t = setInterval(async () => {
      tick((x) => x + 1);
      try { apply((await api('GET', `/api/video?${q}`)).video); } catch { /* chwilowo niedostępny */ }
    }, 3000);
    return () => clearInterval(t);
  }, [active, q]);

  async function act(action, extra = {}, confirmMsg) {
    if (confirmMsg && !confirm(confirmMsg)) return;
    setError(null); setBusy(true);
    try { apply((await api('POST', '/api/video', { projectId, topicId, action, ...extra })).video); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  if (!open) {
    return (
      <div className="video-panel closed">
        <button className="btn ghost" onClick={() => setOpen(true)} title="Zrób krótki film edukacyjny z tego tematu">🎬 Generuj film</button>
      </div>
    );
  }

  const scriptDirty = script.trim() !== (v.script || '').trim();
  const sceneCount = (script.match(/^## /gm) || []).length;

  return (
    <div className="video-panel">
      <div className="video-head">
        <b>🎬 Film z tematu</b>
        <span className="muted small">
          {{ new: 'krok 1 z 3: scenariusz', scripting: 'krok 1 z 3: scenariusz', script: 'krok 1 z 3: scenariusz', building: 'tworzę film lokalnie', outlining: 'krok 2 z 3: plan scen', outline: 'krok 2 z 3: plan scen', producing: 'krok 3 z 3: film', preview: 'film gotowy', rendering: 'eksport MP4', done: 'MP4 zapisany', error: 'błąd' }[v.status]}
          {v.cost != null && v.engine !== 'local' && <> · wydano {kr(v.cost)}</>}
          {credits != null && xpilot && <> · saldo X Pilot {kr(credits)}</>}
        </span>
        <span className="tb-spacer" />
        {!active && v.status !== 'new' && v.status !== 'script' && (
          <button className="btn ghost small" onClick={() => act('reset', {}, 'Zacząć nowy film od scenariusza? Zapisany MP4 zostaje na dysku, dopóki nowy film go nie zastąpi.')}>↺ Nowy film</button>
        )}
        {v.status === 'new' && <button className="btn ghost small" onClick={() => setOpen(false)}>Zwiń</button>}
      </div>

      {!hasKey && xpilot && (
        <p className="warn small">Brak klucza X Pilot. Dopisz linię <code>XPILOT_API_KEY=…</code> do pliku <code>learning-dashboard\.env.local</code> (jest poza gitem) albo ustaw zmienną środowiskową XPILOT_API_KEY, potem „Przebuduj” w zasobniku. Klucz utworzysz w app.x-pilot.ai → Developers → Console.</p>
      )}
      {error && <p className="warn small">{error}</p>}
      {v.status !== 'error' && v.error && <p className="warn small">{v.error}</p>}
      {v.pollError && xpilot && <p className="muted small">Chwilowy problem z X Pilot: {v.pollError}</p>}

      {(v.status === 'new' || v.status === 'script') && (
        <div className="toolbar-row video-opts">
          <div className="tb-group">
            <span className="tb-label">Silnik</span>
            <div className="segmented">
              <button type="button" className={!xpilot ? 'on' : ''} onClick={() => setEngine('local')} title="Slajdy z kodem + darmowy lektor Edge TTS, film składany na Twoim komputerze">Lokalnie · za darmo</button>
              <button type="button" className={xpilot ? 'on' : ''} onClick={() => setEngine('xpilot')} title="Animowany film z X Pilot (płatny, ok. 170–200 kredytów za 2–3 min)">X Pilot · płatny</button>
            </div>
          </div>
          {xpilot && <div className="tb-group">
            <span className="tb-label">Styl</span>
            <div className="segmented">
              {styles.map((s) => <button key={s.id} type="button" className={style === s.id ? 'on' : ''} onClick={() => setStyle(s.id)}>{s.label}</button>)}
            </div>
          </div>}
          <div className="tb-group">
            <span className="tb-label">Długość</span>
            <div className="segmented">
              {durations.map((d) => <button key={d.id} type="button" className={duration === d.id ? 'on' : ''} onClick={() => setDuration(d.id)}>{d.label}</button>)}
            </div>
          </div>
          {!xpilot && <div className="tb-group">
            <span className="tb-label">Lektor</span>
            <select value={localVoice} onChange={(e) => setLocalVoice(e.target.value)}>
              {localVoices.map((x) => <option key={x.id} value={x.id}>{x.title} · {x.tags.includes('female') ? 'kobieta' : 'mężczyzna'}</option>)}
            </select>
            <button type="button" className="btn ghost small icon-btn" onClick={playLocal} disabled={!!playing} title="Odsłuchaj próbkę głosu (za darmo)">{playing ? '…' : '▶'}</button>
          </div>}
          {xpilot && <div className="tb-group">
            <span className="tb-label">Lektor</span>
            <select value={voice} onChange={(e) => setVoice(e.target.value)} disabled={!voices?.length}>
              {!voices?.length && <option value={voice}>{voices ? 'brak listy głosów' : 'wczytuję…'}</option>}
              {voices?.some((x) => x.native) && (
                <optgroup label="Natywne polskie (zalecane)">
                  {voices.filter((x) => x.native).map((x) => <option key={x.id} value={`${x.version}:${x.id}`}>{x.title} · {x.tags.includes('female') ? 'kobieta' : 'mężczyzna'}</option>)}
                </optgroup>
              )}
              {voices?.some((x) => !x.native) && (
                <optgroup label="Głosy społeczności X Pilot">
                  {voices.filter((x) => !x.native).map((x) => <option key={x.id} value={`${x.version}:${x.id}`}>{x.title} · {x.tags.slice(0, 2).join(', ')}</option>)}
                </optgroup>
              )}
            </select>
            <button type="button" className="btn ghost small icon-btn" onClick={playSample} disabled={!voices?.length || !!playing} title="Odsłuchaj próbkę głosu">{playing ? '…' : '▶'}</button>
          </div>}
        </div>
      )}

      {v.status === 'new' && (
        <>
          <p className="muted small">Claude przerobi {hasContent ? 'treść tematu' : 'temat'} na scenariusz dydaktyczny (haczyk → intuicja → przykład → pułapka → podsumowanie), z narracją lektora dla każdej sceny. Scenariusz możesz poprawić, zanim powstanie film. Ten krok nie zużywa kredytów X Pilot.</p>
          <button className="btn" disabled={busy} onClick={() => act('script', { style, duration })}>✍ Napisz scenariusz</button>
        </>
      )}

      {v.status === 'scripting' && (
        <div className="gen-status gen-running">
          <div className="gen-status-head"><span className="spinner" /><b>Claude pisze scenariusz…</b><span className="muted small">{elapsed(v.startedAt)}</span>
            <button className="btn danger-btn small" onClick={() => act('stop')}>■ Przerwij</button></div>
        </div>
      )}

      {v.status === 'script' && (
        <>
          {v.narrationIssues?.length > 0 && !scriptDirty && (
            <p className="warn small">Lektor przeczytałby dosłownie kod w narracji: {v.narrationIssues.map((x) => `„${x}”`).join(', ')}. Przepisz te miejsca słowami (kod zostaw w „Na ekranie”) albo napisz scenariusz od nowa.</p>
          )}
          <textarea className="video-script" value={script} onChange={(e) => setScript(e.target.value)} rows={16} spellCheck={false} />
          <div className="toolbar-row">
            <span className="muted small">{sceneCount} scen · {script.length} znaków{scriptDirty && ' · zmiany niezapisane'}</span>
            <span className="tb-spacer" />
            <button className="btn ghost small" disabled={busy} onClick={() => act('script', { style, duration }, 'Napisać scenariusz od nowa? Obecny zostanie zastąpiony.')}>✍ Napisz od nowa</button>
            {scriptDirty && <button className="btn ghost small" disabled={busy} onClick={() => act('saveScript', { script, style, duration, voice: voiceObj(), engine, localVoice })}>Zapisz</button>}
            {!xpilot && <button className="btn" disabled={busy} onClick={() => act('local', { script, style, duration, engine, localVoice })}>🎬 Zrób film</button>}
            {xpilot && <button className="btn" disabled={busy || !hasKey} onClick={() => act('outline', { script, style, duration, voice: voiceObj(), engine },
              'Wysłać scenariusz do X Pilot? X Pilot ułoży plan scen i zatrzyma się na zatwierdzenie. Ten krok kosztuje zwykle kilkanaście kredytów.')}>
              Dalej: plan scen w X Pilot →
            </button>}
          </div>
        </>
      )}

      {v.status === 'building' && (
        <div className="gen-status gen-running">
          <div className="gen-status-head"><span className="spinner" />
            <b>{v.build?.step || 'Tworzę film…'}</b>
            <span className="muted small">{elapsed(v.startedAt)}</span>
            <button className="btn danger-btn small" onClick={() => act('stop')}>■ Przerwij</button></div>
          <div className="bar video-progress"><i style={{ width: `${Math.round(((v.build?.done || 0) / (v.build?.total || 1)) * 100)}%` }} /></div>
        </div>
      )}

      {(v.status === 'outlining' || v.status === 'producing') && (
        <div className="gen-status gen-running">
          <div className="gen-status-head"><span className="spinner" />
            <b>{v.status === 'outlining' ? 'X Pilot układa plan scen…' : 'X Pilot tworzy film…'}</b>
            <span className="muted small">{elapsed(v.startedAt)}{v.status === 'producing' && ' · zwykle kilka minut'}</span>
            <button className="btn danger-btn small" onClick={() => act('stop', {}, 'Przerwać w X Pilot? Zużyte już kredyty nie wrócą.')}>■ Przerwij</button></div>
          {v.lastAnswer && <p className="muted small">{v.lastAnswer}</p>}
        </div>
      )}

      {v.status === 'outline' && v.outline && (
        <>
          <div className="video-outline-head">
            <b>{v.outline.title}</b>
            <span className="muted small">{v.outline.total_scenes} scen · ok. {mmss(v.outline.estimated_duration_seconds)} min</span>
          </div>
          <ol className="video-outline" start={0}>
            {(v.outline.scenes || []).map((s) => (
              <li key={s.index}><span className="muted small">{s.type === 'cover' ? 'okładka' : `${s.estimated_duration_seconds || '?'} s`}</span> {s.intent}</li>
            ))}
          </ol>
          <div className="toolbar-row">
            <input className="tb-note" style={{ flex: 1 }} value={revise} onChange={(e) => setRevise(e.target.value)} placeholder="Co zmienić w planie? (np. mniej scen, więcej przykładów)" />
            <button className="btn ghost small" disabled={busy || !revise.trim()} onClick={() => act('revise', { prompt: revise }).then(() => setRevise(''))}>Popraw plan</button>
            <button className="btn" disabled={busy} onClick={() => act('confirm', {},
              `Zatwierdzić plan i utworzyć film? To główny koszt: X Pilot pobiera kredyty za wygenerowanie scen (film ok. 2,5 min kosztował ok. 170 kredytów, ok. 6 min – ok. 400).${credits != null ? ` Saldo: ${Math.round(credits)} kr.` : ''}`)}>
              ✔ Zatwierdź i utwórz film
            </button>
          </div>
        </>
      )}

      {(v.status === 'preview' || v.status === 'rendering' || v.status === 'done') && (v.previewUrl || v.hasFile) && (
        <>
          {v.status === 'done' && v.hasFile ? (
            <video className="video-player" controls preload="metadata" src={`/api/video/file?${q}`} />
          ) : (
            <iframe className="video-player" src={v.previewUrl} allow="autoplay; fullscreen" allowFullScreen title="Podgląd filmu" />
          )}
          <div className="toolbar-row">
            {v.previewUrl
              ? <a href={v.previewUrl} target="_blank" rel="noreferrer" className="small">Otwórz podgląd w X Pilot ↗</a>
              : <span className="muted small">film lokalny{v.build?.seconds ? ` · ${mmss(v.build.seconds)} min` : ''} · lektor {localVoices.find((x) => x.id === v.localVoice)?.title || ''}</span>}
            <span className="tb-spacer" />
            {v.status === 'preview' && (
              <button className="btn" disabled={busy} onClick={() => act('render', {}, 'Wyeksportować film do MP4 i zapisać w folderze projektu (filmy\\)? Eksport nie zużywa dodatkowych kredytów.')}>⬇ Zapisz jako MP4</button>
            )}
            {v.status === 'rendering' && (
              <span className="small"><span className="spinner" /> Eksport MP4… {v.renderProgress ?? 0}%</span>
            )}
            {v.status === 'done' && v.hasFile && (
              <>
                <span className="muted small" title={v.file}>zapisano w {v.file.split(/[\\/]/).slice(-2).join('\\')}</span>
                <a className="btn ghost small" href={`/api/video/file?${q}&download=1`}>⬇ Pobierz MP4</a>
                {!v.previewUrl && <a className="btn ghost small" href={`/api/video/file?${q}&srt=1`} title="Napisy są też wypalone w filmie">⬇ Napisy SRT</a>}
              </>
            )}
          </div>
        </>
      )}

      {v.status === 'error' && (
        <div className="gen-status gen-error">
          <div className="gen-status-head"><b>Błąd</b>
            <button className="btn ghost small" onClick={() => act('retry')}>Spróbuj ponownie</button></div>
          <pre className="gen-error">{v.error}</pre>
        </div>
      )}
    </div>
  );
}
