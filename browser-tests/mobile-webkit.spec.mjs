import {test,expect,devices} from "@playwright/test";

test.use({...devices["iPhone 13"],browserName:"webkit"});
test.skip(process.env.CONNECTED_TEST==="1","Fictional demo requires an unconfigured backend.");

test("iPhone WebKit keeps the entire bottom navigation above the visible viewport edge",async({page})=>{
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 await page.goto("/");
 await page.getByRole("button",{name:"Enter your space",exact:true}).click();
 const names=["Home","Explore","Vent","Journal","Profile"];
 const nav=page.getByRole("tablist");
 await expect(nav).toBeVisible();
 for(const height of [844,610,520,844]){
  await page.setViewportSize({width:390,height});
  for(const name of names){
   const tab=page.getByRole("tab",{name,exact:true});
   await expect(tab).toBeVisible();
   const label=tab.getByText(name,{exact:true});
   await expect(label).toBeVisible();
   await expect.poll(async()=>label.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const parent=el.closest('[role="tab"]')?.getBoundingClientRect();
    const viewport=window.visualViewport;
    const bottom=(viewport?.offsetTop??0)+(viewport?.height??window.innerHeight);
    return !!parent && r.height>=12 && r.width>0 && r.top>=parent.top && r.bottom<=parent.bottom && r.bottom<=bottom-8 && r.left>=0 && r.right<=window.innerWidth;
   })).toBe(true);
  }
  await page.getByRole("tab",{name:"Vent",exact:true}).click();
  await expect(page.getByRole("tab",{name:"Vent",exact:true})).toHaveAttribute("aria-selected","true");
  await page.getByRole("tab",{name:"Home",exact:true}).click();
 }
 expect(errors).toEqual([]);
});
