import {test,expect,type Page} from "@playwright/test";

async function finish(page:Page,save:boolean) {
  await page.goto("/#checkin");
  const box=page.getByRole("checkbox",{name:"Save this run on this device"});
  await expect(box).not.toBeChecked();
  if (save) await box.check();
  await page.getByText("Start four taps").click();
  for(let i=0;i<4;i++) await page.getByRole("button",{name:"Tap circle"}).click();
  await page.getByText("Review this run").click();
  await expect(page.locator(".run-id").first()).toBeVisible();
  return page.locator(".run-id").first().innerText();
}

test("new session and previous record are distinct, download and delete are deliberate",async({page})=>{
  const a=await finish(page,true);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const b=await finish(page,false);
  expect(a).not.toBe(b);
  await expect(page.getByText("Session only",{exact:true})).toBeVisible();
  const pending=page.waitForEvent("download");
  await page.getByText("Download CSV").click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe("edam-"+b+".csv");
  await page.getByText("View previously saved run").click();
  await expect(page.locator(".run-id")).toHaveText(a);
  await page.reload();
  await expect(page.locator(".run-id")).toHaveText(a);
  await page.getByText("Clear saved run",{exact:true}).click();
  await page.getByText("Clear",{exact:true}).click();
  await expect(page.getByText("Saved run cleared.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No check-in saved.")).toBeVisible();
});

test("failed write preserves session, aborted deletion preserves old record",async({page})=>{
  const a=await finish(page,true);
  await page.evaluate(()=>{
    IDBObjectStore.prototype.put=function(){this.transaction.abort();throw new Error("quota");};
    IDBObjectStore.prototype.delete=function(){this.transaction.abort();throw new Error("denied");};
  });
  const b=await finish(page,true);
  expect(a).not.toBe(b);
  await expect(page.getByText(/Could not save/)).toBeVisible();
  await page.getByText("View previously saved run").click();
  await page.getByText("Clear saved run",{exact:true}).click();
  await page.getByText("Clear",{exact:true}).click();
  await expect(page.getByText(/Could not clear/)).toBeVisible();
  await page.reload();
  await expect(page.locator(".run-id")).toHaveText(a);
});

test("print guide fits a single A4 page",async({page},info)=>{
  await page.goto("/#print");
  await page.waitForSelector(".sheet");
  await page.evaluate(()=>document.fonts.ready);
  await page.emulateMedia({media:"print",colorScheme:"light"});
  const pdf=await page.pdf({preferCSSPageSize:true,path:info.outputPath("strip.pdf"),printBackground:true});
  expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  expect(await page.locator(".sheet").evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
});

test("a different tab replacing and clearing a record removes stale selection and export", async({context,page})=>{
  const first=await finish(page,true);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const other=await context.newPage();
  const second=await finish(other,true);
  expect(second).not.toBe(first);
  await expect(page.locator(".run-id")).toHaveText(second);
  await expect(page.getByText("Previously saved run")).toBeVisible();
  await other.getByText("Clear saved run",{exact:true}).click();
  await other.getByText("Clear",{exact:true}).click();
  await expect(page.getByText("No check-in saved.")).toBeVisible();
  await expect(page.getByText("Download CSV")).toHaveCount(0);
  await expect(page.locator(".run-id")).toHaveCount(0);
});

test("storage denial stays distinct from an empty store after a temporary result is discarded",async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,"indexedDB",{get(){throw new Error("blocked");}});
  });
  await page.goto("/#review");
  const unavailable=page.getByText("Saved data unavailable on this device.");
  await expect(unavailable).toBeVisible();
  await finish(page,false);
  await page.getByText("Discard this session").click();
  await expect(unavailable).toBeVisible();
  await expect(page.getByText("No check-in saved.")).toHaveCount(0);
});

test("phone review keeps four labelled rows and full ID available without sideways scrolling",async({page})=>{
  await page.setViewportSize({width:320,height:640});
  const id=await finish(page,true);
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await expect(page.getByText("Download CSV")).toBeInViewport();
  await expect(page.getByText("Clear saved run",{exact:true})).toBeInViewport();
  await page.getByText("Show trial details").click();
  await expect(page.getByText("Full run ID · "+id)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
