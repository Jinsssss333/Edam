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
