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
for(const [url,file] of urls.sort(([a],[b])=>a<b?-1:a>b?1:0)){
  hash.update(url).update(createHash("sha256").update(await readFile(file)).digest());
}
const version="edam-release-"+hash.digest("hex").slice(0,18);
// Static hosts can redirect index.html to /. Cache the final URL so a
// navigation with redirect mode "manual" can use the response offline.
const required=urls.map(([url])=>url==="/index.html"?"/":url)
  .filter(url=>url!==audio && url!=="/404.html" && url!=="/_not-found.html");
const optional=urls.some(([url])=>url===audio);
const source=`
const version=${JSON.stringify(version)};
const required=${JSON.stringify(required)};
const audio=${JSON.stringify(audio)};
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(required.map(url=>new Request(url,{cache:"reload"})));
  if(${optional}){
    try {
      const res=await fetch(audio,{cache:"reload"});
      if(res.status===200 && !res.headers.get("content-type")?.includes("html")) await cache.put(audio,res);
    } catch {}
  }
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith("edam-release-") && key!==version) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{
  const req=e.request;
  const url=new URL(req.url);
  if(req.method!=="GET" || url.origin!==location.origin) return;
  const path=url.pathname==="/index.html"?"/":url.pathname;
  if(path!==audio && !required.includes(path)) return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    const hit=await cache.match(path);
    if(hit) return hit;
    try {return await fetch(req);}
    catch {return new Response("",{status:path===audio?404:503});}
  })());
});
self.addEventListener("message",e=>{
  if(e.data!=="check-release") return;
  e.waitUntil((async()=>{
    const cache=await caches.open(version);
    const urls=new Set((await cache.keys()).map(req=>new URL(req.url).pathname));
    e.ports[0].postMessage({ready:required.every(url=>urls.has(url)),story:urls.has(audio)});
  })());
});
`;
await writeFile(join(root,"sw.js"),source);
console.log(version,required.length,"required assets",optional?"plus optional narration":"with test tone");
