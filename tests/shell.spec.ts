import { test, expect } from "@playwright/test";

const views = ["listen", "checkin", "review", "print"];

test("the patient's first screen opens directly, without a setup task", async ({page, baseURL}) => {
  const unexpected: string[] = [];
  page.on("request", r => {
    if (new URL(r.url()).origin !== baseURL) unexpected.push(r.url());
  });
  page.on("pageerror", error => unexpected.push(error.message));
  await page.setViewportSize({width:390,height:844});
  await page.goto("/#unknown");
  await expect(page).toHaveURL(/#listen$/);
  await expect(page.getByRole("heading", {level: 1})).toHaveText("Follow the sound");
  await expect(page.getByRole("navigation")).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("body")).not.toContainText(/[\u0D00-\u0D7F]/);
  await page.getByRole("button", { name: "Menu" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("link", { name: "Check-in" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("h1")).toHaveText("Check-in");
  await expect(page.locator("h1")).toBeFocused();
  await page.goBack();
  await expect(page.locator("h1")).toHaveText("Follow the sound");
  await page.goForward();
  await expect(page.locator("h1")).toHaveText("Check-in");
  expect(unexpected).toEqual([]);
});

test("the optional guide opens with the keyboard and links to the printable strip", async ({page}) => {
  await page.setViewportSize({width:320,height:640});
  await page.goto("/#listen");
  const guide = page.locator(".listen-guide");
  const steps = guide.getByRole("list");
  await expect(page.getByRole("button", {name:"Play",exact:true})).toBeInViewport();
  await expect(guide).toHaveJSProperty("open", false);
  await expect(steps).toBeHidden();
  await guide.locator("summary").press("Enter");
  await expect(steps.getByRole("listitem")).toHaveCount(3);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await guide.getByRole("link", {name:"Using paper? Open Paper strip"}).click();
  await expect(page.getByRole("heading", {name:"Paper strip",exact:true})).toBeFocused();
});

for (const [width, height] of [[320,640], [390,844], [640,400], [1280,720], [1920,1080]]) {
  test(`touch and hash reload at ${width} x ${height}`, async ({browser,baseURL}) => {
    const page = await browser.newPage({baseURL, viewport: {width,height}, hasTouch:true});
    await page.goto("/");
    for(const id of views) {
      if(width<1024) await page.getByRole("button", {name:"Menu"}).tap();
      await page.locator('nav:visible a[href="#' + id + '"]').tap();
      await expect(page).toHaveURL(new RegExp("#" + id + "$"));
      await page.reload();
      await expect(page.locator("h1")).toBeFocused();
      await expect(page.locator(width<1024 ? "dialog nav [aria-current]" : ".tabs [aria-current]")).toHaveAttribute("href","#"+id);
      await page.evaluate(()=>document.fonts.ready);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      for(const el of await page.locator("button:visible, a:visible").all()) {
        const bounds = await el.boundingBox();
        expect(bounds?.height).toBeGreaterThanOrEqual(56);
        expect(bounds?.width).toBeGreaterThanOrEqual(56);
      }
    }
    await page.getByRole("link",{name:"Back to listening"}).tap();
    await expect(page).toHaveURL(/#listen$/);
    await page.close();
  });
}
