import { useCallback, useLayoutEffect, useReducer, useRef, useState } from "react";
import { useRuns } from "../storage/Runs";
import { initial, reducer } from "../checkin/reducer";
import { bands, deadline, order } from "../checkin/schedule";
import type { Trial } from "../checkin/types";

export function CheckIn({ menuOpen }: { menuOpen:boolean }) {
  const [state,dispatch] = useReducer(reducer,initial);
  const [save,setSave] = useState(false);
  const records=useRuns();
  const recorded=useRef(false);
  const {phase, token, trials} = state;
  const arena = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLButtonElement>(null);
  const onset = useRef<number|null>(null);
  const practice = phase==="practice";
  const active = practice || phase==="visible" || phase==="gap";

  useLayoutEffect(()=>{
    if (phase==="complete" && !recorded.current) {
      recorded.current=true;
      records.complete(trials,save);
    }
  },[phase,records.complete,save,trials]);

  const cancel = useCallback(()=>{
    setSave(false);
    dispatch({type:"cancel"});
  },[]);

  useLayoutEffect(()=>{
    if (!active || !arena.current) return;
    const area = arena.current;
    const initialBox = area.getBoundingClientRect();
    const resize = ()=>{
      const box=area.getBoundingClientRect();
      // Ignore browser chrome changes that leave all target positions intact.
      if (Math.abs(box.left-initialBox.left)>1 || Math.abs(box.top-initialBox.top)>1 ||
          Math.abs(box.width-initialBox.width)>1 || Math.abs(box.height-initialBox.height)>1) cancel();
    };
    const hide = ()=>{ if (document.hidden) cancel(); };
    const escape = (e:KeyboardEvent)=>{ if (e.key==="Escape") cancel(); };
    if (menuOpen || document.hidden) {cancel(); return;}
    const observer = typeof ResizeObserver==="undefined" ? null : new ResizeObserver(resize);
    observer?.observe(area);
    window.addEventListener("resize",resize);
    window.addEventListener("pagehide",cancel);
    document.addEventListener("visibilitychange",hide);
    document.addEventListener("keydown",escape);
    return ()=>{
      observer?.disconnect();
      window.removeEventListener("resize",resize);
      window.removeEventListener("pagehide",cancel);
      document.removeEventListener("visibilitychange",hide);
      document.removeEventListener("keydown",escape);
    };
  },[active,menuOpen,cancel]);

  useLayoutEffect(()=>{
    if (phase==="gap") {
      const timer = setTimeout(()=>dispatch({type:"show",token}),250);
      return ()=>clearTimeout(timer);
    }
    if (phase!=="visible" && phase!=="practice") return;
    let timer:number;
    const frame = requestAnimationFrame(()=>{
      if (!target.current || document.hidden) return;
      target.current.style.visibility="visible";
      // Keep deliberate keyboard focus on Stop or another control.
      if (document.activeElement===document.body) target.current.focus({preventScroll:true});
      onset.current=performance.now();
      if (phase==="practice") return;
      function expire() {
        if (onset.current===null) return;
        const elapsed=performance.now()-onset.current;
        if (elapsed<deadline) timer=window.setTimeout(expire,deadline-elapsed);
        else dispatch({type:"settle",token,input:null,elapsed});
      }
      timer=window.setTimeout(expire,deadline);
    });
    return ()=>{cancelAnimationFrame(frame); clearTimeout(timer); onset.current=null;};
  },[phase,token]);

  function tap(input:Trial["input"]) {
    if (onset.current===null || document.hidden) return;
    const elapsed=performance.now()-onset.current;
    onset.current=null;
    if (practice) dispatch({type:"ready"});
    else dispatch({type:"settle",token,input,elapsed});
  }

  return <article className="page task">
    <h1 tabIndex={-1}>{active?"Tap the circle when it appears.":"Check-in"}</h1>
    {phase==="ready" && <>
      <p>Tap the circle when it appears. Four circles will appear one at a time, in silence.</p>
      {state.cancelled && <p role="status">Run cancelled. Nothing saved.</p>}
      <label className="check"><input type="checkbox" checked={save} onChange={e=>setSave(e.target.checked)}/>Save this run on this device</label>
      <small>{save?"Finishing replaces any previously saved run on this browser.":"Session only. No record will be kept after reload."}</small>
      <div className="actions">
        <button onClick={()=>dispatch({type:"practice"})}>Try one practice tap</button>
        <button className="primary" disabled={records.busy} onClick={()=>dispatch({type:"start"})}>Start four taps</button>
      </div>
    </>}
    {active && <>
      <p>{practice?"Practice":(trials.length+1)+" of 4"}</p>
      <div className="arena" ref={arena}>
        {phase!=="gap" && <button className="target" key={token} ref={target} aria-label="Tap circle"
          style={{left:(practice?50:bands[order[trials.length]].x)+"%",visibility:"hidden"}}
          onPointerDown={e=>{if(e.isPrimary && e.button===0) tap(e.pointerType==="mouse"?"mouse":"touch");}}
          onKeyDown={e=>{
            if(e.key===" " || e.key==="Enter") {e.preventDefault(); if(!e.repeat) tap("keyboard");}
          }}
          onClick={e=>{if(e.detail===0) tap("keyboard");}} />}
      </div>
      <div className="actions end">
        {practice && <button onClick={()=>dispatch({type:"ready"})}>Skip practice</button>}
        <button className="primary" onClick={cancel}>Stop</button>
      </div>
    </>}
    {phase==="complete" && <>
      <h2>Done</h2>
      <p role="status">{records.status}</p>
      {records.notice && <p>{records.notice}</p>}
      {records.current && <a className="primary" href="#review">Review this run</a>}
    </>}
    {!active && <a href="#listen">Back to listening</a>}
  </article>;
}
