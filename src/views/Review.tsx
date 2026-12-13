import {useState} from "react";
import {bands} from "../checkin/schedule";
import {summary} from "../checkin/summary";
import {useRuns} from "../storage/Runs";
import {download} from "../storage/csv";

const time=(ms:number|null)=>ms===null?"—":ms+" ms";

export function Review(){
  const records=useRuns();
  const {current,saved,busy,notice,loading,unavailable}=records;
  const [previousId,setPreviousId]=useState("");
  const previous=previousId===saved?.runId;
  const [confirmation,setConfirmation]=useState("");
  const run=previous?saved:current??saved;
  const stored=run && run.runId===saved?.runId;
  return <article className="page review">
    <h1 tabIndex={-1}>Review</h1>
    {notice && <p role="status">{notice}</p>}
    {unavailable && <p role="status">Saved data unavailable on this device.</p>}
    {!run ? <>
      {!unavailable && <p>{loading?"Checking saved data…":"No check-in saved."}</p>}
      <a href="#checkin">Start a check-in</a>
    </> : <>
      <div className="row review-meta">
        <h2>Quiet · four targets</h2>
        <small>Run <span className="run-id" title={run.runId}>{run.runId}</span></small>
        <strong>{previous || !current?"Previously saved run":records.status}</strong>
      </div>
      {current && saved && current.runId!==saved.runId &&
        <button disabled={busy} onClick={()=>{setPreviousId(previous?"":saved.runId);setConfirmation("");}}>
          {previous?"View this session":"View previously saved run"}
        </button>}
      <ul className="review-bands" aria-label="Target results, from left to right">
        {Object.entries(bands).map(([key,{label}])=>{
          const t=run.trials.find(t=>t.band===key)!;
          return <li key={key}><strong>{label}</strong>
            <span>{t.outcome==="hit"?"Hit":"Timed out"}</span>
            <span>{time(t.responseMs)}</span>
          </li>;
        })}
      </ul>
      <h2>Side summary</h2>
      <div className="sides">{["Left","Right"].map(side=>{
        const s=summary(run.trials.filter(t=>t.band.endsWith(side)));
        return <div key={side}><strong>{side} · {s.hits}/{s.total} taps</strong>
          <p>Median of hits · {time(s.median)}</p><small>{s.input}</small></div>;
      })}</div>
      <div className="actions review-actions">
        <button className="primary" onClick={()=>download(run)}>Download CSV</button>
        {stored ? <button disabled={busy} onClick={()=>setConfirmation(run.runId)}>Clear saved run</button> :
          <button disabled={busy} onClick={records.discard}>Discard this session</button>}
      </div>
      {confirmation===run.runId && <div className="card">
        <p role="status">{busy ? "Clearing saved run…" : `Clear saved run ${confirmation} from this device?`}</p>
        <div className="actions">
          <button disabled={busy} onClick={()=>setConfirmation("")}>Cancel</button>
          <button disabled={busy} onClick={async()=>{
            await records.remove(confirmation);
            setPreviousId("");
            setConfirmation("");
          }}>Clear</button>
        </div>
      </div>}
      <small>A downloaded copy stays outside Edam, even if you clear this run.</small>
      <p className="note">Input · {summary(run.trials).input}. These timings describe this interaction only. They cannot measure recovery.</p>
      <details key={run.runId}><summary>Show trial details</summary>
        <p>Full run ID · {run.runId}</p>
        {run.trials.map(t=><p key={t.index}>{t.index}. {bands[t.band].label} · {t.outcome} · {t.input??"—"} · {time(t.responseMs)}</p>)}
      </details>
    </>}
    <a href="#listen">Back to listening</a>
  </article>;
}
