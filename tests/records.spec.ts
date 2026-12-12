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
