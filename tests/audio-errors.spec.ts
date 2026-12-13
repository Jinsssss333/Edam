import { expect, test, type Page } from "@playwright/test";

// Synthetic, short stereo input keeps import tests independent of the narration.
function localAudio() {
  const rate = 8000, frames = rate * 12;
  const buffer = Buffer.alloc(44 + frames * 4);
  buffer.write("RIFF");
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(buffer.length - 44, 40);
  for (let i = 0; i < frames; i++) {
    const sample = Math.round(4000 * Math.sin(2 * Math.PI * 440 * i / rate));
    buffer.writeInt16LE(sample, 44 + i * 4);
    buffer.writeInt16LE(sample, 46 + i * 4);
  }
  return {name: "recording.wav", mimeType: "audio/wav", buffer};
}

const audio = (page: Page) => page.locator('input[accept^="audio/"]');
const captions = (page: Page) => page.locator('input[accept^=".txt"]');

async function playLocal(page: Page, text: string) {
  await page.goto("/#listen");
  await audio(page).setInputFiles(localAudio());
  await expect(captions(page)).toBeAttached();
  await captions(page).setInputFiles({name:"cues.vtt", mimeType:"text/vtt",
    buffer:Buffer.from("WEBVTT\n\n" + text)});
  await page.locator(".play").click();
  await expect(page.locator(".caption")).toHaveText("Local caption");
}

const localCue = "00:00.000 --> 00:11.900\nLocal caption";

test("missing Web Audio offers a usable paper guide instead of a permanent retry", async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,"AudioContext",{value:undefined}));
  await page.goto("/");
  await expect(page.getByText(/Spatial audio is unavailable/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Retry"})).toHaveCount(0);
  await page.getByRole("link",{name:"Use the paper strip"}).click();
  await expect(page.locator(".sheet")).toContainText("Kochi");
});

test("a failed replacement cannot retry the previous audio or expose its captions", async ({page}) => {
  await playLocal(page, localCue);
  await audio(page).setInputFiles({name:"broken.mp3", mimeType:"audio/mpeg", buffer:Buffer.from("unreadable")});
  const main = page.locator(".play");
  await expect(main).toHaveText("Play default audio");
  await expect(captions(page)).not.toBeAttached();
  await expect(page.locator(".caption")).toBeEmpty();
  const request = page.waitForRequest("**/audio/kochi-boat-mono.mp3");
  await main.click();
  await request;
  await expect(page.locator(".pause")).toBeEnabled();
  await expect(page.locator(".caption")).not.toContainText("Local caption");
  await main.click();
  await audio(page).setInputFiles(localAudio());
  await expect(captions(page)).toBeAttached();
  await main.click();
  await expect(page.locator(".pause")).toBeEnabled();
  await expect(page.locator(".caption")).toBeEmpty();
});

test("a malformed replacement subtitle does not keep the old text on screen", async ({page}) => {
  await playLocal(page, localCue);
  await captions(page).setInputFiles({name:"broken.vtt", mimeType:"text/vtt", buffer:Buffer.from("invalid")});
  await expect(page.locator(".caption")).toBeEmpty();
  await expect(page.locator(".pause")).toBeEnabled();
});

test("route exit stops audio, retaining mute, preferences and the selected clip for a deliberate restart", async ({page}) => {
  await playLocal(page, localCue);
  await page.getByRole("slider").press("Home");
  await page.getByRole("checkbox",{name:"Reduce motion"}).check();
  await page.getByRole("button",{name:"Centre",exact:true}).click();
  await page.getByRole("button",{name:"Slow · 12 s"}).click();
  await page.getByRole("link",{name:"Review",exact:true}).click();
  await page.getByRole("heading",{name:"Review",exact:true}).waitFor();
  await page.getByRole("link",{name:"Listen",exact:true}).click();
  await expect(page.locator(".play")).toHaveText("Play");
  await expect(page.getByRole("slider")).toHaveValue("0");
  await expect(page.getByRole("checkbox",{name:"Reduce motion"})).toBeChecked();
  await expect(page.getByRole("button",{name:"Centre",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("button",{name:"Slow · 12 s"})).toHaveAttribute("aria-pressed","true");
  await page.locator(".play").click();
  await expect(page.locator(".caption")).toHaveText("Local caption");
  const peak = () => page.locator("meter").evaluateAll(ms=>Math.max(...ms.map(m=>(m as HTMLMeterElement).value)));
  await expect.poll(peak).toBe(0);
  await page.getByRole("slider").press("End");
  await expect.poll(peak).toBeGreaterThan(0.001);
});

test("ear checks interrupt a recording, preserve its offset and never automatically resume", async ({page}) => {
  await playLocal(page, "00:00.000 --> 00:01.500\nLocal caption\n\n00:01.500 --> 00:11.900\nSecond phrase");
  await expect(page.locator(".caption")).toHaveText("Second phrase");
  const left = page.getByRole("button",{name:"Left",exact:true});
  await left.click();
  await expect(page.locator(".pause")).toHaveText("Resume");
  await expect(page.locator(".caption")).toBeEmpty();
  await page.locator(".pause").click();
  await expect(page.locator(".caption")).toHaveText("Second phrase");
  await left.click();
  await expect(left).toHaveAttribute("aria-pressed","true");
  await expect(page.locator(".play")).toHaveText("Stop");
  await page.locator(".play").click();
  await expect(page.locator(".play")).toHaveText("Play");
  await expect(page.locator(".pause")).toBeDisabled();
});
