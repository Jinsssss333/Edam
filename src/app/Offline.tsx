import {useEffect,useState} from "react";
import type {Source} from "../audio/engine";

export function Offline({source}:{source?:Source}){
  const [cache,setCache]=useState<"preparing"|"none"|"app"|"story">("preparing");
  useEffect(()=>{
    if(process.env.NODE_ENV!=="production" || !("serviceWorker" in navigator)){
      setCache("none");
      return;
    }
    let alive=true;
    const sw=navigator.serviceWorker;
    let channel:MessageChannel|undefined;
    const fail=()=>{if(alive) setCache("none");};
    const timer=setTimeout(fail,12000);
    const check=()=>{
      const worker=sw.controller;
      if(!alive || !worker) return;
      channel?.port1.close();
      channel=new MessageChannel();
      channel.port1.onmessage=event=>{
        if(!alive || worker!==sw.controller) return;
        clearTimeout(timer);
        setCache(!event.data.ready?"none":event.data.story?"story":"app");
      };
      worker.postMessage("check-release",[channel.port2]);
    };
    sw.addEventListener("controllerchange",check);
    sw.register("/sw.js",{updateViaCache:"none"}).then(()=>sw.ready).then(check,fail);
    return ()=>{
      alive=false;
      channel?.port1.close();
      sw.removeEventListener("controllerchange",check);
      clearTimeout(timer);
    };
  },[source]);
  const text=cache==="none"?"Online only":cache==="preparing"?"Preparing offline":
    source==="story" && cache==="story"?"Offline ready · story":
    source && source!=="local" && source!=="story"?"Offline ready · test tone":"App cached";
  return <small className="offline" data-ready={cache==="app" || cache==="story"} role="status">{text}</small>;
}
