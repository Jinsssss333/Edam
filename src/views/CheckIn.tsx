import { useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { initial, reducer } from "../checkin/reducer";
import { bands, deadline, order } from "../checkin/schedule";
import type { Trial } from "../checkin/types";

export function CheckIn({ menuOpen }: { menuOpen:boolean }) {
  const [state,dispatch] = useReducer(reducer,initial);
  const {phase, token, trials} = state;
  const target = useRef<HTMLButtonElement>(null);
  const onset = useRef<number|null>(null);
  const practice = phase==="practice";
  const active = practice || phase==="visible" || phase==="gap";

  useEffect(()=>{
    if (!active) return;
    const cancel = ()=>dispatch({type:"cancel"});
    const hide = ()=>{ if (document.hidden) cancel(); };
    const escape = (e:KeyboardEvent)=>{ if (e.key==="Escape") cancel(); };
    if (menuOpen) cancel();
    window.addEventListener("resize",cancel);
    window.addEventListener("pagehide",cancel);
    document.addEventListener("visibilitychange",hide);
    document.addEventListener("keydown",escape);
    return ()=>{
      window.removeEventListener("resize",cancel);
      window.removeEventListener("pagehide",cancel);
      document.removeEventListener("visibilitychange",hide);
      document.removeEventListener("keydown",escape);
    };
  },[active,menuOpen]);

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
      target.current.focus({preventScroll:true});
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
      <div className="actions">
        <button onClick={()=>dispatch({type:"practice"})}>Try one practice tap</button>
        <button className="primary" onClick={()=>dispatch({type:"start"})}>Start four taps</button>
      </div>
    </>}
    {active && <>
      <p>{practice?"Practice":(trials.length+1)+" of 4"}</p>
      <div className="arena">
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
        <button className="primary" onClick={()=>dispatch({type:"cancel"})}>Stop</button>
      </div>
    </>}
    {phase==="complete" && <h2>Done</h2>}
    {!active && <a href="#listen">Back to listening</a>}
  </article>;
}
