import test from "node:test";
import assert from "node:assert/strict";
import {applyWorkspaceAction,closeAccount,createWorkspace,openAccount,parseWorkspace,projectWorkspace,suggestedEmail,type DemoWorkspace} from "../src/demo/workspace";
import {canRead,demoUnreadMessages,emptyDraft,visiblePosts,type AccountMember,type Action} from "../src/demo/domain";
const alice="alice@example.test",bob="bob@example.test";
function register(w:DemoWorkspace,email:string){const r=openAccount(w,email,"register");assert.equal(r.error,"");return r.workspace;}
function sign(w:DemoWorkspace,email:string){const r=openAccount(closeAccount(w),email,"sign-in");assert.equal(r.error,"");return r.workspace;}
function act(w:DemoWorkspace,a:Action){return applyWorkspaceAction(w,a);}
const post=(title:string,audience:"limited"|"community"="community"):Action=>({kind:"post",id:null,publish:true,draft:{...emptyDraft,title,body:"Fictional content",audience,allowed:["support"]}});
test("five persistent fictional accounts, duplicate registration and unknown login validation",()=>{
 let w=createWorkspace();for(const name of ["one","two","three","four","five"])w=register(w,name+"@example.test");
 assert.equal(w.accounts.length,5);assert.ok(openAccount(w,"one@example.test","register").error);assert.ok(openAccount(w,"unknown@example.test","sign-in").error);assert.ok(openAccount(w,"real@gmail.com","register").error);
 w=parseWorkspace(JSON.stringify(closeAccount(w)))!;assert.equal(w.active,null);w=sign(w,"three@example.test");assert.equal(w.active,"account-3");assert.equal(suggestedEmail(w),"member@example.test");
});
test("shared posts and responses, isolated journal/profile/draft, persistence after reload",()=>{
 let w=register(createWorkspace(),alice);w=act(w,{kind:"profile",profile:{...projectWorkspace(w).profile,displayName:"Alice fictional"}});
 w=act(w,{kind:"journal",entry:{id:"journal-a",title:"Alice's journal",body:"Fictional journal",status:"saved",favorite:false,category:"Reflection"}});
 w=act(w,{kind:"post",id:null,publish:false,draft:{...emptyDraft,title:"Alice draft",body:"Draft only"}});
 w=act(w,post("Alice public"));const id=projectWorkspace(w).posts.find(p=>p.title==="Alice public")!.id;
 w=register(w,bob);let b=projectWorkspace(w);assert.equal(b.journal.length,0);assert.notEqual(b.profile.displayName,"Alice fictional");assert.equal(b.posts.some(p=>p.title==="Alice draft"),false);assert.equal(visiblePosts(b).some(p=>p.id===id),true);
 w=act(w,{kind:"reply",postId:id,body:"Bob support",type:"support",mode:"anonymous",parentId:null});w=parseWorkspace(JSON.stringify(w))!;
 w=sign(w,alice);let a=projectWorkspace(w);assert.equal(a.journal[0].title,"Alice's journal");assert.equal(a.profile.displayName,"Alice fictional");assert.equal(a.posts.find(p=>p.id===id)!.replies[0].body,"Bob support");assert.equal(a.notices.length,1);assert.equal(a.posts.find(p=>p.title==="Alice draft")?.author,"self");
});
test("limited invitations require real practice peer consent and block revokes access",()=>{
 let w=register(register(createWorkspace(),alice),bob);w=sign(w,alice);w=act(w,post("Only invited","limited"));const id=projectWorkspace(w).posts.find(p=>p.title==="Only invited")!.id;
 w=act(w,{kind:"invite",postId:id,member:"account-2"});const inv=projectWorkspace(w).invites.find(i=>i.postId===id)!;
 assert.equal(act(w,{kind:"decide",id:inv.id,status:"accepted"}),w);
 w=sign(w,bob);let b=projectWorkspace(w);assert.equal(canRead(b,b.posts.find(p=>p.id===id)!),false);w=act(w,{kind:"decide",id:inv.id,status:"accepted"});b=projectWorkspace(w);assert.equal(canRead(b,b.posts.find(p=>p.id===id)!),true);
 w=sign(w,alice);w=act(w,{kind:"safety",member:"account-2",mode:"block"});w=sign(w,bob);b=projectWorkspace(w);assert.equal(canRead(b,b.posts.find(p=>p.id===id)!),false);
});
test("cross-account consent, actual messages and read state",()=>{
 let w=register(register(createWorkspace(),alice),bob);w=act(w,{kind:"messageOpt",value:true});w=sign(w,alice);
 w=act(w,{kind:"messageRequest",member:"account-2",incoming:false});
 assert.equal(act(w,{kind:"messageDecision",member:"account-2",decision:"accepted"}),w);
 w=sign(w,bob);assert.equal(projectWorkspace(w).messageThreads[0].incoming,true);w=act(w,{kind:"messageDecision",member:"account-1",decision:"accepted"});
 w=sign(w,alice);w=act(w,{kind:"messageSend",member:"account-2",body:"Hello Bob"});w=sign(w,bob);
 assert.equal(demoUnreadMessages(projectWorkspace(w)),1);assert.equal(projectWorkspace(w).messageThreads[0].messages[0].body,"Hello Bob");
 w=act(w,{kind:"messageRead",member:"account-1"});assert.equal(demoUnreadMessages(projectWorkspace(w)),0);
 w=act(w,{kind:"messageSend",member:"account-1",body:"Hello Alice"});w=sign(w,alice);assert.equal(demoUnreadMessages(projectWorkspace(w)),1);
 w=act(w,{kind:"safety",member:"account-2",mode:"block"});w=sign(w,bob);assert.equal(projectWorkspace(w).messageThreads[0].status,"closed");
});
test("approved fictional provider appears to another account and receives its inquiry",()=>{
 let w=register(register(createWorkspace(),alice),bob);w=act(w,{kind:"application",application:{name:"Fictional provider",category:"peer",focus:"Example",location:"Sample",credential:"Sample",accepting:true}});w=act(w,{kind:"applicationReview",decision:"approved",note:"Practice approval"});
 w=sign(w,alice);const provider=projectWorkspace(w).peerProviders[0];assert.ok(provider);w=act(w,{kind:"inquiry",id:provider.id});assert.equal(act(w,{kind:"inquiryDecision",id:provider.id,decision:"accepted"}),w);
 w=sign(w,bob);assert.equal(projectWorkspace(w).providerInbox[0].status,"pending");w=act(w,{kind:"providerReply",member:"account-1",decision:"accepted"});w=sign(w,alice);assert.equal(projectWorkspace(w).inquiryDetails[provider.id].status,"accepted");
});

test("nested practice conversations persist across accounts and notify the directly replied-to account",()=>{
 let w=register(createWorkspace(),alice);w=act(w,post("Alice opens conversation"));const postId=projectWorkspace(w).posts.find(p=>p.title==="Alice opens conversation")!.id;
 const send={kind:"reply",postId,type:"support",body:"Fictional reply",mode:"anonymous",parentId:null} as const;
 w=register(w,bob);w=act(w,send);const root=projectWorkspace(w).posts.find(p=>p.id===postId)!.replies[0].id;
 w=sign(w,alice);assert.equal(projectWorkspace(w).notices.length,1);
 w=act(w,{...send,parentId:root,body:"Alice responds"});
 const child=projectWorkspace(w).posts.find(p=>p.id===postId)!.replies[1].id;
 w=sign(w,bob);assert.equal(projectWorkspace(w).notices.length,1);
 w=act(w,{...send,parentId:child,body:"Bob continues"});
 w=parseWorkspace(JSON.stringify(w))!;
 w=sign(w,alice);const state=projectWorkspace(w),replies=state.posts.find(p=>p.id===postId)!.replies;
 assert.equal(replies.length,3);assert.equal(replies[2].body,"Bob continues");assert.equal(replies[2].parentId,child);assert.equal(state.notices.length,2);
});
