import { test, expect } from "@playwright/test";

test("ten mode switches keep one source and stop releases it", async ({page}) => {
  await page.addInitScript(() => {
    const live = new Set<AudioBufferSourceNode>();
    const proto = AudioBufferSourceNode.prototype;
    const start = proto.start, stop = proto.stop;
    proto.start = function(...args) {
      start.apply(this,args);
      live.add(this);
      document.body.dataset.live = String(live.size);
    };
    proto.stop = function(...args) {
      stop.apply(this,args);
      live.delete(this);
      document.body.dataset.live = String(live.size);
    };
  });
  await page.route("**/*.mp3", route => route.fulfill({status:404}));
  await page.goto("/");
  await page.locator(".play").click();
  await page.getByRole("button",{name:"How sound moves"}).click();
  for (let i=0; i<10; i++) {
    await page.getByRole("button",{name:i%2 ? "Move right to left" : "Centre"}).click();
    await expect(page.locator("body")).toHaveAttribute("data-live","1");
  }
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-live","0");
});

test("retry recovers from invalid media and plays a finite mono recording", async ({page}) => {
  // A short silent PCM WAV fixture exercises actual browser decoding, never a shipped asset.
  const wav = Buffer.alloc(44 + 16000);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length-8,4);
  wav.write("WAVEfmt ",8);
  wav.writeUInt32LE(16,16);
  wav.writeUInt16LE(1,20);
  wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(8000,24);
  wav.writeUInt32LE(16000,28);
  wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34);
  wav.write("data",36);
  wav.writeUInt32LE(16000,40);
  let first = true;
  await page.route("**/*.mp3", route => {
    const body = first ? Buffer.from("invalid") : wav;
    first = false;
    return route.fulfill({contentType:"audio/wav", body});
  });
  await page.goto("/");
  await page.locator(".play").click();
  await page.getByRole("button",{name:"How sound moves"}).click();
  await expect(page.locator(".source-note")).toContainText("valid mono audio");
  await page.getByRole("button",{name:"Retry recording"}).click();
  await expect(page.locator(".player-status")).toHaveText("The First Boat");
  await expect(page.locator(".play")).toHaveText("Replay");
});

test("first tap renders a real stereo sweep, silence, pause and stop", async ({page}) => {
  await page.route("**/*.mp3", route => route.fulfill({status:404}));
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", {name: "Play", exact:true}).click();
  await expect(page.locator(".player-status")).toHaveText("Built-in test tone");
  await page.getByRole("button", {name: "How sound moves"}).click();
  await expect(page.locator(".level").first()).toHaveText(/^-\d+\.\d dB$/);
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
  await expect(page.locator(".level")).toHaveText(["−∞ dB", "−∞ dB"]);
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
  await expect(page.getByRole("button",{name:"Pause"})).toBeEnabled();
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

test("headphone check offers centre playback without starting sound", async ({page}) => {
  await page.goto("/#listen");
  const button = (name: string) => page.getByRole("button", {name, exact:true});
  await button("Check headphones").click();
  await button("Use centre").click();
  await expect(button("Play")).toBeVisible();
  await button("How sound moves").click();
  await expect(button("Centre")).toHaveAttribute("aria-pressed","true");
  await button("Check headphones").click();
  await button("Use moving sound").click();
  await expect(button("Move right to left")).toHaveAttribute("aria-pressed","true");
});
