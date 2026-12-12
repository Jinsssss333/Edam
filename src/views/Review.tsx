import {useState} from "react";
import {bands} from "../checkin/schedule";
import {summary} from "../checkin/summary";
import {useRuns} from "../storage/Runs";
import {download} from "../storage/csv";

const time=(ms:number|null)=>ms===null?"—":ms+" ms";

export function Review(){
  const records=useRuns();
  const {current,saved,busy,notice,loading}=records;
  const [previous,setPrevious]=useState(false);
  const [confirmation,setConfirmation]=useState("");
  const run=previous?saved:current??saved;
  const stored=run && run.runId===saved?.runId;
  return <article className="page">
    <h1 tabIndex={-1}>Review</h1>
    {notice && <p role="status">{notice}</p>}
    {!run ? <>
      <p>{loading?"Checking saved data…":notice?"No result to display.":"No check-in saved."}</p>
      <a href="#checkin">Start a check-in</a>
    </> : <>
      <div className="row">
        <div><h2>Quiet · four targets</h2><small className="run-id">{run.runId}</small></div>
        <strong>{previous || !current?"Previously saved run":records.status}</strong>
      </div>
      {current && saved && current.runId!==saved.runId &&
        <button disabled={busy} onClick={()=>{setPrevious(!previous);setConfirmation("");}}>
          {previous?"View this session":"View previously saved run"}
        </button>}
      <div className="bands">
        {Object.entries(bands).map(([key,{label}])=>{
          const t=run.trials.find(t=>t.band===key)!;
          return <div key={key}><strong>{label}</strong><p>{t.outcome==="hit"?"Hit":"Timed out"}</p>{time(t.responseMs)}</div>;
        })}
      </div>
      <h2>Side summary</h2>
      <div className="sides">{["Left","Right"].map(side=>{
        const s=summary(run.trials.filter(t=>t.band.endsWith(side)));
        return <div key={side}><strong>{side} · {s.hits}/{s.total} taps</strong>
          <p>Median of hits · {time(s.median)}</p><small>{s.input}</small></div>;
      })}</div>
      <p className="note">Input · {summary(run.trials).input}. These timings describe this interaction only. They cannot measure recovery.</p>
      <details key={run.runId}><summary>Show trial details</summary>
        {run.trials.map(t=><p key={t.index}>{t.index}. {bands[t.band].label} · {t.outcome} · {t.input??"—"} · {time(t.responseMs)}</p>)}
      </details>
      <div className="actions">
        <button className="primary" onClick={()=>download(run)}>Download CSV</button>
        {stored ? <button disabled={busy} onClick={()=>setConfirmation(run.runId)}>Clear saved run</button> :
          <button disabled={busy} onClick={records.discard}>Discard this session</button>}
      </div>
      <small>A downloaded copy stays outside Edam, even if you clear this run.</small>
      {confirmation===run.runId && <div className="card">
        <p className="run-id">Clear saved run {confirmation} from this device?</p>
        <div className="actions">
          <button onClick={()=>setConfirmation("")}>Cancel</button>
          <button disabled={busy} onClick={async()=>{
            await records.remove(confirmation);
            setPrevious(false);
            setConfirmation("");
          }}>Clear</button>
        </div>
      </div>}
    </>}
    <a href="#listen">Back to listening</a>
  </article>;
}
