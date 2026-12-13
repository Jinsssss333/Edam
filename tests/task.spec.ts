import {expect,test} from "@playwright/test";

test("practice excluded, four quiet taps, resize and hide cancel", async ({page})=>{
  await page.goto("/#checkin");
  const circle=page.getByRole("button",{name:"Tap circle"});
  const start=page.getByText("Start four taps");
  await page.getByText("Try one practice tap").click();
  await circle.click();
  await start.click();
  await circle.click();
  await page.setViewportSize({width:900,height:700});
  await expect(page.getByText(/Run cancelled/)).toBeVisible();
  await start.click();
  await circle.click();
  await page.evaluate(()=>{
    Object.defineProperty(document,"hidden",{value:true,configurable:true});
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document,"hidden");
  });
  await expect(page.getByText(/Run cancelled/)).toBeVisible();
  await start.click();
  for (const x of ["62.5%","12.5%","87.5%","37.5%"]) {
    await expect(circle).toHaveAttribute("style",new RegExp(x));
    await circle.click();
  }
  await expect(page.getByText("Done",{exact:true})).toBeVisible();
});

test("Stop keeps keyboard focus and cancelled consent cannot carry into a new run",async({page})=>{
  await page.goto("/#checkin");
  const save=page.getByRole("checkbox",{name:"Save this run on this device"});
  const start=page.getByText("Start four taps");
  const circle=page.getByRole("button",{name:"Tap circle"});
  const stop=page.getByRole("button",{name:"Stop",exact:true});
  await save.check();
  await start.click();
  await circle.click();
  await stop.focus();
  await expect(circle).toHaveAttribute("style",/12.5%/);
  await expect(stop).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Run cancelled/)).toBeVisible();
  await expect(save).not.toBeChecked();
  await start.click();
  for(let i=0;i<4;i++) await circle.click();
  await expect(page.getByText("Session only",{exact:true})).toBeVisible();
  await page.getByText("Review this run").click();
  await page.reload();
  await expect(page.getByText("No check-in saved.")).toBeVisible();
});

test("small viewport changes keep a fixed arena running, disruptive ones revoke consent",async({page})=>{
  await page.setViewportSize({width:1280,height:1200});
  await page.goto("/#checkin");
  const save=page.getByRole("checkbox",{name:"Save this run on this device"});
  await save.check();
  await page.getByText("Start four taps").click();
  const circle=page.getByRole("button",{name:"Tap circle"});
  await expect(circle).toBeVisible();
  await page.setViewportSize({width:1280,height:1199});
  await circle.click();
  await expect(page.getByText("2 of 4")).toBeVisible();
  await page.setViewportSize({width:900,height:700});
  await expect(page.getByText(/Run cancelled/)).toBeVisible();
  await expect(save).not.toBeChecked();
});
