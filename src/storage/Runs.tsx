import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { deadline } from "../checkin/schedule";
import type { Trial,Run } from "../checkin/types";
import { runStore } from "./runStore";

function useRecords(){
  const [current,setCurrent]=useState<Run|null>(null);
  const [saved,setSaved]=useState<Run|null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let alive=true;
    runStore({read:true}).then(r=>{if(alive) setSaved(r);},
      ()=>{if(alive) setNotice("Saved data unavailable on this device.");})
      .finally(()=>{if(alive) setLoading(false);});
    return ()=>{alive=false;};
  },[]);
  const complete=useCallback((trials:Trial[],consent:boolean)=>{
    const run:Run={version:1,runId:crypto.randomUUID(),origin:"live-demo",protocol:"quick4",deadlineMs:deadline,trials};
    setCurrent(run);
    setNotice("");
    if(!consent) return;
    setBusy(true);
    runStore({save:run}).then(setSaved,()=>setNotice("Could not save. Your result is available in this session."))
      .finally(()=>setBusy(false));
  },[]);
  async function remove(id:string){
    setBusy(true);
    try {
      await runStore({remove:id});
      setSaved(null);
      setCurrent(c=>c?.runId===id?null:c);
      setNotice("Saved run cleared.");
    } catch { setNotice("Could not clear this run. Reload to check the latest record."); }
    finally {setBusy(false);}
  }
  const status=busy?"Updating storage…":current && current.runId===saved?.runId?"Saved on this device":"Session only";
  return {current,saved,loading,notice,busy,complete,remove,status,discard:()=>{setCurrent(null);setNotice("");}};
}

const Context=createContext<ReturnType<typeof useRecords>|null>(null);
export function Runs({children}:{children:ReactNode}) {
  const records=useRecords();
  return <Context.Provider value={records}>{children}</Context.Provider>;
}
export function useRuns(){
  const context=useContext(Context);
  if(!context) throw new Error("Missing Runs provider");
  return context;
}
