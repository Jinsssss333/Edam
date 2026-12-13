import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { deadline } from "../checkin/schedule";
import type { Trial,Run } from "../checkin/types";
import { runStore } from "./runStore";

type Records = {current:Run|null; saved:Run|null; notice:string};

function useRecords(){
  const [{current,saved,notice},setRecords]=useState<Records>({current:null,saved:null,notice:""});
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [unavailable,setUnavailable]=useState(false);
  const channel=useRef<BroadcastChannel|null>(null);

  useEffect(()=>{
    let alive=true;
    // The shared slot can change in another tab. Broadcast no trial data or IDs.
    function refresh(){
      runStore({read:true}).then(run=>{
        if(!alive) return;
        setUnavailable(false);
        setRecords(prev=>{
          const changed = prev.saved && prev.saved.runId!==run?.runId;
          if(!changed) return {...prev,saved:run};
          const stale=prev.current?.runId===prev.saved?.runId;
          return {
            current:stale?null:prev.current, saved:run,
            notice:run?"The saved run was replaced in another tab.":"The saved run was cleared in another tab."
          };
        });
      },()=>{
        if(!alive) return;
        setUnavailable(true);
        setRecords(prev=>({...prev,saved:null}));
      }).finally(()=>{if(alive) setLoading(false);});
    }
    const onVisible=()=>{if (!document.hidden) refresh();};
    try {
      channel.current=new BroadcastChannel("edam-runs-v1");
      channel.current.onmessage=refresh;
    } catch { /* Some browser contexts only allow revalidation on return. */ }
    window.addEventListener("focus",refresh);
    window.addEventListener("pageshow",refresh);
    document.addEventListener("visibilitychange",onVisible);
    refresh();
    return ()=>{
      alive=false;
      channel.current?.close();
      channel.current=null;
      window.removeEventListener("focus",refresh);
      window.removeEventListener("pageshow",refresh);
      document.removeEventListener("visibilitychange",onVisible);
    };
  },[]);
  const complete=useCallback((trials:Trial[],consent:boolean)=>{
    const run:Run={version:1,runId:crypto.randomUUID(),origin:"live-demo",protocol:"quick4",deadlineMs:deadline,trials};
    setRecords(prev=>({...prev,current:run,notice:""}));
    if(!consent) return;
    setBusy(true);
    runStore({save:run}).then(()=>{
      setUnavailable(false);
      setRecords(prev=>({...prev,saved:run,notice:""}));
      channel.current?.postMessage("changed");
    },()=>{
      setRecords(prev=>({...prev,notice:"Could not save. Your result is available in this session."}));
    }).finally(()=>setBusy(false));
  },[]);
  async function remove(id:string){
    setBusy(true);
    try {
      await runStore({remove:id});
      setUnavailable(false);
      setRecords(prev=>({saved:null,current:prev.current?.runId===id?null:prev.current,notice:"Saved run cleared."}));
      channel.current?.postMessage("changed");
    } catch {
      setRecords(prev=>({...prev,notice:"Could not clear this run. Reload to check the latest record."}));
    }
    finally {setBusy(false);}
  }
  const status=busy?"Updating storage…":!current?"":current.runId===saved?.runId?"Saved on this device":"Session only";
  const discard=()=>setRecords(prev=>({...prev,current:null,notice:""}));
  return {current,saved,loading,notice,unavailable,busy,complete,remove,status,discard};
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
