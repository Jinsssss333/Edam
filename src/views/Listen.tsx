import { useEffect, useRef, useState } from "react";
import { AudioLines, Headphones, Pause, Play, Square, X } from "lucide-react";
import { Player, type Playback, type Source } from "../audio/engine";
import { story } from "../content/approved-copy.json";
import { atLeft, type Cycle } from "../audio/trajectory";

const reasons = { missing: "Recording not supplied", invalid: "Recording needs valid mono audio", network: "Recording unavailable" };

export function Listen({ menuOpen }: { menuOpen: boolean }) {
  const [status, setStatus] = useState<Playback>("idle");
  const [source, setSource] = useState<Source>();
  const [moving, setMoving] = useState(true);
  const [cycle, setCycle] = useState<Cycle>(8);
  const [show, setShow] = useState(false);
  const [volume, setVolume] = useState(80);
  const [reduce, setReduce] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const player = useRef<Player | null>(null);
  const earCheck = useRef<HTMLDialogElement>(null);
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
    }, (degrees, l, r) => {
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
        <h1 className="eyebrow" tabIndex={-1}>Follow the sound</h1>
        <p className="instruction"><Headphones />{moving ? "With headphones, listen as the sound moves from right to left." : "The sound stays in the centre."}</p>
        <div className="sample">
          <h2>Sample reading <small>{story.title}</small></h2>
          <p>{story.excerpt.slice(0,3).join(" ")}</p>
        </div>
        <div className="controls">
          <button className="play" data-active={active} onClick={() => active ? player.current?.stop() : player.current?.play()}>
            {active ? <Square fill="currentColor" /> : <Play className="triangle" fill="currentColor" />}
            {label}
          </button>
        </div>
        <div className="player-status" role="status">
          {status === "error" ? "Audio unavailable. Check your output and retry." :
            status === "loading" ? "Preparing sound…" :
            source === "local" ? "Local recording · mono" : test ? "Built-in test tone" : source === "story" ? "The First Boat" : ""}
          {status === "paused" && " · Paused"}
        </div>
        <div className="player-footer">
          {active ? (
            <button className="pill" disabled={status === "loading"}
              onClick={() => status === "paused" ? player.current?.play() : player.current?.pause()}>
              {status === "paused" ? <><Play />Resume</> : <><Pause />Pause</>}
            </button>
          ) : (
            <button className="pill" aria-haspopup="dialog" onClick={() => earCheck.current?.showModal()}>
              <Headphones />Check headphones
            </button>
          )}
          <button className="pill" aria-expanded={show} aria-controls="signals" onClick={() => setShow(!show)}>
            <AudioLines />{show ? "Hide details" : "How sound moves"}
          </button>
        </div>
      </div>
      <section className="settings card">
        <h2 className="eyebrow">Audio controls</h2>
        <div className="options" role="group" aria-label="Sound position">
          <button aria-pressed={!moving} onClick={() => configure(false, cycle)}>Centre</button>
          <button aria-pressed={moving} onClick={() => configure(true, cycle)}>Move right to left</button>
        </div>
        <div className="options" role="group" aria-label="Sweep speed">
          <button aria-pressed={cycle === 8} onClick={() => configure(moving, 8)}>Standard · 8 s</button>
          <button aria-pressed={cycle === 12} onClick={() => configure(moving, 12)}>Slow · 12 s</button>
        </div>
        <label className="volume">Volume
          <input type="range" min="0" max="100" value={volume} onChange={e => {
            setVolume(+e.target.value);
            player.current?.setVolume(+e.target.value / 100);
          }} /><span>{volume}%</span>
        </label>
        <label className="check"><input type="checkbox" checked={reduce} onChange={e=>setReduce(e.target.checked)} />Reduce motion</label>
        <input type="file" accept="audio/*" hidden ref={file} onChange={e=>{
          const chosen = e.target.files?.[0];
          if (chosen) void player.current?.useFile(chosen);
          e.target.value = "";
        }} />
        {source === "local" ?
          <button className="pill" onClick={()=>player.current?.retryRecording()}>Play default audio</button> :
          <button className="pill" onClick={()=>file.current?.click()}>Load local audio</button>}
      </section>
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
        {source === "story" && <p className="source-note">The First Boat · Mono recording</p>}
        </div>
      </section>
      <dialog ref={earCheck} aria-label="Check headphones" onClose={() => player.current?.stop()}>
        <div className="dialog-body">
          <div className="dialog-title">
            <h2>Check headphones</h2>
            <button aria-label="Close" onClick={() => earCheck.current?.close()}><X /></button>
          </div>
          <p>Start at a low volume. Choose a side to hear a short tone.</p>
          <div className="options">
            <button aria-pressed={status === "left"} onClick={() => player.current?.play("left")}>Left</button>
            <button aria-pressed={status === "right"} onClick={() => player.current?.play("right")}>Right</button>
          </div>
          {status === "error" && <p role="alert">Audio unavailable. Check your output.</p>}
          <p>If the sides sound reversed, check how your headphones are worn. If you can’t tell the sides apart, try centred sound.</p>
          <div className="options">
            <button onClick={() => {
              configure(!moving, cycle);
              earCheck.current?.close();
            }}>{moving ? "Use centre" : "Use moving sound"}</button>
            <button className="pill" onClick={() => earCheck.current?.close()}>Done</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
