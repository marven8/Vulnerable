import {test,expect} from "@playwright/test";
test("five-tab guest routes open and protect private screens",async({page})=>{
 const crashes=[];page.on("pageerror",e=>crashes.push(e.message));
 await page.goto("/");
 await expect(page.getByText("Come as you are.",{exact:true})).toBeVisible();
 await page.getByText("Explore conversations",{exact:true}).click();
 await expect(page.getByText("Find conversations and perspectives",{exact:false})).toBeVisible();
 await page.getByText("Share what's on your mind",{exact:true}).click();
 await expect(page.getByText("Let it out.",{exact:true})).toBeVisible();
 await page.getByLabel("Write your thoughts").fill("Synthetic guest test");
 await expect(page.getByText("20/2000 characters",{exact:true})).toBeVisible();
 await page.getByRole("tab",{name:"Journal",exact:true}).click();
 await expect(page.getByText("Your journal is private",{exact:true})).toBeVisible();
 await page.getByRole("tab",{name:"Profile",exact:true}).click();
 await expect(page.getByText("Create an account or sign in to manage your personal information and privacy settings.",{exact:false})).toBeVisible();
 expect(crashes).toEqual([]);
});
test("registration validates empty fields and links draft policies without changing consent",async({page})=>{
 await page.goto("/");
 await page.getByText("Create your account",{exact:true}).click();
 await page.getByRole("button",{name:"Submit registration"}).click();
 await expect(page.getByText("Enter your email address.",{exact:true})).toBeVisible();
 await expect(page.getByText("Please accept the Terms and acknowledge the Privacy Notice.",{exact:true})).toBeVisible();
 await page.getByText("Read Terms of Service",{exact:true}).click();
 await expect(page.getByText("Draft for review — not final legal terms",{exact:true})).toBeVisible();
 await page.goBack();
 await page.getByText("Read Privacy Notice",{exact:true}).click();
 await expect(page.getByText("Draft for review — not a final privacy policy",{exact:true})).toBeVisible();
});

test("professional support opens without fabricated listings and protects application and staff routes",async({page})=>{
 await page.goto("/");
 await page.getByText("Explore conversations",{exact:true}).click();
 await page.getByText("Explore professional support",{exact:true}).click();
 await expect(page.getByText("Professional support",{exact:true}).last()).toBeVisible();
 await expect(page.getByText("No sample profiles are presented as real providers.",{exact:false})).toBeVisible();
 await page.getByRole("button",{name:"Apply to be listed"}).click();
 await expect(page.getByText("Sign in to submit or manage your own application.",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Sign in",exact:true}).click();
 await expect(page.getByText("Email address",{exact:true})).toBeVisible();
 await page.goto("/staff-review");
 await expect(page.getByText("Staff access required",{exact:true})).toBeVisible();
});

test("welcome is focused and guest routes work on a phone-sized viewport",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 const crashes=[];page.on("pageerror",e=>crashes.push(e.message));
 await page.goto("/");
 await expect(page.getByText("Come as you are.",{exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Open activity",exact:true})).toHaveCount(0);
 await expect(page.locator("body")).toHaveJSProperty("scrollWidth",390);
 await expect(page.getByTestId("welcome-screen")).toBeVisible();
 await expect(page.getByRole("tab",{name:"Home",exact:true})).not.toBeVisible();
 await page.getByRole("button",{name:"Explore conversations",exact:true}).click();
 await page.getByRole("tab",{name:"Vent",exact:true}).click();
 await expect(page.getByText("Let it out.",{exact:true})).toBeVisible();
 await page.getByRole("tab",{name:"Journal",exact:true}).click();
 await expect(page.getByText("Your journal is private",{exact:true})).toBeVisible();
 await page.getByRole("tab",{name:"Profile",exact:true}).click();
 await expect(page.getByText("Create an account or sign in to manage your personal information and privacy settings.",{exact:false})).toBeVisible();
 expect(crashes).toEqual([]);
});

