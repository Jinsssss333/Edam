import {expect, test} from "@playwright/test";
import {readFile} from "node:fs/promises";

const path = "public/audio/kochi-boat-mono.mp3";

for (const [width,height] of [[320,640],[390,844],[640,400],[1024,768],[1280,720]]) {
  test(`Play is central or right and Stop stays reachable at ${width} × ${height}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.goto("/");
    await expect(page.getByText("Start at a low volume.", {exact:true})).toBeVisible();
    const play=page.locator(".play");
    const bounds=await play.boundingBox();
    expect(bounds!.x+bounds!.width/2).toBeGreaterThanOrEqual(width/2);
    expect((await page.getByRole("slider").boundingBox())!.height).toBeGreaterThanOrEqual(56);
    if (width>=1024) await expect(page.getByRole("button",{name:"Menu"})).toBeHidden();
    await play.click();
    await expect(page.locator(".caption")).toContainText("Kochi");
    await page.getByRole("button",{name:"How sound moves"}).click();
    if(width===1280) {
      await expect(page.locator("#signals")).toBeInViewport({ratio:1});
      await expect(page.locator(".brand")).toBeInViewport({ratio:1});
    }
    await page.locator('input[accept^="audio/"]').setInputFiles(path);
    await expect(page.locator(".file-name")).toContainText("kochi-boat-mono.mp3");
    await play.click();
    await expect(page.locator(".pause")).toBeEnabled();
    await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
    await expect(play).toBeInViewport({ratio:1});
    const stop=await play.boundingBox();
    await page.mouse.click(stop!.x+stop!.width/2,stop!.y+stop!.height/2);
    await expect(play).toHaveText("Play");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("caption visibility and motion follow the listener, independently of playback", async({page})=>{
  await page.goto("/");
  const motion=page.getByRole("checkbox",{name:"Reduce motion"});
  await expect(motion).toBeChecked();
  await page.locator(".drawer-toggle").click();
  await expect(page.locator(".arc")).toBeHidden();
  await motion.uncheck();
  await expect(page.locator(".arc")).toBeVisible();
  const toggle=page.getByRole("checkbox",{name:"Captions"});
  await page.locator(".play").click();
  await expect(page.locator(".caption")).toContainText("Kochi");
  await toggle.uncheck();
  await expect(page.locator(".caption")).toBeHidden();
  await expect(page.locator(".pause")).toBeEnabled();
  await toggle.check();
  await expect(page.locator(".caption")).toBeVisible();
  await page.locator(".play").click();
});

test("paired files supply a bounded A4 excerpt without printing the filename",async({page},info)=>{
  await page.goto("/");
  const audio={name:"private-name.mp3",mimeType:"audio/mpeg",buffer:await readFile(path)};
  const text="An early morning. "+("Wide words. ".repeat(100));
  const cues={name:"script.txt",mimeType:"text/plain",buffer:Buffer.from(text)};
  const picker=page.locator('input[accept^="audio/"]');
  await picker.setInputFiles([cues,audio]);
  await expect(page.getByText(/estimated timing/)).toBeVisible();
  await page.getByRole("link",{name:"Paper strip"}).click();
  const sheet=page.locator(".sheet");
  await expect(sheet).toContainText("An early morning.");
  await expect(sheet).toContainText("…");
  await expect(sheet).not.toContainText(/private-name|Kochi/);
  const pdf=await page.pdf({preferCSSPageSize:true,path:info.outputPath("local-strip.pdf")});
  expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.getByRole("link",{name:"Back to listening"}).click();
  await picker.setInputFiles(audio);
  await expect(page.locator(".import-status")).toHaveCount(0);
  await expect(page.locator(".file-name")).toBeVisible();
  await page.getByRole("link",{name:"Paper strip"}).click();
  await expect(sheet).toContainText("Use with your own page");
  await expect(sheet).not.toContainText(/early morning|Kochi/);
  await page.getByRole("link",{name:"Back to listening"}).click();
  await page.getByRole("button",{name:"Play default audio"}).click();
  await expect(page.locator(".caption")).toContainText("Kochi");
  await page.getByRole("link",{name:"Paper strip"}).click();
  await expect(sheet).toContainText("Kochi");
});
