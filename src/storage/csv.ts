import type {Run} from "../checkin/types";
import {validRun} from "./runStore";

export function csv(run:Run) {
  if(!validRun(run)) throw new Error("Invalid run");
  const rows=run.trials.map(t=>[run.runId,run.protocol,t.condition,t.index,t.band,t.outcome,t.input,t.responseMs]);
  return ["runId,protocol,condition,index,band,outcome,input,responseMs",
    ...rows.map(row=>row.map(cell=>'"'+(cell??"")+'"').join(","))].join("\r\n");
}

export function download(run:Run) {
  const url=URL.createObjectURL(new Blob([csv(run)],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download="edam-"+run.runId+".csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
