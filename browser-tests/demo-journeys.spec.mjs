import {test,expect} from "@playwright/test";
test.skip(process.env.CONNECTED_TEST==="1", "Fictional demo requires an unconfigured backend.");
const button=(page,name)=>name==="Open conversation"?page.getByRole("button",{name:/^\d+ repl(?:y|ies) — Open conversation$/}):page.getByRole("button",{name,exact:true});
async function openPanel(page,name){
 const control=button(page,name);
 await expect(control).toBeVisible();
 if(await control.getAttribute("aria-expanded")!=="true")await control.click();
 await expect(control).toHaveAttribute("aria-expanded","true");
}
async function enter(page){
 await page.goto("/");
 await button(page,"Enter your space").click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);
}
test("practice registration, fictional feed and typed nested reply",async({page})=>{
 const crashes=[];page.on("pageerror",e=>crashes.push(e.message));
 await page.goto("/");
 await button(page,"Create your account").click();
 await button(page,"Fill practice account details").click();
 await page.getByRole("checkbox").click();
 await button(page,"Submit registration").click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);
 await button(page,"Explore conversations").click();
 await page.getByRole("textbox",{name:"Search conversations",exact:true}).fill("learning");
 await expect(page.getByTestId("explore-feed").getByText("Learning to take things one day at a time",{exact:true})).toBeVisible();
 await expect(button(page.getByTestId("explore-feed"),"Respond")).toBeVisible();
 await button(page.getByTestId("explore-feed"),"Respond").click();
 await expect(page.getByTestId("comment-composer")).toBeVisible();
 await expect(page.getByText("Choose a response welcomed by the author.",{exact:false})).toBeVisible();
 await expect(page.getByRole("radio",{name:"Give advice",exact:true})).toHaveCount(0);
 await expect(page.getByRole("radio",{name:"Share perspective",exact:true})).toBeVisible();
 await page.getByLabel("Write response").fill("Fictional supportive response");
 await expect(button(page,"Send practice response")).toBeDisabled();
 await page.getByRole("radio",{name:"Support",exact:true}).click();
 await expect(page.getByRole("radio",{name:"Support",exact:true})).toBeChecked();
 await button(page,"Send practice response").click();
 await expect(page.getByText("Fictional supportive response",{exact:true})).toBeVisible();
 await button(page,"Reply to response").first().click();
 await page.getByLabel("Write a respectful reply").fill("Fictional nested reply");
 await button(page,"Add reply").click();
 await expect(page.getByText("Fictional nested reply",{exact:true})).toBeVisible();
 await button(page,"Reply to reply").click();
 await expect(page.getByTestId("inline-reply-composer")).toBeVisible();
 await page.getByLabel("Write a respectful reply").fill("Fictional reply to a reply");
 await button(page,"Add reply").click();
 await expect(page.getByText("Fictional reply to a reply",{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByText("Fictional reply to a reply",{exact:true})).toBeVisible();
 await openPanel(page,"Conversation options");await button(page,"Report post").click();
 await expect(page.getByText("Practice report recorded locally. Nothing has been sent.",{exact:true})).toBeVisible();
 expect(crashes).toEqual([]);
});
test("a closed conversation is readable but offers no comment or reply action",async({page})=>{
 await enter(page);await page.goto("/explore");await page.getByLabel("Search conversations").fill("A little reflection");
 await expect(page.getByText("No responses requested",{exact:true})).toBeVisible();
 await expect(button(page,"Respond")).toHaveCount(0);
 await button(page,"Open conversation").click();
 await expect(page.getByText("The author has requested no responses.",{exact:false})).toBeVisible();
 await expect(page.getByTestId("comment-composer")).toHaveCount(0);
 await expect(button(page,"Reply to response")).toHaveCount(0);
});
test("draft and limited post, simulated invitation, visibility and removal",async({page})=>{
 await enter(page);await button(page,"Share what is on your mind").click();
 await page.getByLabel("Post title (optional)").fill("Fictional practice story");
 await page.getByLabel("Write your thoughts").fill("This is a fictional practice post.");
 await openPanel(page,"Response preferences");await page.getByRole("checkbox",{name:"Support",exact:true}).click();
 await button(page,"Save practice draft").click();
 await openPanel(page,"Your drafts");await button(page,"Resume draft").click();
 await expect(page.getByLabel("Post title (optional)")).toHaveValue("Fictional practice story");
 await button(page,"Preview my post").click();
 await button(page,"Publish practice post").click();
 await page.getByRole("textbox",{name:"Search conversations",exact:true}).fill("Fictional practice story");
 await expect(page.getByTestId("explore-feed").getByText("Fictional practice story",{exact:true})).toBeVisible();
 await openPanel(page,"Community tools");await openPanel(page,"Audience preview");await page.getByRole("radio",{name:"Guest view",exact:true}).click();
 await expect(page.getByTestId("explore-feed").getByText("No matching conversations.",{exact:true}).filter({visible:true})).toBeVisible();
 await page.getByRole("radio",{name:"My view",exact:true}).click();
 await button(page,"Open conversation").click();
 await openPanel(page,"Conversation options");await button(page,"Invite HopefulHeart").click();
 await button(page,"Manage practice invitations").click();
 await openPanel(page,"Limited-audience invitations");await button(page,"Simulate acceptance").click();
 await page.goBack();
 await button(page,"Simulate a member response").click();
 await expect(page.getByText("Thank you for sharing this practice post.",{exact:true})).toBeVisible();
 await button(page,"Return to Explore").click();
 await openPanel(page,"Community tools");await button(page,"Invitations, safety and notifications").click();
 await expect(page.getByText("Support response · New",{exact:true})).toBeVisible();
 await button(page,"Open notification conversation").click();
 await openPanel(page,"Conversation options");await button(page,"Delete post").click();
 await button(page,"Confirm removal").click();
 await page.getByRole("textbox",{name:"Search conversations",exact:true}).fill("Fictional practice story");
 await expect(page.getByTestId("explore-feed").getByText("No matching conversations.",{exact:true}).filter({visible:true})).toBeVisible();
 await expect(page.getByTestId("explore-feed").getByText("Fictional practice story",{exact:true}).filter({visible:true})).toHaveCount(0);
});
test("journal create, favorite, edit, search, delete and reload",async({page})=>{
 await enter(page);await button(page,"Open your journal").click();
 await button(page,"Write a journal entry").click();
 await page.getByLabel("Entry title (optional)").fill("Practice reflection");
 await page.getByLabel("Fictional journal entry").fill("This entry is fictional.");
 await openPanel(page,"Entry options");await page.getByRole("checkbox",{name:"Favorite entry",exact:true}).click();
 await expect(page.getByRole("checkbox",{name:"Favorite entry",exact:true})).toBeChecked();
 await page.getByRole("radio",{name:"Gratitude",exact:true}).click();
 await expect(page.getByRole("radio",{name:"Gratitude",exact:true})).toBeChecked();
 await page.getByRole("switch",{name:"Autosave practice draft",exact:true}).click();
 await expect(page.getByText("Practice writing autosaved.",{exact:true})).toBeVisible();
 await button(page,"Save practice entry").click();
 await page.getByLabel("Search journal entries").fill("Practice reflection");
 await expect(page.getByText("Practice reflection",{exact:true})).toBeVisible();
 await page.getByRole("checkbox",{name:"Favorites only",exact:true}).click();
 await button(page,"Edit entry").click();
 await page.getByLabel("Fictional journal entry").fill("Edited fictional reflection.");
 await button(page,"Save practice entry").click();
 await expect(page.getByText("Edited fictional reflection.",{exact:true})).toBeVisible();
 await openPanel(page,"Entry actions");await button(page,"Delete practice entry").click();
 await button(page,"Confirm delete entry").click();
 await expect(page.getByText("Your first reflection starts here.",{exact:true})).toBeVisible();
 await expect(page.getByText("Your entries (0)",{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByText("Your entries (0)",{exact:true})).toBeVisible();
});
test("profile preview and fictional professional directory without staff access",async({page})=>{
 await enter(page);await button(page,"Manage your profile").click();
 await button(page,"Save demo profile").click();
 await expect(page.getByText("Demo profile saved.",{exact:true})).toBeVisible();
 await button(page,"Preview saved profile").click();
 await expect(page.getByText("This profile is hidden by its visibility setting.",{exact:true})).toBeVisible();
 await page.goBack();
 await button(page,"Professional support").click();
 await page.getByLabel("Search fictional listings").fill("therapist");
 await button(page,"View fictional provider").click();
 await button(page,"Save example").click();
 await button(page,"Simulate inquiry").click();
 await expect(page.getByText("Practice inquiry recorded. No message was sent.",{exact:true})).toBeVisible();
 await button(page,"View practice requests").click();
 await button(page,"Simulate provider acceptance").click();
 await expect(page.getByText("Practice status: accepted",{exact:true})).toBeVisible();
 await button(page,"Cancel practice request").click();
 await expect(page.getByText("Practice status: cancelled",{exact:true})).toBeVisible();
 await button(page,"Return to directory").click();
 await openPanel(page,"Provider tools");await button(page,"Practice provider application").click();
 await page.getByLabel("Fictional professional name").fill("Example professional");
 await page.getByLabel("Fictional support focus").fill("Example focus");
 await page.getByLabel("Fictional location").fill("Sample location");
 await page.getByLabel("Sample credential reference").fill("Fictional-001");
 await button(page,"Submit practice application").click();
 await expect(page.getByText("Practice status: pending review",{exact:true})).toBeVisible();
 await button(page,"Open practice review queue").click();
 await expect(page.getByText("Application status: pending",{exact:true})).toBeVisible();
 await button(page,"Simulate approve application").click();
 await expect(page.getByText("Add a fictional provider decision reason.",{exact:true})).toBeVisible();
 await page.getByRole("textbox",{name:"Fictional provider decision reason"}).fill("Fictional sample review");
 await button(page,"Simulate approve application").click();
 await expect(page.getByText("Application status: approved",{exact:true})).toBeVisible();
 await button(page,"Return to practice application").click();
 await expect(page.getByText("Practice status: approved",{exact:true}).filter({visible:true})).toBeVisible();
 await button(page,"View practice directory listing").click();
 await expect(page.getByText("Fictional listing: Example professional",{exact:true}).filter({visible:true})).toBeVisible();
 await page.goto("/staff-review");
 await expect(page.getByText("Staff access required",{exact:true})).toBeVisible();
});
test("practice sign-in, recovery and exit never require a supervisor",async({page})=>{
 await page.goto("/");
 await button(page,"Already have an account? Sign in").click();
 await button(page,"Fill practice sign-in details").click();
 await page.getByLabel("Email address",{exact:true}).fill("fictional@example.com");
 await button(page,"Sign in").click();
 await expect(page.getByText("Use the supplied fictional practice details, not real credentials.",{exact:true})).toBeVisible();
 await button(page,"Fill practice sign-in details").click();
 await button(page,"Sign in").click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);
 await button(page,"Manage your profile").click();
 await openPanel(page,"Account settings");await button(page,"Practice password recovery").click();
 await button(page,"Fill practice email").click();
 await button(page,"Simulate reset request").click();
 await expect(page.getByText("Practice reset requested. No email was sent; the demo uses the supplied practice password.",{exact:true})).toBeVisible();
 await button(page,"Open simulated reset link").click();
 await expect(page.getByText("Choose a practice password",{exact:true})).toBeVisible();
 await button(page,"Simulate password update").click();
 await expect(page.getByText("Use at least 12 characters.",{exact:true})).toBeVisible();
 await button(page,"Fill sample reset password").click();
 await button(page,"Simulate password update").click();
 await expect(page.getByText("Practice password updated",{exact:true})).toBeVisible();
 await button(page,"Back to sign in").click();
 await button(page,"Fill practice sign-in details").click();
 await button(page,"Sign in").click();
 await button(page,"Manage your profile").click();await button(page,"Exit demo").click();
 await expect(button(page,"Enter your space")).toBeVisible();
});
test("fictional message consent, simulated reply, report and block",async({page})=>{
 await enter(page);
 await button(page,"Member messages").click();
 await openPanel(page,"Practice consent settings");await expect(button(page,"Simulate incoming request")).toBeDisabled();
 await page.getByRole("switch",{name:"Allow incoming practice requests"}).click();
 await button(page,"Simulate incoming request").click();
 await button(page,"Open HopefulHeart conversation").click();
 await expect(page.getByText("Messages are unavailable until the invited member has accepted.",{exact:true})).toBeVisible();
 await expect(button(page,"Send practice message")).toHaveCount(0);
 await button(page,"Accept request").click();
 await page.getByRole("textbox",{name:"Write practice message"}).fill("Fictional hello");
 await button(page,"Send practice message").click();
 await expect(page.getByText("Fictional hello",{exact:true})).toBeVisible();
 await button(page,"Simulate member reply").click();
 await expect(page.getByText("Thank you for practicing a respectful conversation.",{exact:true})).toBeVisible();
 await button(page,"Report practice message").click();
 await expect(button(page,"Practice report recorded")).toBeDisabled();
 await openPanel(page,"Conversation safety");await button(page,"Block practice member").click();
 await button(page,"Confirm").click();
 await expect(button(page,"Open HopefulHeart conversation")).toHaveCount(0);
});
test("phone-sized activity and fictional moderation workflow",async({page})=>{
 await page.setViewportSize({width:390,height:844});await enter(page);
 await button(page,"Activity and notifications").click();
 await page.getByRole("switch",{name:"Show messaging activity"}).click();
 await expect(page.getByText("0 pending incoming requests · 0 unread practice messages",{exact:true})).toBeVisible();
 await page.getByRole("switch",{name:"Show support request activity"}).click();
 await expect(page.getByText("0 active practice support requests (pending or acknowledged)",{exact:true})).toBeVisible();
 await expect(page.locator("body")).toHaveJSProperty("scrollWidth",390);
 await page.goBack();
 await button(page,"Explore conversations").click();
 await page.getByRole("textbox",{name:"Search conversations",exact:true}).fill("learning");
 await button(page,"Open conversation").click();await openPanel(page,"Conversation options");await button(page,"Report post").click();
 await expect(page.getByText("Practice report recorded locally. Nothing has been sent.",{exact:true})).toBeVisible();
 await button(page,"Return to Explore").click();
 await openPanel(page,"Community tools");await button(page,"Invitations, safety and notifications").click();
 await openPanel(page,"Practice reports");await button(page,"Practice moderation review").click();
 await button(page,"Review practice report").click();
 await page.getByRole("textbox",{name:"Fictional decision reason"}).fill("Practice review reason");
 await button(page,"Simulate remove content").click();
 await expect(page.getByText("Practice decision recorded locally. No real moderation action occurred.",{exact:true})).toBeVisible();
 await page.getByRole("radio",{name:"resolved",exact:true}).click();
 await expect(page.getByText("Practice status: removed",{exact:true})).toBeVisible();
});

test("follow a fictional conversation, see only new updates, mark read and unfollow",async({page})=>{
 await enter(page);
 await button(page,"Explore conversations").click();
 await page.getByRole("textbox",{name:"Search conversations",exact:true}).fill("learning");
 await button(page,"Open conversation").click();
 await openPanel(page,"Conversation options");await button(page,"Follow discussion").click();
 await openPanel(page,"Conversation options");await button(page,"Manage followed discussions").click();
 await expect(page.getByText("0 new fictional responses",{exact:true}).filter({visible:true})).toBeVisible();
 await button(page,"Open discussion").click();
 await button(page,"Simulate new discussion response").click();
 await expect(page.getByText("Fictional discussion update added.",{exact:true})).toBeVisible();
 await openPanel(page,"Conversation options");await button(page,"Manage followed discussions").click();
 await expect(page.getByText("1 new fictional responses",{exact:true}).filter({visible:true})).toBeVisible();
 await button(page,"Mark updates read").click();
 await expect(page.getByText("0 new fictional responses",{exact:true}).filter({visible:true})).toBeVisible();
 await button(page,"Unfollow discussion").click();
 await expect(page.getByText("No visible followed discussions.",{exact:true}).filter({visible:true})).toBeVisible();
});

test("gentle check-in is voluntary, navigates to reflection and clears on leaving or exiting demo",async({page})=>{
 await enter(page);
 await button(page,"More feelings").click();
 const feeling=page.getByRole("radio",{name:"A little overwhelmed",exact:true});
 await expect(feeling).not.toBeChecked();
 await feeling.click();
 await expect(feeling).toBeChecked();
 await expect(page.getByText("Check-in selected: A little overwhelmed",{exact:true})).toBeVisible();
 await button(page,"Clear check-in").click();
 await expect(feeling).not.toBeChecked();
 await feeling.click();
 await button(page,"Reflect in your journal").click();
 await expect(page.getByText("Your demo journal",{exact:true})).toBeVisible();
 await page.goBack();
 await expect(feeling).not.toBeChecked();
 await feeling.click();
 await button(page,"Manage your profile").click();await button(page,"Exit demo").click();
 await expect(button(page,"Enter your space")).toBeVisible();
 await button(page,"Enter your space").click();
 await button(page,"More feelings").click();
 await expect(feeling).not.toBeChecked();
});

test("unread practice messages and message moderation flow across routes",async({page})=>{
 await enter(page);
 await button(page,"Member messages").click();
 await openPanel(page,"Start a practice request");await button(page,"Request KindVoice").click();
 await button(page,"Open KindVoice conversation").click();
 await button(page,"Simulate member acceptance").click();
 await button(page,"Back to message inbox").click();
 await button(page,"Simulate new message from KindVoice").click();
 await expect(page.getByText("1 unread practice messages",{exact:true})).toBeVisible();
 await page.goBack();
 await button(page,"Activity and notifications").click();
 await page.getByRole("switch",{name:"Show messaging activity"}).click();
 await expect(page.getByText("0 pending incoming requests · 1 unread practice messages",{exact:true})).toBeVisible();
 await button(page,"Open message inbox").click();
 await button(page,"Open KindVoice conversation").click();
 await button(page,"Report practice message").click();
 await page.goBack();
 await expect(page.getByText("0 pending incoming requests · 0 unread practice messages",{exact:true})).toBeVisible();
 await button(page,"Response notifications and invitations").click();
 await openPanel(page,"Practice reports");await button(page,"Practice moderation review").click();
 await expect(page.getByText("Member message report",{exact:true})).toBeVisible();
 await button(page,"Review practice report").click();
 await page.getByRole("textbox",{name:"Fictional decision reason"}).fill("Fictional moderation reason");
 await button(page,"Simulate remove content").click();
 await page.goBack();
 await page.goBack();
 await button(page,"Open message inbox").click();
 await button(page,"Open KindVoice conversation").click();
 await expect(page.getByText("This practice message was removed.",{exact:true})).toBeVisible();
});

test("demo build exposes its revision and never contacts dummy backend",async({page})=>{
 const requests=[];page.on("request",r=>{if(r.url().includes("demo.invalid"))requests.push(r.url());});
 await enter(page);await button(page,"Manage your profile").click();await openPanel(page,"Help and support");await button(page,"Demo help and support").click();
 await expect(page.getByText("Demo build:",{exact:false})).toBeVisible();
 expect(requests).toEqual([]);
});

test("saved practice accounts retain independent profiles and journals and share community posts",async({page})=>{
 await page.setViewportSize({width:390,height:844});await enter(page);
 await button(page,"Manage your profile").click();
 await openPanel(page,"Edit profile");await page.getByLabel("Fictional display name",{exact:true}).fill("Fictional Alice");
 await button(page,"Save demo profile").click();
 await page.goto("/journal");await button(page,"Write a journal entry").click();
 await page.getByLabel("Entry title (optional)").fill("Alice practice journal");
 await page.getByLabel("Fictional journal entry").fill("Fictional private reflection");
 await button(page,"Save practice entry").click();
 await page.goto("/vent");await page.getByLabel("Post title (optional)").fill("Shared fictional post");
 await page.getByLabel("Write your thoughts").fill("A sample community post.");
 await openPanel(page,"Who can see this?");await page.getByRole("radio",{name:"Community",exact:true}).click();
 await openPanel(page,"Response preferences");await page.getByRole("checkbox",{name:"Support",exact:true}).click();
 await button(page,"Preview my post").click();await button(page,"Publish practice post").click();
 await page.goto("/profile");await openPanel(page,"Account settings");await button(page,"Create another practice account").click();
 await button(page,"Fill practice account details").click();await page.getByRole("checkbox").click();await button(page,"Submit registration").click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);
 await page.goto("/journal");await expect(page.getByText("Your entries (0)",{exact:true})).toBeVisible();
 await page.goto("/explore");await page.getByLabel("Search conversations").fill("Shared fictional post");
 await button(page,"Open conversation").click();await page.getByRole("radio",{name:"Support",exact:true}).click();
 await page.getByLabel("Write response").fill("Second account response");await button(page,"Send practice response").click();
 await page.goto("/profile");await openPanel(page,"Account settings");await button(page,"Switch practice account").click();await button(page,"Use member@example.test").click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);await page.reload();
 await page.goto("/profile");await openPanel(page,"Edit profile");await expect(page.getByLabel("Fictional display name",{exact:true})).toHaveValue("Fictional Alice");
 await page.goto("/journal");await expect(page.getByText("Alice practice journal",{exact:true})).toBeVisible();
 await page.goto("/explore");await page.getByLabel("Search conversations").fill("Shared fictional post");await button(page,"Respond").click();await expect(page.getByText("Second account response",{exact:true})).toBeVisible();
 await expect(page.getByRole("radio",{name:"Share perspective",exact:true})).toHaveCount(0);
 await button(page,"Reply to response").click();await page.getByLabel("Write a respectful reply").fill("Original author replies");await button(page,"Add reply").click();
 await expect(page.getByText("Original author replies",{exact:true})).toBeVisible();
 await page.goto("/profile");await openPanel(page,"Account settings");await button(page,"Switch practice account").click();await button(page,"Use member2@example.test").click();
 await page.goto("/explore");await page.getByLabel("Search conversations").fill("Shared fictional post");await button(page,"Open conversation").click();
 await button(page,"Reply to reply").click();await page.getByLabel("Write a respectful reply").fill("Second account replies again");await button(page,"Add reply").click();
 await page.reload();await expect(page.getByText("Second account replies again",{exact:true})).toBeVisible();
});


test("illustrated profile pictures replace stored stars and persist across accounts",async({page})=>{
 await page.setViewportSize({width:390,height:844});await enter(page);
 await expect(button(page,"Manage your profile").getByLabel("Avatar: Maya · Neutral",{exact:true})).toBeVisible();
 // Seed the exact old browser storage shape to reproduce an upgraded account.
 await page.evaluate(()=>{const key="vulnerable.demo.workspace.v1",w=JSON.parse(localStorage.getItem(key));w.accounts.find(a=>a.id===w.active).state.profile.avatar="★";localStorage.setItem(key,JSON.stringify(w));});
 await page.reload();await expect(button(page,"Manage your profile").getByLabel("Avatar: Maya · Neutral",{exact:true})).toBeVisible();
 await button(page,"Manage your profile").click();
 const header=page.getByTestId("own-profile-header");
 await expect(header.getByLabel("Avatar: Maya · Neutral",{exact:true})).toBeVisible();
 await expect(header.getByText("★",{exact:true})).toHaveCount(0);
 await openPanel(page,"Choose your avatar");
 await expect(page.getByRole("radio",{name:"Plum avatar accent",exact:true})).toBeChecked();
 await expect(page.getByRole("radio",{name:"Starlight",exact:true})).toHaveCount(0);
 await page.getByRole("radio",{name:"Ellis character",exact:true}).click();await page.getByRole("radio",{name:"Sad expression",exact:true}).click();
 await openPanel(page,"Edit profile");await page.getByLabel("Fictional display name",{exact:true}).fill("Fictional Nora");await page.getByLabel("Fictional username",{exact:true}).fill("nora_practice");
 await expect(header.getByText("Fictional Nora",{exact:true})).toBeVisible();await expect(header.getByText("@nora_practice",{exact:true})).toBeVisible();
 await expect(header.getByLabel("Avatar: Ellis · Sad",{exact:true})).toBeVisible();
 await button(page,"Save demo profile").click();await expect(page.getByText("Demo profile saved.",{exact:true})).toBeVisible();
 await page.reload();await openPanel(page,"Choose your avatar");await expect(page.getByRole("radio",{name:"Sad expression",exact:true})).toBeChecked();await expect(header.getByText("Fictional Nora",{exact:true})).toBeVisible();
 await openPanel(page,"Account settings");await button(page,"Create another practice account").click();await button(page,"Fill practice account details").click();await page.getByRole("checkbox").click();await button(page,"Submit registration").click();
 await button(page,"Manage your profile").click();await openPanel(page,"Choose your avatar");await expect(page.getByRole("radio",{name:"Jordan character",exact:true})).toBeChecked();await expect(page.getByRole("radio",{name:"Neutral expression",exact:true})).toBeChecked();
 await page.getByRole("radio",{name:"Happy expression",exact:true}).click();await button(page,"Save demo profile").click();await openPanel(page,"Account settings");await button(page,"Switch practice account").click();await button(page,"Use member@example.test").click();await button(page,"Manage your profile").click();await openPanel(page,"Choose your avatar");await expect(page.getByRole("radio",{name:"Sad expression",exact:true})).toBeChecked();await expect(header.getByLabel("Avatar: Ellis · Sad",{exact:true})).toBeVisible();
});

test("active navigation is distinct across five phone-sized tabs",async({page})=>{
 await page.setViewportSize({width:390,height:844});await enter(page);
 const tabs=[["Home","home"],["Explore","explore"],["Vent","vent"],["Journal","journal"],["Profile","profile"]];
 for(const [label,id] of tabs){
  await page.getByRole("tab",{name:new RegExp(label,"i")}).click();
  await expect(page.getByRole("tab",{name:new RegExp(label,"i")})).toHaveAttribute("aria-selected","true");
  const active=page.getByTestId("active-tab-"+id);
  await expect(active).toBeVisible();
  await expect(active).toHaveCSS("background-color",id==="home"?"rgb(73, 50, 108)":id==="explore"?"rgb(31, 104, 100)":id==="vent"?"rgb(137, 55, 91)":id==="journal"?"rgb(49, 99, 76)":"rgb(72, 71, 126)");
  // Navigation keeps two icon layers mounted for animation. Check the
  // effective opacity instead of incorrectly assuming invisible layers are absent.
  const effectiveOpacity=async locator=>locator.evaluate(el=>{let opacity=1;for(let node=el;node;node=node.parentElement)opacity*=Number(getComputedStyle(node).opacity);return opacity;});
  await expect.poll(()=>effectiveOpacity(active)).toBeGreaterThan(.95);
  for(const [otherLabel,other] of tabs.filter(([,other])=>other!==id)){
   await expect(page.getByRole("tab",{name:new RegExp(otherLabel,"i")})).toHaveAttribute("aria-selected","false");
   const hidden=page.getByTestId("active-tab-"+other);
   if(await hidden.count()) await expect.poll(()=>effectiveOpacity(hidden)).toBeLessThan(.05);
  }
 }
});

test("single Respond action opens the allowed choices and encourages honest respectful disagreement",async({page})=>{
 await enter(page);await page.goto("/explore");await page.getByLabel("Search conversations").fill("Learning to take things");
 await expect(button(page,"Comment with Give advice")).toHaveCount(0);
 await expect(button(page,"Comment with Share perspective")).toHaveCount(0);
 await button(page,"Respond").click();
 await page.getByRole("radio",{name:"Share perspective",exact:true}).click();
 await expect(page.getByRole("radio",{name:"Share perspective",exact:true})).toBeChecked();
 await expect(page.getByText("You don't have to agree.",{exact:false})).toBeVisible();
 await page.getByLabel("Write response").fill("I see this fictional situation differently.");
 await button(page,"Send practice response").click();
 await expect(page.getByText("I see this fictional situation differently.",{exact:true})).toBeVisible();
});

test("modernized demo keeps task actions visible and secondary controls collapsed at phone widths",async({page})=>{
 await page.setViewportSize({width:360,height:800});const crashes=[];page.on("pageerror",e=>crashes.push(e.message));await enter(page);
 await expect(page.getByText("Enter the community",{exact:true})).toBeVisible();
 await expect(button(page,"Practice account")).toHaveCount(0);
 await expect(button(page,"Respond")).toHaveCount(0);
 await button(page,"Share what is on your mind").click();
 await expect(page.getByLabel("Write your thoughts")).toBeVisible();
 await expect(button(page,"Response preferences")).toHaveAttribute("aria-expanded","false");
 await expect(page.getByRole("checkbox",{name:"Support",exact:true})).toHaveCount(0);
 await page.getByLabel("Write your thoughts").fill("Fictional compact composer");
 await openPanel(page,"Response preferences");await page.getByRole("checkbox",{name:"Support",exact:true}).click();
 await button(page,"Response preferences").click();
 await expect(page.getByRole("checkbox",{name:"Support",exact:true})).toHaveCount(0);
 await expect(button(page,"Response preferences")).toHaveAttribute("aria-expanded","false");
 await openPanel(page,"Response preferences");await expect(page.getByRole("checkbox",{name:"Support",exact:true})).toBeChecked();
 await expect(page.getByLabel("Write your thoughts")).toHaveValue("Fictional compact composer");
 for(const name of ["Explore","Journal","Profile","Home"]){
  await page.getByRole("tab",{name:new RegExp(name,"i")}).click();
  await expect(page.getByRole("tab",{name:new RegExp(name,"i")})).toHaveAttribute("aria-selected","true");
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth",360);
 }
 expect(crashes).toEqual([]);
});


 test("welcome leads to a personal home and a separate community destination",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/");
 await expect(page.getByTestId("welcome-screen")).toBeVisible();
 await expect(page.getByRole("tab",{name:"Home",exact:true})).not.toBeVisible();
 await expect(page.getByText("How’s your heart today?",{exact:true})).toHaveCount(0);
 await button(page,"Enter your space").click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);
 await expect(page.getByRole("tab",{name:"Home",exact:true})).toBeVisible();
 await expect(page.getByTestId("welcome-screen")).toHaveCount(0);
 await expect(page.getByText("Learning to take things one day at a time",{exact:true})).toHaveCount(0);
 await expect(button(page,"Exit demo")).toHaveCount(0);
 await button(page,"Explore conversations").click();
 await expect(page.getByTestId("explore-feed")).toBeVisible();
 await expect(page.getByTestId("explore-feed").getByText("Learning to take things one day at a time",{exact:true})).toBeVisible();
 await page.getByRole("tab",{name:"Home",exact:true}).click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);
 await expect(page.getByTestId("explore-feed")).not.toBeVisible();
 await button(page,"Manage your profile").click();
 await openPanel(page,"Account settings");
 await expect(button(page,"Switch practice account")).toBeVisible();
 await button(page,"Exit demo").click();
 await expect(page.getByTestId("welcome-screen")).toBeVisible();
 expect(await page.locator("body").evaluate(x=>x.scrollWidth)).toBe(390);
});


test("refined composer keeps preview within the phone viewport and preserves explicit privacy defaults",async({page})=>{
 await page.setViewportSize({width:360,height:640});await enter(page);
 await page.getByRole("tab",{name:"Vent",exact:true}).click();
 await expect(button(page,"Start a new post")).toHaveCount(0);
 await expect(button(page,"Preview my post")).toBeInViewport();
 await page.getByLabel("Write your thoughts").fill("Fictional preview for usability regression.");
 await button(page,"Preview my post").click();
 await expect(page.getByText("Limited audience: only you until a fictional invitation is accepted.",{exact:true})).toBeVisible();
 await expect(page.getByText("No responses requested",{exact:true})).toBeVisible();
 await button(page,"Go back and edit").click();
 await expect(page.getByLabel("Write your thoughts")).toHaveValue("Fictional preview for usability regression.");
});

test("empty journal and unsaved writing have clear guidance and a safe exit",async({page})=>{
 await enter(page);await page.getByRole("tab",{name:"Journal",exact:true}).click();
 await expect(page.getByText("Your first reflection starts here.",{exact:true})).toBeVisible();
 await expect(page.getByRole("checkbox",{name:"Favorites only",exact:true})).toHaveCount(0);
 await button(page,"Write a journal entry").click();
 await page.getByLabel("Fictional journal entry").fill("Fictional unsaved writing.");
 await button(page,"Close editor").click();
 await expect(page.getByText("Close without saving these changes?",{exact:true})).toBeVisible();
 await button(page,"Keep editing").click();
 await expect(page.getByLabel("Fictional journal entry")).toHaveValue("Fictional unsaved writing.");
 await button(page,"Save practice entry").click();
 await expect(page.getByText("Practice entry saved.",{exact:true})).toBeVisible();
 await expect(page.getByRole("checkbox",{name:"Favorites only",exact:true})).toBeVisible();
});

test("expressive illustrated avatars persist and anonymous posts never render the chosen portrait",async({page})=>{
 await page.setViewportSize({width:390,height:844});await enter(page);
 await button(page,"Manage your profile").click();
 await openPanel(page,"Choose your avatar");
 const studio=page.getByTestId("avatar-studio");
 for(const expression of ["Calm","Happy","Neutral","Angry","Frustrated","Annoyed","Sad","Upset","Exhausted","Worried","Confused","Confident"])await expect(studio.getByRole("radio",{name:expression+" expression",exact:true})).toBeVisible();
 await studio.getByRole("radio",{name:"Jordan character",exact:true}).click();
 await studio.getByRole("radio",{name:"Frustrated expression",exact:true}).click();
 await studio.getByRole("checkbox",{name:"Show my chosen avatar on identified posts and replies",exact:true}).click();
 await button(studio,"Save avatar").click();
 await expect(page.getByText("Avatar saved.",{exact:true})).toBeVisible();
 await page.reload();await openPanel(page,"Choose your avatar");
 await expect(studio.getByRole("radio",{name:"Jordan character",exact:true})).toBeChecked();
 await expect(studio.getByRole("radio",{name:"Frustrated expression",exact:true})).toBeChecked();
 await page.getByRole("tab",{name:"Vent",exact:true}).click();
 await page.getByLabel("Write your thoughts").fill("Fictional anonymous avatar privacy test");
 await openPanel(page,"Who can see this?");
 await page.getByRole("radio",{name:"Community",exact:true}).click();
 await button(page,"Preview my post").click();await button(page,"Publish practice post").click();
 await page.getByLabel("Search conversations").fill("Fictional anonymous avatar privacy test");
 const feed=page.getByTestId("explore-feed");
 await expect(feed.getByText("Fictional anonymous avatar privacy test",{exact:true})).toBeVisible();
 await expect(feed.getByLabel("Avatar: Jordan · Frustrated",{exact:true})).toHaveCount(0);
 await expect(feed.getByLabel("Generic avatar",{exact:true})).toBeVisible();
});


test("direct profile edits and fresh-start session reset preserve saved fictional accounts",async({page,browser})=>{
 await page.setViewportSize({width:390,height:844});
 await enter(page);
 await button(page,"Manage your profile").click();
 const header=page.getByTestId("own-profile-header");
 await button(header,"Edit name and profile").click();
 await expect(button(page,"Edit profile")).toHaveAttribute("aria-expanded","true");
 await page.getByLabel("Fictional display name",{exact:true}).fill("Fictional First");
 await button(page,"Save name and details").click();
 await expect(page.getByText("Demo profile saved.",{exact:true})).toBeVisible();
 await button(header,"Change profile picture").click();
 await expect(button(page,"Choose your avatar")).toHaveAttribute("aria-expanded","true");
 await page.getByRole("radio",{name:"Ellis character",exact:true}).click();
 await page.getByRole("radio",{name:"Angry expression",exact:true}).click();
 await button(page.getByTestId("avatar-studio"),"Save avatar").click();
 await expect(page.getByText("Avatar saved.",{exact:true})).toBeVisible();
 await page.reload();
 await expect(header.getByText("Fictional First",{exact:true})).toBeVisible();
 await expect(header.getByLabel("Avatar: Ellis · Angry",{exact:true})).toBeVisible();
 await button(header,"Reset demo session").click();
 await expect(page.getByText("Start a fresh demo profile.",{exact:false})).toBeVisible();
 await expect(button(page,"Skip to interactive demo")).toHaveCount(0);
 await expect(page.getByTestId("own-profile-header").filter({visible:true})).toHaveCount(0);
 await button(page,"Fill practice account details").click();
 await expect(page.getByLabel("Email address",{exact:true})).toHaveValue("member2@example.test");
 await page.getByRole("checkbox").click();
 await button(page,"Submit registration").click();
 await expect(page.getByTestId("personal-home").filter({visible:true})).toHaveCount(1);
 await button(page,"Manage your profile").click();
 await expect(header.getByText("Practice member 2",{exact:true})).toBeVisible();
 await expect(header.getByLabel("Avatar: Jordan · Neutral",{exact:true})).toBeVisible();
 await page.goto("/register?fresh=1");
 await expect(page.getByText("Start a fresh demo profile.",{exact:false})).toBeVisible();
 await expect(button(page,"Skip to interactive demo")).toHaveCount(0);
 await page.goto("/");
 await expect(page.getByTestId("welcome-screen")).toBeVisible();
 await button(page,"Already have an account? Sign in").click();
 await button(page,"Use member@example.test").click();
 await button(page,"Manage your profile").click();
 await expect(header.getByText("Fictional First",{exact:true})).toBeVisible();
 await expect(header.getByLabel("Avatar: Ellis · Angry",{exact:true})).toBeVisible();
 // The production share link carries no account identifier or browser data.
 const freshContext=await browser.newContext({viewport:{width:390,height:844}});
 try{
  const visitor=await freshContext.newPage();
  await visitor.goto(new URL("/register?fresh=1",page.url()).toString());
  await expect(visitor.getByText("Start a fresh demo profile.",{exact:false})).toBeVisible();
  await button(visitor,"Fill practice account details").click();
  await expect(visitor.getByLabel("Email address",{exact:true})).toHaveValue("member@example.test");
  await expect(visitor.getByText("Fictional First",{exact:true})).toHaveCount(0);
 }finally{await freshContext.close();}
});

test("home reset opens registration without reusing the current account",async({page})=>{
 await enter(page);
 await button(page,"Reset demo session").click();
 await expect(page.getByText("Start a fresh demo profile.",{exact:false})).toBeVisible();
 await page.reload();
 await expect(page.getByText("Start a fresh demo profile.",{exact:false})).toBeVisible();
 await page.goto("/");
 await expect(page.getByTestId("welcome-screen")).toBeVisible();
});


test("photo avatar preview is generated locally, saved privately, and removable",async({page})=>{
 await enter(page);await button(page,"Manage your profile").click();await openPanel(page,"Choose your avatar");
 const editor=page.getByTestId("photo-avatar-editor");
 await expect(button(editor,"Choose photo")).toBeVisible();
 // Draw a synthetic, non-identifying fixture entirely in the test browser.
 const fixture=await page.evaluate(()=>{const c=document.createElement("canvas");c.width=144;c.height=144;const x=c.getContext("2d");x.fillStyle="#D1D3F2";x.fillRect(0,0,144,144);x.fillStyle="#744432";x.beginPath();x.arc(72,70,42,0,Math.PI*2);x.fill();x.fillStyle="#222";x.fillRect(55,57,8,6);x.fillRect(81,57,8,6);return c.toDataURL("image/png").split(",")[1];});
 const unexpected=[];page.on("request",r=>{if(r.url().startsWith("http")&&r.method()!=="GET"&&r.method()!=="HEAD")unexpected.push(r.url());});
 await editor.locator("input[type=file]").setInputFiles({name:"synthetic.png",mimeType:"image/png",buffer:Buffer.from(fixture,"base64")});
 await expect(editor.getByLabel("Private photo portrait preview",{exact:true})).toBeVisible();
 await expect(editor.getByText("Not saved yet",{exact:true})).toBeVisible();
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem("vulnerable.demo.workspace.v1")).accounts[0].state.profile.photoAvatar);
 expect(before).toBeUndefined();
 await editor.getByRole("radio",{name:"Graphic illustration",exact:true}).click();
 await expect(button(editor,"Save private photo avatar")).toBeVisible();
 await button(editor,"Save private photo avatar").click();
 await expect(editor.getByText("Photo avatar saved privately on this browser.",{exact:true})).toBeVisible();
 await expect(page.getByTestId("own-profile-header").getByLabel("Private photo avatar",{exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByTestId("own-profile-header").getByLabel("Private photo avatar",{exact:true})).toBeVisible();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("vulnerable.demo.workspace.v1")).accounts[0].state.profile.photoAvatar);
 expect(saved).toMatch(/^data:image\/jpeg;base64,\/9j\//);expect(saved.length).toBeLessThan(64024);
 await page.goto("/");await expect(button(page,"Manage your profile").getByLabel("Private photo avatar",{exact:true})).toBeVisible();
 await button(page,"Manage your profile").click();await openPanel(page,"Choose your avatar");
 await button(editor,"Remove private photo avatar").click();await expect(page.getByTestId("own-profile-header").getByLabel("Avatar: Maya · Neutral",{exact:true})).toBeVisible();
 await page.reload();
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem("vulnerable.demo.workspace.v1")).accounts[0].state.profile.photoAvatar);
 expect(after).toBeUndefined();expect(unexpected).toEqual([]);
});


test("both portrait styles and frame choices persist without exposing private photos",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await enter(page);await button(page,"Manage your profile").click();await openPanel(page,"Choose your avatar");
 const studio=page.getByTestId("avatar-studio");
 await expect(studio.getByRole("radio",{name:"Signature Realistic",exact:true})).toBeChecked();
 await studio.getByRole("radio",{name:"Vibrant Illustrated",exact:true}).click();
 await studio.getByRole("radio",{name:"Jordan character",exact:true}).click();
 await studio.getByRole("radio",{name:"Exhausted expression",exact:true}).click();
 await studio.getByRole("radio",{name:"Bold rim",exact:true}).click();
 await button(studio,"Save avatar").click();
 await expect(page.getByText("Avatar saved.",{exact:true})).toBeVisible();
 await page.reload();await openPanel(page,"Choose your avatar");
 await expect(studio.getByRole("radio",{name:"Vibrant Illustrated",exact:true})).toBeChecked();
 await expect(studio.getByRole("radio",{name:"Exhausted expression",exact:true})).toBeChecked();
 await expect(studio.getByRole("radio",{name:"Bold rim",exact:true})).toBeChecked();
 await expect(page.getByTestId("photo-avatar-editor").getByText("AI photo-to-avatar generation is not connected in this practice demo.",{exact:false})).toBeVisible();
});
