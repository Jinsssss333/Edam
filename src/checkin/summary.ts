import type {Trial} from "./types";

export function summary(trials: Trial[]) {
  const hits=trials.filter(t=>t.outcome==="hit" && t.responseMs!==null);
  const times=hits.map(t=>t.responseMs!).sort((a,b)=>a-b);
  const n=times.length;
  const inputs=[...new Set(hits.map(t=>t.input))];
  return {
    total:trials.length,hits:n,timeouts:trials.length-n,
    timeoutFraction:trials.length?(trials.length-n)/trials.length:null,
    median:n?(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2:null,
    input:inputs.length>1?"Mixed inputs":inputs[0]??"—"
  };
}
