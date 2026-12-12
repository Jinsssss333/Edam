import { test, expect } from "@playwright/test";

test("first tap renders a real stereo sweep, silence, pause and stop", async ({page}) => {
  await page.route("**/*.mp3", route => route.fulfill({status:404}));
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", {name: "Play", exact:true}).click();
  await expect(page.locator(".player-status")).toHaveText("Built-in test tone");
  await page.getByRole("button", {name: "How sound moves"}).click();
  const samples = await page.evaluate(async () => {
    const [l,r] = document.querySelectorAll("meter");
    const values: number[][] = [];
    const end = performance.now()+8500;
    while (performance.now()<end) {
      values.push([l.value,r.value]);
      await new Promise(resolve=>setTimeout(resolve,35));
    }
    return values;
  });
  expect(samples.some(([l,r])=>r > .001 && r > 1.2*l)).toBe(true);
  expect(samples.some(([l,r])=>l > .001 && l > 1.2*r)).toBe(true);
  expect(samples.some(([l,r])=>l === 0 && r === 0)).toBe(true);
  await page.getByRole("button", {name:"Pause"}).click();
  const levels = () => page.locator("meter").evaluateAll(nodes => nodes.map(m=>(m as HTMLMeterElement).value));
  expect(await levels()).toEqual([0,0]);
  await page.getByRole("button", {name:"Resume"}).click();
  await page.getByRole("button", {name:"Centre"}).click();
  await expect(page.locator(".readout span")).toHaveText("Centre");
  await page.getByRole("button", {name:"Slow · 12 s"}).click();
  await page.getByRole("button", {name:"Move right to left"}).click();
  await expect(page.locator(".readout span")).toContainText("right");
  await page.getByRole("button", {name:"Stop"}).click();
  expect(await levels()).toEqual([0,0]);
  await expect(page.locator(".readout span")).toHaveText("Centre");
  expect(errors).toEqual([]);
});

test("Stop during a delayed load cannot start the fallback later", async ({page}) => {
  await page.route("**/*.mp3", async route => {
    await new Promise(resolve => setTimeout(resolve,400));
    await route.fulfill({status:404});
  });
  await page.goto("/");
  const pending = page.waitForRequest("**/*.mp3");
  await page.locator(".play").click();
  await pending;
  await page.locator(".play").click();
  await page.waitForTimeout(800);
  await expect(page.locator(".play")).toHaveText("Play");
  await expect(page.locator(".player-status")).toBeEmpty();
});

test("playback stops on route exit, silent on return", async ({page}) => {
  await page.addInitScript(() => {
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.stop = function(when) {
      document.body.dataset.stopped = "yes";
      stop.call(this,when);
    };
    Object.defineProperty(AudioParam.prototype,"cancelAndHoldAtTime",{value:undefined});
  });
  await page.goto("/");
  await page.locator(".play").click();
  await expect(page.getByRole("button",{name:"Pause"})).toBeVisible();
  await page.getByRole("button",{name:"Menu"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-stopped","yes");
  await page.getByRole("link",{name:"Review"}).click();
  await expect(page.locator("body")).toHaveAttribute("data-stopped","yes");
  await page.goBack();
  await expect(page.locator(".play")).toHaveText("Play");
});

test("left and right headphone checks isolate the chosen output", async ({page}) => {
  await page.goto("/");
  await page.getByRole("button", {name:"Check headphones"}).click();
  for (const name of ["Left", "Right"]) {
    await page.getByRole("button", {name,exact:true}).click();
    await expect.poll(async () => page.locator("meter").evaluateAll(nodes =>
      nodes.map(m => (m as HTMLMeterElement).value > 0.001)
    ), {intervals:[20,50,100]}).toEqual([name === "Left", name === "Right"]);
  }
  await page.getByRole("button",{name:"Done"}).click();
  await expect(page.locator(".play")).toHaveText("Play");
});
