import {readdir,readFile,writeFile} from "node:fs/promises";
import {join,relative,resolve} from "node:path";
import {createHash} from "node:crypto";

const root=resolve("out");
const hash=createHash("sha256");
const urls=[];
const audio="/audio/kochi-boat-mono.mp3";
function urlFor(path){
  const parts=path.replaceAll("\\","/").split("/");
  if(parts.some(p=>!p || p===".." || p===".")) throw Error("Invalid export path");
  return "/"+parts.map(encodeURIComponent).join("/");
}
async function scan(dir){
  for(const entry of await readdir(dir,{withFileTypes:true})){
    const file=join(dir,entry.name);
    if(entry.isDirectory()) await scan(file);
    else if(entry.isFile()){
      const url=urlFor(relative(root,file));
      if(url!=="/sw.js" && /\.(html|js|css|woff2?|svg|png|mp3|webmanifest)$/.test(url)) urls.push([url,file]);
    }
  }
}
await scan(root);
hash.update(await readFile(new URL(import.meta.url)));
let audioHash=null;
for(const [url,file] of urls.sort(([a],[b])=>a<b?-1:a>b?1:0)){
  const digest=createHash("sha256").update(await readFile(file)).digest();
  hash.update(url).update(digest);
  if(url===audio) audioHash=digest.toString("hex");
}
const version="edam-release-"+hash.digest("hex").slice(0,18);
// Static hosts can redirect index.html to /. Cache the final URL so a
// navigation with redirect mode "manual" can use the response offline.
const required=urls.map(([url])=>url==="/index.html"?"/":url)
  .filter(url=>url!==audio && url!=="/404.html" && url!=="/_not-found.html");
const source=`
const version=${JSON.stringify(version)};
const required=${JSON.stringify(required)};
const audio=${JSON.stringify(audio)};
const audioHash=${JSON.stringify(audioHash)};
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(required.map(url=>new Request(url,{cache:"reload"})));
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith("edam-release-") && key!==version) await caches.delete(key);
  await self.clients.claim();
})()));

// The story is optional. Warm it after activation, sharing an in-flight
// download with Play. Reject incomplete files and HTML redirects even on 200.
async function matchesStory(res){
  if(!audioHash || !res || res.status!==200 || res.headers.has("content-range")
      || res.headers.get("content-type")?.toLowerCase().includes("html")) return false;
  const bytes=await res.clone().arrayBuffer();
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,"0")).join("")===audioHash;
}
async function cachedStory(cache){
  const hit=await cache.match(audio);
  if(hit && await matchesStory(hit)) return hit;
  if(hit) await cache.delete(audio);
}
let pendingStory;
async function loadStory(cache){
  const hit=await cachedStory(cache);
  if(hit) return hit;
  if(!audioHash) return new Response("",{status:404});
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),3200);
  try {
    const res=await fetch(audio,{cache:"no-store",signal:controller.signal});
    if(!res.ok) return res;
    // An empty 200 follows the player's invalid-media fallback path.
    if(!await matchesStory(res)) return new Response("");
    try {await cache.put(audio,res.clone());} catch { /* Playback still works without quota. */ }
    return res;
  } finally {
    clearTimeout(timer);
  }
}
function storyResponse(cache){
  if(!pendingStory){
    pendingStory=loadStory(cache).catch(()=>new Response("",{status:503}))
      .finally(()=>{pendingStory=undefined;});
  }
  return pendingStory.then(res=>res.clone());
}
self.addEventListener("fetch",e=>{
  const req=e.request;
  const url=new URL(req.url);
  if(req.method!=="GET" || url.origin!==location.origin) return;
  const path=url.pathname==="/index.html"?"/":url.pathname;
  if(path!==audio && !required.includes(path)) return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    if(path===audio) return storyResponse(cache);
    const hit=await cache.match(path);
    if(hit) return hit;
    try {return await fetch(req);}
    catch {return new Response("",{status:503});}
  })());
});
self.addEventListener("message",e=>{
  if(e.data!=="check-release" || !e.ports[0]) return;
  e.waitUntil((async()=>{
    const cache=await caches.open(version);
    const urls=new Set((await cache.keys()).map(req=>new URL(req.url).pathname));
    const ready=required.every(url=>urls.has(url));
    const story=!!await cachedStory(cache);
    e.ports[0].postMessage({ready,story});
    // First Play can finish before this worker controls the page. Report
    // shell readiness immediately, then confirm the cached story separately.
    if(ready && !story && audioHash){
      await storyResponse(cache);
      if(await cachedStory(cache)) e.ports[0].postMessage({ready,story:true});
    }
  })());
});
`;
await writeFile(join(root,"sw.js"),source);
console.log(version,required.length,"required assets",audioHash?"plus optional narration":"with test tone");
