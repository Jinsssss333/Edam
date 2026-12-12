import {test,expect} from "@playwright/test";

test.use({serviceWorkers:"allow"});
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
  await page.getByRole("checkbox").check();
  await page.getByText("Start four taps").click();
  for(let i=0;i<4;i++) await page.getByRole("button",{name:"Tap circle"}).click();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByText("Review this run").click();
  const id=await page.locator(".run-id").innerText();
  await page.reload();
  await expect(page.locator(".run-id")).toHaveText(id);
  await page.getByText("Clear saved run",{exact:true}).click();
  await page.getByText("Clear",{exact:true}).click();
  await page.reload();
  await expect(page.getByText("No check-in saved.")).toBeVisible();
  await page.getByRole("link",{name:"Paper strip"}).click();
  await expect(page.locator(".sheet")).toContainText("At the jetty");
});

test("missing optional media offline keeps the real tone available",async({page,context})=>{
  await page.goto("/");
  await expect(page.getByText("App cached")).toBeVisible({timeout:15000});
  await page.evaluate(async()=>{
    const name=(await caches.keys()).find(n=>n.startsWith("edam-release-"))!;
    await (await caches.open(name)).delete("/audio/kochi-boat-mono.mp3");
  });
  await context.setOffline(true);
  await page.reload();
  await page.locator(".play").click();
  await expect(page.getByText("Offline ready · test tone")).toBeVisible();
  await expect(page.locator(".player-status")).toHaveText("Built-in test tone");
});
