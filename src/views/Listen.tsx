import { useEffect, useRef, useState } from "react";
import { ChevronDown, Pause, Play, Square } from "lucide-react";
import { Player, type Playback, type Source } from "../audio/engine";
import { story } from "../content/approved-copy.json";
import { atLeft, type Cycle } from "../audio/trajectory";

const reasons = { missing: "Recording not supplied", invalid: "Recording needs valid mono audio", network: "Recording unavailable" };

export function Listen({ menuOpen,onSource }: { menuOpen: boolean;onSource:(source?:Source)=>void }) {
  const [status, setStatus] = useState<Playback>("idle");
  const [source, setSource] = useState<Source>();
  const [moving, setMoving] = useState(true);
  const [cycle, setCycle] = useState<Cycle>(8);
  const [show, setShow] = useState(false);
  const [volume, setVolume] = useState(80);
  const [reduce, setReduce] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const captionsFile = useRef<HTMLInputElement>(null);
  const caption = useRef<HTMLParagraphElement>(null);
  const [captionNotice,setCaptionNotice] = useState("");
  const player = useRef<Player | null>(null);
  useEffect(()=>onSource(source),[onSource,source]);
  const dot = useRef<SVGCircleElement>(null);
  const angle = useRef<HTMLSpanElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const left = useRef<HTMLMeterElement>(null);
  const right = useRef<HTMLMeterElement>(null);
  const leftDb = useRef<HTMLSpanElement>(null);
  const rightDb = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (menuOpen) player.current?.stop();
  }, [menuOpen]);

  useEffect(() => {
    let lastReading = 0;
    const db = (value: number) => value > 0 ? (20 * Math.log10(value)).toFixed(1) + " dB" : "−∞ dB";
    const engine = new Player(true, 8, (next, media) => {
      setStatus(next);
      setSource(media);
    }, (degrees, l, r, phrase) => {
      if (caption.current && caption.current.textContent!==phrase) caption.current.textContent=phrase;
      const radians = degrees * Math.PI / 180;
      marker.current?.classList.toggle("active", atLeft(degrees));
      dot.current?.setAttribute("cx", String(150 + 127 * Math.sin(radians)));
      dot.current?.setAttribute("cy", String(146 - 127 * Math.cos(radians)));
      if (angle.current) angle.current.textContent = Math.abs(degrees) < 1 ? "Centre" :
        Math.round(Math.abs(degrees)) + "° " + (degrees < 0 ? "left" : "right");
      if (left.current) left.current.value = l;
      if (right.current) right.current.value = r;
      const now = performance.now();
      if (now - lastReading >= 100 || (!l && !r)) {
        if (leftDb.current) leftDb.current.textContent = db(l);
        if (rightDb.current) rightDb.current.textContent = db(r);
        lastReading = now;
      }
    });
    player.current = engine;
    const stop = () => engine.stop();
    const onVisibility = () => { if (document.hidden) stop(); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") stop(); };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("keydown", onKey);
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("keydown", onKey);
      engine.dispose();
      player.current = null;
    };
  }, []);

  function configure(nextMoving: boolean, nextCycle: Cycle) {
    player.current?.configure(nextMoving, nextCycle);
    setMoving(nextMoving);
    setCycle(nextCycle);
  }
  const active = status === "playing" || status === "loading" || status === "paused";
  const test = source && source !== "story" && source !== "local";
  const label = active ? "Stop" : status === "ended" ? "Replay" : status === "error" ? "Retry" : "Play";

  return (
    <div className={reduce ? "stage reduce" : "stage"}>
      <span className="edge" ref={marker} aria-hidden="true" />
      <div className="player">
        <h1 className="sr-only" tabIndex={-1}>Follow the sound</h1>
        <div className="controls">
          <button className="play" onClick={() => active ? player.current?.stop() : player.current?.play()}>
            {active ? <Square fill="currentColor" /> : <Play fill="currentColor" />}
            {label}
          </button>
          <button className="pause" disabled={status!=="playing" && status!=="paused"}
            onClick={() => status === "paused" ? player.current?.play() : player.current?.pause()}>
            {status === "paused" ? <><Play fill="currentColor"/>Resume</> : <><Pause fill="currentColor"/>Pause</>}
          </button>
        </div>
        <p className="caption" ref={caption} hidden={status!=="playing"} />
      </div>
      <section className="settings card">
        <h2 className="eyebrow">Audio Controls</h2>
        <div className="setting">Mode
          <div className="options" role="group" aria-label="Sound position">
            <button aria-label="Move right to left" aria-pressed={moving} onClick={() => configure(true, cycle)}>Moving R→L</button>
            <button aria-pressed={!moving} onClick={() => configure(false, cycle)}>Centre</button>
          </div>
        </div>
        <div className="setting">Speed
          <div className="options" role="group" aria-label="Sweep speed">
            <button aria-label="Standard · 8 s" aria-pressed={cycle === 8} onClick={() => configure(moving, 8)}>Standard 8s</button>
            <button aria-label="Slow · 12 s" aria-pressed={cycle === 12} onClick={() => configure(moving, 12)}>Slow 12s</button>
          </div>
        </div>
        <div className="setting">Ear Check
          <div className="options ears" role="group" aria-label="Check headphones">
            <button aria-pressed={status==="left"} onClick={()=>player.current?.play("left")}>Left</button>
            <button aria-pressed={status==="right"} onClick={()=>player.current?.play("right")}>Right</button>
          </div>
        </div>
        <label className="setting">Reduce motion<input className="switch" type="checkbox" checked={reduce} onChange={e=>setReduce(e.target.checked)}/></label>
        <label className="volume">
          <span>Volume <small>{volume}%</small></span>
          <input type="range" min="0" max="100" value={volume} onChange={e => {
            setVolume(+e.target.value);
            player.current?.setVolume(+e.target.value / 100);
          }} />
        </label>
        <div className="load">
        <span className={status==="error" || status==="loading" ? "player-status" : "player-status sr-only"} role="status">
          {status==="error" ? "Audio unavailable. Try a different file or retry playback." : status==="loading" ? "Preparing sound…" :
            source==="local" ? "Local recording · mono" : test ? "Built-in test tone" : source==="story" ? story.title : ""}
        </span>
        <input type="file" accept="audio/*" hidden ref={file} onChange={e=>{
          const chosen = e.target.files?.[0];
          if (chosen) {
            setCaptionNotice("");
            void player.current?.useFile(chosen);
          }
          e.target.value = "";
        }} />
        <button className="pill" onClick={()=>file.current?.click()}>
          {source==="local" ? "Replace local audio" : "Load local audio (mono downmix)"}
        </button>
        {source==="local" && <>
          <input type="file" accept=".txt,.srt,.vtt" ref={captionsFile} hidden onChange={async e=>{
            const chosen=e.target.files?.[0];
            e.target.value="";
            if(!chosen) return;
            try {
              if(await player.current?.attachCaptions(chosen)){
                setCaptionNotice(/\.txt$/i.test(chosen.name)?"Text loaded · estimated timing":"Timed captions loaded");
              }
            } catch {
              setCaptionNotice("Could not load captions. Choose a TXT, SRT or VTT file.");
            }
          }}/>
          <button className="pill" onClick={()=>captionsFile.current?.click()}>Load captions (TXT, SRT, VTT)</button>
          {captionNotice && <small role="status">{captionNotice}</small>}
          <button className="pill" onClick={()=>player.current?.retryRecording()}>Play default audio</button>
        </>}
        </div>
      </section>
      <div className="drawer">
        <button className="drawer-toggle" aria-label="How sound moves" aria-expanded={show} aria-controls="signals" onClick={()=>setShow(!show)}>
          How sound moves <small>Virtual source &amp; measured L/R signal</small><ChevronDown/>
        </button>
      <section className="card" id="signals" hidden={!show} aria-label="How sound moves">
        <div className="plot">
        <div className="readout">Virtual source <span ref={angle}>Centre</span></div>
        <svg className="arc" viewBox="0 0 300 106" aria-hidden="true">
          <path d="M40 82.5 A127 127 0 0 1 260 82.5" stroke="#111111" fill="none" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="150" cy="19" r="11" fill="#ed7438" stroke="#111111" strokeWidth="3.5" ref={dot} />
          <text x="18" y="89">L</text><text x="272" y="89">R</text>
        </svg>
        </div><div className="levels">
        <div className="readout">L/R signal <small>RMS · dBFS</small></div>
        <label>L<meter ref={left} min={0} max={0.12} value={0} aria-label="Left signal" /><span className="level" ref={leftDb}>−∞ dB</span></label>
        <label>R<meter ref={right} min={0} max={0.12} value={0} aria-label="Right signal" /><span className="level" ref={rightDb}>−∞ dB</span></label>
        {test && <>
          <p className="source-note">{reasons[source]}. Built-in test tone (drop public/audio/kochi-boat-mono.mp3 to replace)</p>
          <button className="pill" onClick={() => player.current?.retryRecording()}>Retry recording</button>
        </>}
        {source === "story" && <p className="source-note">The First Boat · Synthesized English voice · Mono</p>}
        </div>
      </section>
      </div>
    </div>
  );
}
