import {test,expect,type Page} from "@playwright/test";

test.use({serviceWorkers:"allow"});
const media="/audio/kochi-boat-mono.mp3";

// Cache Storage is independent of the long-lived HTTP cache on the hosted
// release. These checks run in fresh, isolated Chromium test profiles.
async function clearHttpCache(page:Page){
  const session=await page.context().newCDPSession(page);
  try {await session.send("Network.clearBrowserCache");}
  finally {await session.detach();}
}
async function mediaCached(page:Page){
  return page.evaluate(async path=>!!await caches.match(path),media);
}

test("offline playback, all routes, saved run, reload and clear",async({page,context})=>{
  await page.goto("/");
  await expect(page.getByText("App cached")).toBeVisible({timeout:15000});
  await page.locator(".play").click();
  await expect(page.getByText("Offline ready · story")).toBeVisible();
  await page.locator(".play").click();
  await context.setOffline(true);
  await page.reload();
  await page.locator(".play").click();
  await expect(page.getByText("Offline ready · story")).toBeVisible();
  await expect.poll(()=>page.locator("meter").evaluateAll(ms=>ms.some(m=>(m as HTMLMeterElement).value>0))).toBe(true);
  await page.getByRole("link",{name:"Check-in"}).click();
  await page.getByRole("checkbox",{name:"Save this run on this device"}).check();
  await page.getByText("Start four taps").click();
  for(let i=0;i<4;i++) await page.getByRole("button",{name:"Tap circle"}).click();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByText("Review this run").click();
  const id=await page.locator(".run-id").innerText();
  await page.reload();
  await expect(page.locator(".run-id")).toHaveText(id);
  await page.getByText("Clear saved run",{exact:true}).click();
  await page.getByText("Clear",{exact:true}).click();
  await expect(page.getByText("Saved run cleared.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No check-in saved.")).toBeVisible();
  await page.getByRole("link",{name:"Paper strip"}).click();
  await expect(page.locator(".sheet")).toContainText("At the jetty");
});

test("losing both media copies uses the tone and retry restores offline narration",async({page,context})=>{
  await page.goto("/");
  await expect(page.getByText("App cached")).toBeVisible({timeout:15000});
  await page.locator(".play").click();
  await expect(page.getByText("Offline ready · story")).toBeVisible();
  await page.locator(".play").click();
  await context.setOffline(true);
  await clearHttpCache(page);
  await page.evaluate(async path=>{
    for(const key of await caches.keys()){
      if(key.startsWith("edam-release-")) await (await caches.open(key)).delete(path);
    }
  },media);
  expect(await mediaCached(page)).toBe(false);
  await page.reload();
  await page.locator(".play").click();
  await expect(page.getByText("Offline ready · test tone")).toBeVisible();
  await expect(page.locator(".player-status")).toHaveText("Built-in test tone");
  await context.setOffline(false);
  await page.getByRole("button",{name:"How sound moves"}).click();
  await page.getByRole("button",{name:"Retry recording"}).click();
  await expect(page.getByText("Offline ready · story")).toBeVisible();
  expect(await mediaCached(page)).toBe(true);
  await context.setOffline(true);
  await clearHttpCache(page);
  await page.reload();
  await page.locator(".play").click();
  await expect(page.getByText("Offline ready · story")).toBeVisible();
});

test("optional narration can stall without delaying shell control",async({page,context})=>{
  let release!:()=>void;
  let requested=false;
  const hold=new Promise<void>(resolve=>{release=resolve;});
  await context.route("**"+media,async route=>{
    requested=true;
    await hold;
    await route.abort();
  });
  try {
    await page.goto("/");
    await expect.poll(()=>requested,{timeout:15000}).toBe(true);
    await expect(page.getByText("App cached")).toBeVisible({timeout:2500});
    expect(await page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  } finally { release(); }
});

test("malformed 200 audio responses never enter the release cache",async({page,context})=>{
  await context.route("**"+media,route=>route.fulfill({
    status:200,contentType:"audio/mpeg",body:"<html>Temporary error</html>"
  }));
  await page.goto("/");
  await expect(page.getByText("App cached")).toBeVisible({timeout:15000});
  await page.locator(".play").click();
  await expect(page.getByText("Offline ready · test tone")).toBeVisible();
  expect(await mediaCached(page)).toBe(false);
  await context.unroute("**"+media);
  await page.getByRole("button",{name:"How sound moves"}).click();
  await page.getByRole("button",{name:"Retry recording"}).click();
  await expect(page.getByText("Offline ready · story")).toBeVisible();
  expect(await mediaCached(page)).toBe(true);
});
