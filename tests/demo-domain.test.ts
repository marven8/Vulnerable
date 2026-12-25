import test from "node:test";
import assert from "node:assert/strict";
import {canRead, createDemoState, demoCredentialsValid, demoReducer, emptyDraft, visiblePosts, visibleReplies, type DemoState, type Draft} from "../src/demo/domain";
const base:Draft={...emptyDraft,title:"Practice title",body:"Fictional text",topic:"Personal growth",allowed:["support"]};
const publish=(s:DemoState,d:Draft=base)=>demoReducer(s,{kind:"post",id:null,draft:d,publish:true});
const own=(s:DemoState)=>s.posts.find(p=>p.author==="self")!;
test("practice account never accepts real addresses or arbitrary passwords",()=>{
 assert.equal(demoCredentialsValid("member@example.test","Practice-only-123"),true);
 assert.equal(demoCredentialsValid("person@real.com","Practice-only-123"),false);
 assert.equal(demoCredentialsValid("member@example.test","other"),false);
});
test("seeded topic and text search exclude invitation-only content",()=>{
 const s=createDemoState();assert.equal(visiblePosts(s).length,3);
 assert.equal(visiblePosts(s,"self","Personal growth","learning").length,1);
 assert.equal(visiblePosts(s,"guest",null,"limited").length,0);
});
test("draft, publish, immutable privacy settings, ownership, removal",()=>{
 let s=demoReducer(createDemoState(),{kind:"post",id:null,draft:base,publish:false});let p=own(s);
 assert.equal(p.status,"draft");assert.equal(canRead(s,p),false);
 s=demoReducer(s,{kind:"post",id:p.id,draft:{...base,mode:"pseudonymous"},publish:true});p=own(s);
 assert.equal(p.status,"published");assert.equal(p.label,"demo_member");
 s=demoReducer(s,{kind:"post",id:p.id,draft:{...base,title:"Edited",mode:"personal",audience:"community",allowed:["advice"]},publish:true});p=own(s);
 assert.equal(p.title,"Edited");assert.equal(p.audience,"limited");assert.equal(p.label,"demo_member");assert.deepEqual(p.allowed,["support"]);
 s=demoReducer(s,{kind:"post",id:"sample-1",draft:base,publish:true});assert.notEqual(s.posts.find(p=>p.id==="sample-1")?.title,base.title);
 s=demoReducer(s,{kind:"removePost",id:p.id});assert.equal(canRead(s,own(s)),false);assert.equal(own(s).body,"");assert.equal(own(s).title,"");assert.equal(own(s).replies.length,0);
});
test("limited access needs acceptance, revocation and block remove access",()=>{
 let s=publish(createDemoState());const p=own(s);assert.equal(canRead(s,p,"hope"),false);assert.equal(canRead(s,p,"guest"),false);
 s=demoReducer(s,{kind:"invite",postId:p.id,member:"hope"});const invite=s.invites.find(i=>i.postId===p.id)!;
 assert.equal(canRead(s,p,"hope"),false);
 s=demoReducer(s,{kind:"decide",id:invite.id,status:"accepted"});assert.equal(canRead(s,p,"hope"),true);
 s=demoReducer(s,{kind:"safety",member:"hope",mode:"block"});assert.equal(canRead(s,p,"hope"),false);
 s=demoReducer(s,{kind:"safety",member:"hope",mode:"block"});assert.equal(canRead(s,p,"hope"),false);
 s=demoReducer(s,{kind:"decide",id:"incoming-1",status:"accepted"});assert.equal(visiblePosts(s).some(p=>p.id==="sample-invite"),false);
});
test("response permissions, nested replies, notifications, reports and mute",()=>{
 let s=publish(createDemoState(),{...base,audience:"community"});let p=own(s);
 const a={kind:"reply",postId:p.id,type:"support",body:"Practice support",parentId:null,mode:"anonymous"} as const;
 assert.equal(demoReducer(s,{...a,type:"advice"}),s);
 assert.equal(demoReducer(s,{...a,body:" "}),s);
 s=demoReducer(s,{...a,fixture:true});p=own(s);assert.equal(p.replies.length,1);assert.equal(s.notices.length,1);
 s=demoReducer(s,{...a,parentId:p.replies[0].id});p=own(s);assert.equal(visibleReplies(s,p).length,2);
 assert.equal(demoReducer(s,{...a,parentId:p.replies[1].id}),s);
 s=demoReducer(s,{kind:"pref",type:"support",value:false});s=demoReducer(s,{...a,fixture:true});assert.equal(s.notices.length,1);
 s=demoReducer(s,{kind:"report",target:p.id,reason:"practice"});s=demoReducer(s,{kind:"report",target:p.id,reason:"duplicate"});assert.equal(s.reports.length,1);
 s=demoReducer(s,{kind:"safety",member:"hope",mode:"mute"});assert.equal(visibleReplies(s,own(s)).length,0);
});
test("no requested responses, independent journal and provider data, clean reset",()=>{
 let s=publish(createDemoState(),{...base,allowed:[],audience:"community"});
 assert.equal(demoReducer(s,{kind:"reply",postId:own(s).id,type:"support",body:"text",parentId:null,mode:"anonymous"}),s);
 s=demoReducer(s,{kind:"journal",entry:{id:"j1",title:"Reflection",body:"Fictional text",category:"Reflection",favorite:false,status:"draft"}});
 const t=s.journal[0].createdAt;
 s=demoReducer(s,{kind:"journal",entry:{...s.journal[0],favorite:true,status:"saved"}});
 assert.equal(s.journal[0].createdAt,t);assert.equal(s.journal[0].favorite,true);
 assert.equal(visiblePosts(s).some(p=>p.title==="Reflection"),false);
 s=demoReducer(s,{kind:"saveProvider",id:"fictional-1"});s=demoReducer(s,{kind:"inquiry",id:"fictional-1"});s=demoReducer(s,{kind:"inquiry",id:"fictional-1"});
 assert.deepEqual(s.inquiries,["fictional-1"]);assert.equal(s.savedProviders.length,1);
 const reset=demoReducer(s,{kind:"reset"});assert.deepEqual(reset,createDemoState());
});
test("practice messaging requires consent, honors block and resets",()=>{
 let s=createDemoState();
 assert.equal(demoReducer(s,{kind:"messageRequest",member:"hope",incoming:true}),s);
 s=demoReducer(s,{kind:"messageOpt",value:true});
 s=demoReducer(s,{kind:"messageRequest",member:"hope",incoming:true});
 assert.equal(s.messageThreads[0].status,"pending");
 assert.equal(demoReducer(s,{kind:"messageSend",member:"hope",body:"Premature"}),s);
 s=demoReducer(s,{kind:"messageDecision",member:"hope",decision:"accepted"});
 s=demoReducer(s,{kind:"messageSend",member:"hope",body:"Fixture hello"});
 s=demoReducer(s,{kind:"messageSend",member:"hope",body:"Fixture response",fixture:true});
 assert.equal(s.messageThreads[0].messages.length,2);
 s=demoReducer(s,{kind:"messageReport",member:"hope",id:s.messageThreads[0].messages[1].id});
 assert.equal(s.messageThreads[0].messages[1].reported,true);
 s=demoReducer(s,{kind:"safety",member:"hope",mode:"block"});
 s=demoReducer(s,{kind:"safety",member:"hope",mode:"block"});
 assert.equal(s.messageThreads[0].status,"closed");
 assert.equal(demoReducer(s,{kind:"messageSend",member:"hope",body:"Reopen"}),s);
 assert.equal(demoReducer(s,{kind:"reset"}).messageThreads.length,0);
});
