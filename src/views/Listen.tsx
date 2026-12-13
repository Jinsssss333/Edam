import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, Headphones, Pause, Play, Square, FileAudio, Volume2, VolumeX } from "lucide-react";
import { Player, type Playback, type Source } from "../audio/engine";
import { story } from "../content/approved-copy.json";
import { atLeft, type Cycle } from "../audio/trajectory";

const reasons = { missing: "Recording not supplied", invalid: "Recording needs valid mono audio", network: "Recording unavailable" };

export type Reading = {name:string; lines:string[]};

type Props = {
  menuOpen:boolean;
  visible:boolean;
  onSource:(source?:Source)=>void;
  onReading:(reading?:Reading)=>void;
};

export function Listen({ menuOpen, visible, onSource, onReading }:Props) {
  const [status, setStatus] = useState<Playback>("idle");
  const [source, setSource] = useState<Source>();
  const [moving, setMoving] = useState(true);
  const [cycle, setCycle] = useState<Cycle>(8);
  const [show, setShow] = useState(false);
  const [volume, setVolume] = useState(80);
  const [reduce, setReduce] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  useEffect(() => {
    setUnsupported(typeof AudioContext === "undefined" || typeof PannerNode === "undefined");
    const system = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(system.matches);
    sync();
    system.addEventListener("change",sync);
    return () => system.removeEventListener("change",sync);
  }, []);
  const [captions,setCaptions] = useState(true);
  const [filename,setFilename] = useState("");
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

  useLayoutEffect(() => {
    if (!visible || menuOpen) player.current?.stop();
  }, [visible,menuOpen]);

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
  async function loadCaptions(chosen:File, name:string) {
    const engine = player.current;
    if(!engine) return;
    try {
      if (await engine.attachCaptions(chosen)) {
        onReading({name,lines:engine.getLocalTranscript()});
        setCaptionNotice(/\.txt$/i.test(chosen.name)?"Text loaded · estimated timing":"Timed captions loaded");
      }
    } catch {
      onReading({name,lines:[]});
      setCaptionNotice("Could not load captions. Choose a TXT, SRT or VTT file.");
    }
  }

  async function importFiles(files:File[]) {
    if (!files.length) return;
    const isText = (f:File) => /\.(txt|srt|vtt)$/i.test(f.name);
    const recordings = files.filter(f=>!isText(f));
    const scripts = files.filter(isText);
    if (recordings.length!==1 || scripts.length>1) {
      setCaptionNotice("Choose one audio file, optionally with one TXT, SRT or VTT file.");
      return;
    }
    const recording=recordings[0];
    setCaptionNotice("");
    setFilename("");
    onReading();
    if (await player.current?.useFile(recording)) {
      setFilename(recording.name);
      onReading({name:recording.name,lines:[]});
      if(scripts[0]) await loadCaptions(scripts[0],recording.name);
    }
  }

  function restoreDefault() {
    setFilename("");
    setCaptionNotice("");
    onReading();
    void player.current?.retryRecording();
  }

  const active = ["playing","loading","paused","left","right"].includes(status);
  const test = source && source !== "story" && source !== "local";
  const label = active ? "Stop" : status === "ended" ? "Replay" : status === "error" ? "Retry" : status==="file-error" ? "Play default audio" : "Play";

  if (unsupported) return visible && (
    <article className="page">
      <h1 tabIndex={-1}>Listen</h1>
      <p role="status">Spatial audio is unavailable in this browser. Open Edam in a browser with Web Audio, such as Chrome, to listen.</p>
      <a className="primary" href="#print">Use the paper strip</a>
    </article>
  );

  return (
    <div hidden={!visible} className={reduce ? "stage reduce" : "stage"} data-active={active}>
      <span className="edge" ref={marker} aria-hidden="true" />
      {visible && <h1 className="sr-only" tabIndex={-1}>Follow the sound</h1>}
      <div className="transport card">
        <div className="hint"><Headphones aria-hidden="true" />
          <div>Use headphones<small>Start at a low volume.</small></div>
        </div>
        <div className="player">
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
        <p className="caption" ref={caption} hidden={!captions || status!=="playing"} />
        </div>
        <span className={test || ["error","file-error","loading"].includes(status) ? "player-status" : "player-status sr-only"} role="status">
          {status==="file-error" ? "Could not open that file. Choose another recording or play the default audio." :
            status==="error" ? <>Audio unavailable. Check your output and retry. <a href="#print">Use the paper strip</a></> :
            status==="loading" ? "Preparing sound…" : source==="local" ? "Local recording · mono" :
            test ? "Built-in test tone" : source==="story" ? story.title : ""}
        </span>
      </div>
      <details className="listen-guide drawer">
        <summary>How to use Edam<ChevronDown aria-hidden="true" /></summary>
        <div className="listen-guide-body">
          <ol>
            <li>Put on stereo headphones. Start at a low volume.</li>
            <li>Press <strong>Play</strong> and follow the sound.</li>
            <li>Press <strong>Stop</strong> when you’re done.</li>
          </ol>
          <a href="#print">Using paper? Open Paper strip</a>
        </div>
      </details>
      <section className="settings card">
        <h2 className="sr-only">Audio controls</h2>
        <div className="setting">Mode
          <div className="options" role="group" aria-label="Sound position">
            <button aria-label="Move right to left" aria-pressed={moving} onClick={() => configure(true, cycle)}>Right to left</button>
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
        <label className="volume">
          <span>{volume?<Volume2 aria-hidden="true"/>:<VolumeX aria-hidden="true"/>} Volume</span>
          <input type="range" min="0" max="100" value={volume} onChange={e => {
            setVolume(+e.target.value);
            player.current?.setVolume(+e.target.value / 100);
          }} /><small>{volume}%</small>
        </label>
        <div className="preferences">
          <label className="setting">Captions<input className="switch" type="checkbox" checked={captions} onChange={e=>setCaptions(e.target.checked)}/></label>
          <label className="setting">Reduce motion<input className="switch" type="checkbox" checked={reduce} onChange={e=>setReduce(e.target.checked)}/></label>
        </div>
        <div className="load">
          <input type="file" accept="audio/*,.txt,.srt,.vtt" multiple hidden ref={file} onChange={e=>{
            const files=Array.from(e.target.files??[]);
            e.target.value="";
            void importFiles(files);
          }} />
          <button className="pill" aria-describedby="local-tip" onClick={()=>file.current?.click()}>
            <FileAudio aria-hidden="true"/>{source==="local" ? "Replace local audio" : "Load local audio"}
          </button>
          {source==="local" && <>
            <input type="file" accept=".txt,.srt,.vtt" ref={captionsFile} hidden onChange={e=>{
              const chosen=e.target.files?.[0];
              e.target.value="";
              if(chosen) void loadCaptions(chosen,filename);
            }} />
            <button className="pill" onClick={()=>captionsFile.current?.click()}>Load captions (TXT, SRT, VTT)</button>
            <button className="pill" onClick={restoreDefault}>Play default audio</button>
          </>}
        </div>
        <small className="local-tip" id="local-tip">Choose one recording and, optionally, a TXT, SRT or VTT file. Files stay in this tab.</small>
        {source==="local" && <p className="file-name">Selected file · <bdi>{filename}</bdi></p>}
        {captionNotice && <small className="import-status" role="status">{captionNotice}</small>}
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
        {source === "local" && <p className="source-note">This tab only · Mono downmix</p>}
        {source === "story" && <p className="source-note">{story.title} · Synthesized English voice · Mono</p>}
        </div>
      </section>
      </div>
    </div>
  );
}
