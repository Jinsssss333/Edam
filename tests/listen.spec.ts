import {expect,test} from "@playwright/test";

test("only transport controls at rest, speech captions follow pause and stop",async({page})=>{
  await page.goto("/#listen");
  const panel=page.locator(".player");
  const cue=panel.locator(".caption");
  await expect(panel.getByRole("button")).toHaveText(["Play","Pause"]);
  await expect(panel).not.toContainText(/Sample reading|Left-edge aligned|Kochi|Story audio/);
  await expect(cue).toBeHidden();
  await panel.getByText("Play",{exact:true}).click();
  await expect(cue).toHaveText(/boat glided/);
  await panel.getByText("Pause").click();
  await expect(cue).toBeHidden();
  await expect(cue).toBeEmpty();
  await panel.getByText("Resume").click();
  await expect(cue).toHaveText(/boat glided/);
  await page.getByRole("button",{name:"Slow · 12 s"}).click();
  await expect(cue).toBeEmpty({timeout:5000});
  await expect(cue).toHaveText(/Morning mist/);
  await panel.getByText("Stop").click();
  await expect(cue).toBeHidden();
  await expect(cue).toBeEmpty();
});

test("volume changes real levels, reduced motion hides arc and speed switches preserve playback",async({page})=>{
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/#listen");
  const drawer=page.getByRole("button",{name:"How sound moves"});
  await drawer.click();
  const motion=page.getByRole("checkbox",{name:"Reduce motion"});
  const arc=page.locator(".arc");
  await expect(arc).toBeVisible();
  await motion.check();
  await expect(arc).toBeHidden();
  await motion.uncheck();
  await expect(arc).toBeVisible();
  const volume=page.getByRole("slider");
  await volume.press("Home");
  await expect(volume).toHaveValue("0");
  await page.locator(".play").click();
  await expect(page.locator(".caption")).toContainText("Kochi");
  const levels=()=>page.locator("meter").evaluateAll(ms=>ms.map(m=>(m as HTMLMeterElement).value));
  await expect.poll(levels).toEqual([0,0]);
  await volume.press("End");
  await expect.poll(async()=>(await levels()).some(x=>x>0.001)).toBe(true);
  for (const name of ["Slow · 12 s","Standard · 8 s"]) {
    const mode=page.getByRole("button",{name});
    await mode.click();
    await expect(mode).toHaveAttribute("aria-pressed","true");
    await expect(page.locator(".play")).toHaveText("Stop");
  }
  await volume.press("Home");
  await expect.poll(levels).toEqual([0,0]);
  await drawer.click();
  await expect(page.locator("#signals")).toBeHidden();
});

test("local file can be paired with text or timed cues and never inherits a different transcript",async({page})=>{
  await page.goto("/#listen");
  const audio=page.locator('input[accept^="audio/*"]');
  const captions=page.locator('input[accept^=".txt"]');
  const cue=page.locator(".caption");
  const play=page.locator(".play");
  const recording="public/audio/kochi-boat-mono.mp3";
  const picker=page.waitForEvent("filechooser");
  await page.getByText(/Load local audio/).click();
  await (await picker).setFiles(recording);
  await expect(page.getByText(/Load captions/)).toBeVisible();
  await play.click();
  await expect(page.locator(".pause")).toBeEnabled();
  await expect(cue).toBeEmpty();
  await play.click();
  for (const [name,text,expected] of [
    ["sample.txt","Plain text only.","Plain text only."],
    ["sample.vtt","WEBVTT\n\n00:00.000 --> 00:07.000\nTimed VTT","Timed VTT"],
    ["sample.srt","1\n00:00:00,000 --> 00:00:07,000\nTimed SRT","Timed SRT"],
  ]) {
    await captions.setInputFiles({name,mimeType:"text/plain",buffer:Buffer.from(text)});
    await play.click();
    await expect(cue).toHaveText(expected);
    await play.click();
    await expect(cue).toBeEmpty();
  }
  await audio.setInputFiles(recording);
  await expect(play).toHaveText("Play");
  await play.click();
  await expect(page.locator(".pause")).toBeEnabled();
  await expect(cue).toBeEmpty();
  await page.getByText("Play default audio").click();
  await expect(cue).toHaveText(/boat glided/);
});
