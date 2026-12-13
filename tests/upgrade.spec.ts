import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";
import { extname, join, relative } from "node:path";
import type { AddressInfo } from "node:net";

test.use({serviceWorkers:"allow"});

// Watch the candidate worker rather than assuming that a successful script
// fetch means the entire release installed.
async function update(page:Page) {
  return page.evaluate(async()=>{
    const registration=await navigator.serviceWorker.ready;
    const result=new Promise<ServiceWorkerState>(resolve=>{
      registration.addEventListener("updatefound",()=>{
        const worker=registration.installing!;
        worker.onstatechange=()=>{
          if (worker.state==="installed" || worker.state==="redundant") resolve(worker.state);
        };
      },{once:true});
    });
    await registration.update();
    return result;
  });
}

test("tone to story upgrade preserves consented data and a failed install preserves offline playback",async({page,context})=>{
  // Snapshot the export in memory. Serve all three versions from one private
  // origin so the browser really updates its worker and keeps its IndexedDB.
  const files=new Map<string,Buffer>();
  for (const entry of readdirSync("out",{recursive:true,withFileTypes:true})) {
    if (entry.isFile()) {
      const path=join(entry.parentPath,entry.name);
      files.set("/"+relative("out",path).replaceAll("\\","/").split("/").map(encodeURIComponent).join("/"),readFileSync(path));
    }
  }
  const story=files.get("/sw.js")!.toString();
  const version=story.match(/const version="([^"]+)"/)![1];
  const workers={
    tone:story.replace(version,"edam-release-tone").replace(/const audioHash="[^"]+";/,"const audioHash=null;"),
    story,
    broken:story.replace(version,"edam-release-broken")
  };
  let release:keyof typeof workers="tone";
  const mime:Record<string,string>={
    ".js":"text/javascript",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",
    ".woff2":"font/woff2",".mp3":"audio/mpeg",".webmanifest":"application/manifest+json"
  };
  const server=createServer((req,res)=>{
    const path=req.url==="/"?"/index.html":req.url!;
    const body=path==="/sw.js"?workers[release]:files.get(path);
    res.setHeader("Cache-Control","no-store");
    if (!body || (release==="tone" && path.endsWith(".mp3"))) return res.writeHead(404).end();
    if (release==="broken" && path==="/manifest.webmanifest") return res.writeHead(503).end();
    res.setHeader("Content-Type",mime[extname(path)]??"application/octet-stream");
    res.end(body);
  });
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  const url="http://127.0.0.1:"+(server.address() as AddressInfo).port+"/";
  try {
    await page.goto(url);
    await expect(page.getByText("App cached")).toBeVisible();
    await page.locator(".play").click();
    await expect(page.getByText("Offline ready · test tone")).toBeVisible();
    await page.getByRole("link",{name:"Check-in"}).click();
    await page.getByRole("checkbox",{name:"Save this run on this device"}).check();
    await page.getByText("Start four taps").click();
    for(let i=0;i<4;i++) await page.getByRole("button",{name:"Tap circle"}).click();
    await expect(page.getByText("Saved on this device")).toBeVisible();
    await page.getByText("Review this run").click();
    const id=await page.locator(".run-id").innerText();

    release="story";
    expect(await update(page)).toBe("installed");
    await page.close();
    const next=await context.newPage();
    await next.goto(url+"#review");
    await expect(next.locator(".run-id")).toHaveText(id);
    await expect.poll(()=>next.evaluate(()=>caches.keys())).toEqual([version]);
    await next.getByRole("link",{name:"Listen",exact:true}).click();
    await next.locator(".play").click();
    await expect(next.getByText("Offline ready · story")).toBeVisible();

    release="broken";
    expect(await update(next)).toBe("redundant");
    await context.setOffline(true);
    await next.close();
    const offline=await context.newPage();
    await offline.goto(url);
    await offline.locator(".play").click();
    await expect(offline.getByText("Offline ready · story")).toBeVisible();
    await expect(offline.locator(".caption")).toContainText("boat glided");
    await offline.getByRole("link",{name:"Review"}).click();
    await expect(offline.locator(".run-id")).toHaveText(id);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
