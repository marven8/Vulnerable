import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
test.skip(process.env.CONNECTED_TEST!=="1","Requires a disposable local Supabase stack and email catcher");
const inbox="http://127.0.0.1:54324";
const localVerify="http://127.0.0.1:54321/auth/v1/verify";
async function verificationLink(request,email,pattern){
 const end=Date.now()+30000;
 while(Date.now()<end){
  // CLI versions ship either Mailpit or Inbucket. Neither sends external mail.
  const mailpit=await request.get(inbox+"/api/v1/messages").catch(()=>null);
  let body="";
  if(mailpit?.ok()){
   const data=await mailpit.json().catch(()=>null);
   const message=data?.messages?.find(m=>pattern.test(m.Subject??"")&&m.To?.some(t=>t.Address===email));
   if(message){const full=await request.get(inbox+"/api/v1/message/"+encodeURIComponent(message.ID));if(full.ok()){const m=await full.json();body=(m.HTML??"")+" "+(m.Text??"");}}
  }
  if(!body){
   const mailbox=inbox+"/api/v1/mailbox/"+encodeURIComponent(email.split("@")[0]);
   const list=await request.get(mailbox).catch(()=>null);
   if(list?.ok()){
    const rows=await list.json().catch(()=>null);const match=Array.isArray(rows)?rows.find(m=>pattern.test(m.subject??"")):null;
    if(match){const full=await request.get(mailbox+"/"+encodeURIComponent(match.id));if(full.ok()){const m=await full.json();body=(m.body?.html??"")+" "+(m.body?.text??"");}}
   }
  }
  const urls=body.match(/https?:\/\/[^\s"'<>]+/g)??[];
  for(const text of urls){
   const candidate=text.replaceAll("&amp;","&");
   try{const u=new URL(candidate);if(u.origin+u.pathname===localVerify)return candidate;}catch{}
  }
  await new Promise(r=>setTimeout(r,1000));
 }
 throw new Error("Expected local verification email/link not found.");
}

async function assertLoadFailureAndRetry(page,{rpc,error,empty,retry,open}){
 const pattern="**/rest/v1/rpc/"+rpc;
 let attempts=0;
 await page.route(pattern,async route=>{
  if(++attempts===1)await route.fulfill({status:500,contentType:"application/json",body:JSON.stringify({message:"Synthetic list failure"})});
  else await route.continue();
 });
 try{
  await open();
  await expect(page.getByText(error,{exact:true})).toBeVisible({timeout:15000});
  await expect(page.getByText(empty,{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:retry,exact:true}).click();
  await expect(page.getByText(empty,{exact:true})).toBeVisible({timeout:15000});
  await expect(page.getByText(error,{exact:true})).toHaveCount(0);
  expect(attempts).toBeGreaterThanOrEqual(2);
 }finally{await page.unroute(pattern);}
}

test("real disposable auth, email verification, session, profile, publication, provider submission and password recovery",async({page,request,browser})=>{
 test.setTimeout(180000);
 const prefix="vuln"+Date.now(),email=prefix+"@example.com",password="Fixture-only passphrase 123",replacement="New fixture-only passphrase 456";
 const crashes=[];page.on("pageerror",e=>crashes.push(e.message));
 await page.goto("/register");
 await page.getByPlaceholder("you@example.com").fill(email);
 await page.getByPlaceholder("At least 12 characters").fill(password);
 await page.getByPlaceholder("Enter your password again").fill(password);
 await page.getByRole("checkbox").click();
 await page.getByRole("button",{name:"Submit registration"}).click();
 await expect(page.getByText("Check your email",{exact:true})).toBeVisible({timeout:20000});
 await page.goto(await verificationLink(request,email,/confirm|verify/i));
 await expect(page.getByText("Come as you are.",{exact:true})).toBeVisible({timeout:20000});
 await page.getByRole("button",{name:"Manage your profile",exact:true}).click();
 await expect(page.getByRole("button",{name:"Sign out",exact:true})).toBeVisible();
 await page.getByPlaceholder("e.g. river_1").fill(prefix);
 await page.getByPlaceholder("Name you want people to see").fill("Fixture member");
 await page.getByRole("button",{name:/Create profile|Save changes/}).click();
 await expect(page.getByText("Profile saved.",{exact:true})).toBeVisible({timeout:15000});
 await page.getByRole("button",{name:"Preview saved public profile"}).click();
 await expect(page.getByText("This profile is hidden by its visibility setting, or has not been created.",{exact:true})).toBeVisible();
 await page.goto("/");
 await page.getByRole("button",{name:"Manage your profile",exact:true}).click();
 await expect(page.getByPlaceholder("e.g. river_1")).toHaveValue(prefix);
 await page.goto("/");
 await page.getByRole("button",{name:"Share what is on your mind",exact:true}).click();
 const privateBody="Synthetic limited post "+prefix;
 await page.getByLabel("Post title (optional)").fill("Fixture draft title");
 await page.getByLabel("Write your thoughts").fill(privateBody);
 await page.getByRole("checkbox",{name:"Support",exact:true}).click();
 // Simulate a response lost only after the actual local backend has committed.
 const replayRequests=[];
 await page.route("**/rest/v1/rpc/apply_member_mutation",async route=>{
  const payload=route.request().postDataJSON();
  if(payload.p_operation!=="save_draft"&&payload.p_operation!=="publish_post"){await route.continue();return;}
  const attempts=replayRequests.filter(x=>x.operation===payload.p_operation);
  replayRequests.push({operation:payload.p_operation,id:payload.p_request});
  if(!attempts.length){
   const real=await route.fetch();expect(real.ok()).toBeTruthy();
   await route.fulfill({status:500,contentType:"application/json",body:JSON.stringify({message:"Synthetic acknowledgment lost"})});
  }else await route.continue();
 });
 await page.getByRole("button",{name:"Save post draft",exact:true}).click();
 await expect(page.getByText(/Could not confirm draft save/)).toBeVisible({timeout:15000});
 await page.getByRole("button",{name:"Save post draft",exact:true}).click();
 await expect(page.getByText("Draft saved to your account.",{exact:true})).toBeVisible({timeout:15000});
 expect(replayRequests.filter(x=>x.operation==="save_draft")).toHaveLength(2);
 expect(replayRequests[0].id).toBe(replayRequests[1].id);
 await expect(page.getByRole("button",{name:"Resume saved draft",exact:true})).toHaveCount(1);
 await page.reload();
 await page.getByRole("button",{name:"Resume saved draft",exact:true}).click();
 await expect(page.getByRole("textbox",{name:"Post title (optional)",exact:true})).toHaveValue("Fixture draft title");
 await expect(page.getByRole("textbox",{name:"Write your thoughts",exact:true})).toHaveValue(privateBody);
 await page.getByRole("button",{name:"Continue to publish"}).click();
 await page.getByRole("button",{name:"Publish",exact:true}).click();
 await expect(page.getByText(/Could not confirm publication/)).toBeVisible({timeout:15000});
 await page.getByRole("button",{name:"Continue to publish"}).click();
 await page.getByRole("button",{name:"Publish",exact:true}).click();
 await expect(page.getByRole("button",{name:"Edit post",exact:true})).toBeVisible({timeout:15000});
 const publishAttempts=replayRequests.filter(x=>x.operation==="publish_post");
 expect(publishAttempts).toHaveLength(2);
 expect(publishAttempts[0].id).toBe(publishAttempts[1].id);
 await page.unroute("**/rest/v1/rpc/apply_member_mutation");
 await expect(page.getByText(privateBody,{exact:true}).filter({visible:true})).toBeVisible();
 await expect(page.getByText("Anonymous · You",{exact:true}).filter({visible:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Follow discussion",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Edit post",exact:true}).click();
 await page.getByLabel("Edit post title").fill("Updated fixture title");
 await page.getByRole("button",{name:"Save post changes",exact:true}).click();
 await expect(page.getByText("Updated fixture title",{exact:true})).toBeVisible({timeout:15000});
 await page.getByRole("button",{name:"Support",exact:true}).click();
 await page.getByRole("textbox",{name:"Write response",exact:true}).fill("Synthetic root response");
 // Capture the authenticated local request to create additional synthetic fixtures.
 const capture=page.waitForRequest(req=>req.method()==="POST"&&new URL(req.url()).pathname==="/rest/v1/rpc/apply_member_mutation"&&req.postDataJSON()?.p_operation==="publish_response");
 await page.getByRole("button",{name:"Send response",exact:true}).click();
 const captured=await capture;
 const url=captured.url();
 if(new URL(url).origin!=="http://127.0.0.1:54321")throw new Error("Collection fixture requires local Supabase");
 const {authorization,apikey}=await captured.allHeaders();
 if(!authorization||!apikey)throw new Error("Missing local fixture authorization");
 let responseFixture={url,payload:captured.postDataJSON(),headers:{authorization,apikey}};
 await expect(page.getByText("Synthetic root response",{exact:true})).toBeVisible({timeout:15000});
 await page.getByRole("button",{name:"Reply to response",exact:true}).click();
 await page.getByRole("textbox",{name:"Write response",exact:true}).fill("Synthetic nested response");
 await page.getByRole("button",{name:"Send reply",exact:true}).click();
 await expect(page.getByText("Synthetic nested response",{exact:true})).toBeVisible({timeout:15000});
 // Real second page with a one-time network fault. Earlier content stays visible.
 for(let start=0;start<26;start+=5){
  const results=await Promise.all(Array.from({length:Math.min(5,26-start)},(_,i)=>request.post(responseFixture.url,{headers:responseFixture.headers,data:{...responseFixture.payload,p_request:randomUUID(),p_payload:{...responseFixture.payload.p_payload,body:"Synthetic page response "+(start+i)}}})));
  for(const result of results)expect(result.ok()).toBeTruthy();
 }
 responseFixture=undefined;
 await page.getByRole("button",{name:"Refresh conversation",exact:true}).click();
 await expect(page.getByRole("button",{name:"Load older responses",exact:true})).toBeVisible({timeout:15000});
 await expect(page.getByText("Synthetic root response",{exact:true})).toHaveCount(0);
 let olderFailures=0;
 await page.route("**/rest/v1/rpc/list_community_response_page",async route=>{
  const payload=route.request().postDataJSON();
  if(payload.p_before_at&&!payload.p_parent&&olderFailures++===0)await route.fulfill({status:500,contentType:"application/json",body:JSON.stringify({message:"Synthetic collection failure"})});
  else await route.continue();
 });
 await page.getByRole("button",{name:"Load older responses",exact:true}).click();
 await expect(page.getByText("Previously loaded items are still available.",{exact:false})).toBeVisible();
 await expect(page.getByText("Synthetic page response 25",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Retry load older responses",exact:true}).click();
 await expect(page.getByText("Synthetic root response",{exact:true})).toBeVisible({timeout:15000});
 await expect(page.getByText("Synthetic nested response",{exact:true})).toBeVisible();
 await page.unroute("**/rest/v1/rpc/list_community_response_page");
 const privateUrl=page.url();
 const guest=await browser.newPage();
 try{await guest.goto(privateUrl);await expect(guest.getByText("This conversation is unavailable.",{exact:true})).toBeVisible({timeout:15000});await expect(guest.getByText(privateBody,{exact:true})).toHaveCount(0);}finally{await guest.close();}
 // A failed feed request must have an actionable retry, not a false empty state.
 let feedAttempts=0;
 await page.route("**/rest/v1/rpc/search_community_posts_page",async route=>{
  if(++feedAttempts===1)await route.fulfill({status:500,contentType:"application/json",body:JSON.stringify({message:"Synthetic feed failure"})});
  else await route.continue();
 });
 await page.goto("/");
 await page.getByRole("button",{name:"Explore conversations",exact:true}).click();
 await expect(page.getByRole("button",{name:"Try again",exact:true})).toBeVisible({timeout:15000});
 await page.getByRole("button",{name:"Try again",exact:true}).click();
 await expect(page.getByText("Updated fixture title",{exact:true})).toBeVisible({timeout:15000});
 expect(feedAttempts).toBeGreaterThanOrEqual(2);
 await page.unroute("**/rest/v1/rpc/search_community_posts_page");
 await page.goto("/provider-application");
 await page.getByLabel("Public professional name").fill("Fixture coach");
 await page.getByRole("radio",{name:"Coaches and personal development"}).click();
 await page.getByLabel("Support focus").fill("Synthetic test support");
 await page.getByLabel("General service location or online").fill("Online");
 await page.getByLabel("Private credential reference").fill("Synthetic review reference");
 await page.getByRole("button",{name:"Submit for review"}).click();
 await expect(page.getByText("Status: pending",{exact:true})).toBeVisible({timeout:15000});
 await assertLoadFailureAndRetry(page,{rpc:"list_verified_providers_page",error:"Could not load providers. Check your connection and try again.",empty:"No currently verified providers match these filters.",retry:"Retry provider search",open:()=>page.goto("/providers")});
 // Network-isolated browser fixture: the SQL acceptance suite independently asserts real database traversal/permissions.
 const directoryRows=Array.from({length:28},(_,i)=>({id:randomUUID(),category:"peer",displayName:"Synthetic listing "+String(i).padStart(2,"0"),focus:"Test focus",location:"Online",acceptingNew:true,allowsRequests:false,contactUrl:null,verifiedUntil:"2027-12-01T00:00:00Z",saved:i===0}));
 let directoryFaults=0;
 await page.route("**/rest/v1/rpc/list_verified_providers_page",async route=>{
  const args=route.request().postDataJSON();
  expect(args.p_expected_actor).toBeTruthy();
  if(args.p_after_id&&directoryFaults++===0)return route.fulfill({status:500,contentType:"application/json",body:JSON.stringify({message:"Synthetic page error"})});
  const rows=args.p_saved_only?directoryRows.slice(0,1):args.p_after_id?directoryRows.slice(25):directoryRows.slice(0,26);
  return route.fulfill({json:rows});
 });
 await page.reload();
 await expect(page.getByText("Synthetic listing 00",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Load more providers",exact:true}).click();
 await expect(page.getByText("Previously loaded items are still available.",{exact:false})).toBeVisible();
 await expect(page.getByText("Synthetic listing 00",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Retry load more providers",exact:true}).click();
 await expect(page.getByText("Synthetic listing 27",{exact:true})).toBeVisible();
 await page.getByRole("switch",{name:"Saved providers only"}).click();
 await expect(page.getByText("Synthetic listing 27",{exact:true})).toHaveCount(0);
 await expect(page.getByText("Synthetic listing 00",{exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Load more providers",exact:true})).toHaveCount(0);
 await page.unroute("**/rest/v1/rpc/list_verified_providers_page");
 await page.goto("/activity");
 const messageActivity=page.getByRole("switch",{name:"Show messaging activity"});
 await expect(messageActivity).toBeVisible({timeout:15000});
 await expect(messageActivity).not.toBeChecked();
 await messageActivity.click();
 await expect(page.getByText("0 pending incoming requests · 0 unread messages",{exact:true})).toBeVisible({timeout:15000});
 await page.getByRole("switch",{name:"Show support request activity"}).click();
 await expect(page.getByText("0 active support requests (pending or acknowledged)",{exact:true})).toBeVisible({timeout:15000});
 await page.reload();
 await expect(page.getByRole("switch",{name:"Show messaging activity"})).toBeChecked({timeout:15000});
 await expect(page.getByRole("switch",{name:"Show support request activity"})).toBeChecked({timeout:15000});
 await assertLoadFailureAndRetry(page,{rpc:"list_provider_support_requests_page",error:"The support request could not be completed. Try again.",empty:"No visible requests.",retry:"Try again",open:()=>page.getByRole("button",{name:"Open support requests",exact:true}).click()});
 await assertLoadFailureAndRetry(page,{rpc:"list_followed_discussions",error:"Could not load followed discussions. Check your connection and try again.",empty:"No visible followed discussions.",retry:"Refresh discussions",open:()=>page.goto("/followed-discussions")});
 await assertLoadFailureAndRetry(page,{rpc:"list_member_message_threads_page",error:"Message request could not be completed. Try again.",empty:"No visible conversations.",retry:"Try again",open:()=>page.goto("/messages")});
 await page.goto("/staff-review");
 await expect(page.getByText("Only authorized staff accounts may access review queues.",{exact:true})).toBeVisible();
 // Synthetic staff network responses test the connected UI independently of the SQL role checks.
 const staffFixture=Array.from({length:28},(_,i)=>({id:randomUUID(),reason:"other",createdAt:"2026-12-01T00:00:00Z",updatedAt:"2026-12-01T00:00:00Z",kind:"post",body:"Synthetic report "+i,publicLabel:"Fixture label",displayName:"Synthetic applicant "+i,category:"peer",focus:"Fixture focus",location:"Online",credentialReference:"Test reference",status:"pending",verifiedUntil:null,acceptingNew:true,contactUrl:null}));
 const staffPatterns=["get_platform_capabilities","list_provider_review_queue_page","list_moderation_queue_page","list_member_message_reports_page"];
 let communityFault=0;
 await page.route("**/rest/v1/rpc/get_platform_capabilities",route=>route.fulfill({json:{moderator:true,providerReviewer:true}}));
 for(const rpc of staffPatterns.slice(1))await page.route("**/rest/v1/rpc/"+rpc,async route=>{
  const args=route.request().postDataJSON();expect(args.p_expected_actor).toBeTruthy();
  if(args.p_after_id&&rpc==="list_moderation_queue_page"&&communityFault++===0)return route.fulfill({status:500,contentType:"application/json",body:JSON.stringify({message:"Synthetic queue error"})});
  if(args.p_after_id&&rpc==="list_member_message_reports_page")return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({message:"Staff access required"})});
  return route.fulfill({json:args.p_after_id?staffFixture.slice(25):staffFixture.slice(0,26)});
 });
 await page.reload();
 await page.getByRole("button",{name:"Load more applications",exact:true}).click();
 await expect(page.getByText("Synthetic applicant 27 · pending",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Load more community reports",exact:true}).click();
 await expect(page.getByText("Previously loaded items are still available.",{exact:false})).toBeVisible();
 await page.getByRole("button",{name:"Retry load more community reports",exact:true}).click();
 await expect(page.getByText("Synthetic report 27",{exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Load more message reports",exact:true}).click();
 await expect(page.getByText("Staff access changed. Refresh your permissions before continuing.",{exact:true})).toBeVisible();
 await expect(page.getByText("Synthetic applicant 27 · pending",{exact:true})).toHaveCount(0);
 for(const rpc of staffPatterns)await page.unroute("**/rest/v1/rpc/"+rpc);

 await page.goto("/");
 await page.getByRole("button",{name:"Manage your profile",exact:true}).click();
 await page.getByRole("button",{name:"Sign out",exact:true}).click();
 await expect(page.getByRole("button",{name:"Create your account",exact:true})).toBeVisible({timeout:15000});
 await expect(page).toHaveURL(/\/$/);
 await page.goto("/forgot-password");
 await page.getByPlaceholder("you@example.com").fill(email);
 await page.getByText("Send reset link",{exact:true}).click();
 await expect(page.getByText("If an account matches that address",{exact:false})).toBeVisible({timeout:15000});
 await page.goto(await verificationLink(request,email,/reset|recovery/i));
 await expect(page.getByText("Choose a new password",{exact:true}).last()).toBeVisible({timeout:20000});
 await page.getByPlaceholder("New password",{exact:true}).fill(replacement);
 await page.getByPlaceholder("Confirm new password").fill(replacement);
 await page.getByText("Update password",{exact:true}).click();
 await expect(page.getByText("Password updated",{exact:true})).toBeVisible({timeout:15000});
 await page.goto("/");
 await page.getByRole("button",{name:"Manage your profile",exact:true}).click();
 await page.getByRole("button",{name:"Sign out",exact:true}).click();
 await expect(page.getByRole("button",{name:"Create your account",exact:true})).toBeVisible({timeout:15000});
 await expect(page).toHaveURL(/\/$/);
 await page.goto("/sign-in");
 await page.getByPlaceholder("you@example.com").fill(email);
 await page.getByPlaceholder("Your password").fill(replacement);
 await page.getByText("Sign in",{exact:true}).last().click();
 await expect(page.getByText("Come as you are.",{exact:true})).toBeVisible({timeout:15000});
 expect(crashes).toEqual([]);
});

