import { deadline, order } from "../checkin/schedule";
import type { Run } from "../checkin/types";

export function validRun(value:unknown): value is Run {
  const r=value as Run;
  return r?.version===1 && r.origin==="live-demo" && r.protocol==="quick4"
    && typeof r.runId==="string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(r.runId)
    && r.deadlineMs===deadline && Array.isArray(r.trials) && r.trials.length===4
    && order.every((band,i)=>{
      const t=r.trials[i];
      return t?.index===i+1 && t.condition==="quiet" && t.band===band &&
        (t.outcome==="timeout" ? t.input===null && t.responseMs===null :
        t.outcome==="hit" && ["touch","keyboard","mouse"].includes(t.input??"")
        && typeof t.responseMs==="number" && t.responseMs>=0 && t.responseMs<deadline);
    });
}

type Operation = {read:true} | {save:Run} | {remove:string};
function transact(op:Operation) {
  return new Promise<Run|null>((resolve,reject)=>{
    const request=indexedDB.open("edam-db",1);
    let blocked=false;
    request.onblocked=()=>{blocked=true; reject(new Error("Database blocked"));};
    request.onerror=()=>reject(request.error);
    request.onupgradeneeded=()=>request.result.createObjectStore("runs");
    request.onsuccess=()=>{
      const db=request.result;
      if (blocked) {db.close(); return;}
      try {
        const tx=db.transaction("runs","read" in op?"readonly":"readwrite");
        const store=tx.objectStore("runs");
        let result:Run|null=null;
        tx.oncomplete=()=>resolve(result);
        tx.onabort=()=>reject(tx.error??new Error("Invalid or changed record"));
        if ("save" in op) {
          if (!validRun(op.save)) {tx.abort(); return;}
          store.put(op.save,"latest");
          result=op.save;
        } else {
          const get=store.get("latest");
          get.onsuccess=()=>{
            const value:unknown=get.result;
            if ("remove" in op) {
              if (!validRun(value) || value.runId!==op.remove) {tx.abort(); return;}
              store.delete("latest");
            } else if (validRun(value)) result=value;
            else if (value!==undefined) tx.abort();
          };
        }
      } catch(error) { reject(error); }
      finally {db.close();}
    };
  });
}

let queue=Promise.resolve();
export function runStore(op:Operation) {
  const next=queue.then(()=>transact(op));
  queue=next.then(()=>{},()=>{});
  return next;
}
