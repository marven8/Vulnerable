import {test} from "node:test";
import {localPhotoAvatar} from "../src/demo/local-photo-avatar";
import assert from "node:assert/strict";
import {AVATAR_COLORS,CHARACTERS,EXPRESSIONS,avatarKey,parsePortrait,profilePortrait,initialProfilePortrait,shareableAvatar,visibleAvatar} from "../src/demo/avatar-domain";
import {createDemoState,demoReducer,emptyDraft} from "../src/demo/domain";
import {applyWorkspaceAction,createWorkspace,openAccount,projectWorkspace,parseWorkspace} from "../src/demo/workspace";
test("all bundled characters support the full expression and accent set",()=>{
 for(const character of CHARACTERS)for(const expression of EXPRESSIONS)for(const color of AVATAR_COLORS){const p={character,expression,color:color.id};assert.deepEqual(parsePortrait(avatarKey(p)),p);}
 assert.equal(parsePortrait("portrait:maya:angry:lavender"),null);assert.equal(parsePortrait("https://example.invalid/photo"),null);assert.equal(parsePortrait("♡"),null);
});
test("anonymous posts and replies never project an avatar, sharing requires opt-in",()=>{
 const avatar=avatarKey({character:"jordan",expression:"Angry",color:"sage"});
 let state=createDemoState();state.profile={...state.profile,avatar,shareAvatar:true};
 assert.equal(shareableAvatar(state.profile,"anonymous"),undefined);assert.equal(shareableAvatar({...state.profile,shareAvatar:false},"personal"),undefined);
 assert.equal(visibleAvatar("anonymous","Anonymous",avatar,"hope"),undefined);assert.equal(visibleAvatar(undefined,"Anonymous",avatar,"hope"),undefined);
 state=demoReducer(state,{kind:"post",id:null,draft:{...emptyDraft,body:"fictional",audience:"community",mode:"anonymous"},publish:true});
 assert.equal(state.posts[0].avatar,undefined);
 state=demoReducer(state,{kind:"post",id:null,draft:{...emptyDraft,body:"fictional identified",audience:"community",mode:"pseudonymous"},publish:true});
 assert.equal(state.posts[0].avatar,avatar);
 const id=state.posts[0].id;
 state=demoReducer(state,{kind:"profile",profile:{...state.profile,avatar:avatarKey({character:"maya",expression:"Sad",color:"rose"})}});
 state=demoReducer(state,{kind:"post",id,draft:{...emptyDraft,body:"edited",mode:"anonymous"},publish:true});
 assert.equal(state.posts[0].avatar,avatar);assert.equal(state.posts[0].mode,"pseudonymous");
 state=demoReducer(state,{kind:"reply",postId:"sample-1",type:"support",body:"fictional reply",parentId:null,mode:"anonymous"});
 assert.equal(state.posts.find(p=>p.id==="sample-1")!.replies.at(-1)!.avatar,undefined);
});
test("avatar preferences persist per fictional account and are not shared between accounts",()=>{
 let w=openAccount(createWorkspace(),"member@example.test","quick").workspace;
 const avatar=avatarKey({character:"ellis",expression:"Frustrated",color:"rose"});
 w=applyWorkspaceAction(w,{kind:"profile",profile:{...projectWorkspace(w).profile,avatar,shareAvatar:true}});
 w=openAccount(w,"member2@example.test","register").workspace;
 assert.equal(projectWorkspace(w).profile.avatar,initialProfilePortrait(2));
 w=openAccount(parseWorkspace(JSON.stringify(w))!,"member@example.test","sign-in").workspace;
 assert.equal(projectWorkspace(w).profile.avatar,avatar);assert.equal(projectWorkspace(w).profile.shareAvatar,true);
});

test("new and all fifteen legacy profile symbols resolve to neutral illustrated portraits",()=>{
 const legacy=["♡","☀","✿","★","🐢","🦊","🐱","🦉","🐻","🦋","🐼","🐬","🐰","🐶","🦁"];
 const keys=legacy.map(profilePortrait);
 assert.equal(new Set(keys).size,15);
 assert.ok(keys.every(x=>parsePortrait(x)?.expression==="Neutral"));
 assert.ok(parsePortrait(createDemoState().profile.avatar));
 assert.equal(profilePortrait("★"),avatarKey({character:"maya",expression:"Neutral",color:"plum"}));
 assert.equal(profilePortrait("https://invalid.example/avatar"),initialProfilePortrait());
 assert.equal(profilePortrait("__proto__"),initialProfilePortrait());
 assert.notEqual(initialProfilePortrait(1),initialProfilePortrait(2));
});
test("loading existing star and symbol accounts changes only their local profile avatars",()=>{
 let w=openAccount(createWorkspace(),"member@example.test","quick").workspace;
 w=openAccount(w,"member2@example.test","register").workspace;
 w=openAccount(w,"member3@example.test","register").workspace;
 const chosen=avatarKey({character:"ellis",expression:"Upset",color:"sage"});
 w.accounts[0].state.profile={...w.accounts[0].state.profile,avatar:"★",shareAvatar:false};
 w.accounts[1].state.profile={...w.accounts[1].state.profile,avatar:"♡",shareAvatar:true};
 w.accounts[2].state.profile={...w.accounts[2].state.profile,avatar:chosen,shareAvatar:false};
 w.accounts[0].state.journal=[{id:"legacy-journal",title:"Fictional",body:"Keep this",favorite:false,category:"Thoughts",status:"saved",createdAt:"",updatedAt:""}];
 const saved=JSON.stringify(w),migrated=parseWorkspace(saved)!;
 assert.ok(migrated);
 const expected=JSON.parse(saved);
 expected.accounts[0].state.profile.avatar=profilePortrait("★");
 expected.accounts[1].state.profile.avatar=profilePortrait("♡");
 assert.deepEqual(migrated,expected);
 assert.deepEqual(parseWorkspace(JSON.stringify(migrated)),migrated);
 assert.equal(shareableAvatar(migrated.accounts[0].state.profile,"personal"),undefined);
 assert.equal(shareableAvatar(migrated.accounts[1].state.profile,"anonymous"),undefined);
 assert.equal(migrated.accounts[2].state.profile.avatar,chosen);
});


test("private photo avatar data is bounded, account-local, and never projected as public post or reply image",()=>{
 const photo="data:image/jpeg;base64,/9j/AAAA";
 assert.equal(localPhotoAvatar(photo),photo);
 for(const invalid of ["https://example.invalid/photo.jpg","data:image/svg+xml;base64,AAAA","data:image/jpeg;base64,XXXX","data:image/jpeg;base64,/9j/"+"A".repeat(64000),"data:image/jpeg;base64,/9j/?"])assert.equal(localPhotoAvatar(invalid),undefined);
 let w=openAccount(createWorkspace(),"member@example.test","quick").workspace;
 w=applyWorkspaceAction(w,{kind:"profile",profile:{...projectWorkspace(w).profile,photoAvatar:photo,shareAvatar:true}});
 assert.equal(projectWorkspace(w).profile.photoAvatar,photo);
 w=applyWorkspaceAction(w,{kind:"post",id:null,draft:{...emptyDraft,body:"private-photo test",audience:"community",mode:"personal"},publish:true});
 w=applyWorkspaceAction(w,{kind:"reply",postId:"sample-1",type:"support",body:"private-photo reply",parentId:null,mode:"pseudonymous"});
 assert.ok(!JSON.stringify(w.posts).includes(photo));
 w=openAccount(parseWorkspace(JSON.stringify(w))!,"member2@example.test","register").workspace;
 assert.equal(projectWorkspace(w).profile.photoAvatar,undefined);
 assert.ok(!JSON.stringify(projectWorkspace(w)).includes(photo));
 w=openAccount(w,"member@example.test","sign-in").workspace;
 assert.equal(projectWorkspace(w).profile.photoAvatar,photo);
 w=applyWorkspaceAction(w,{kind:"profile",profile:{...projectWorkspace(w).profile,photoAvatar:undefined}});
 assert.ok(!JSON.stringify(w).includes(photo));
 w.accounts[0].state.profile.photoAvatar="https://example.invalid/invalid";
 assert.equal(parseWorkspace(JSON.stringify(w))!.accounts[0].state.profile.photoAvatar,undefined);
});


test("new styles and frames round-trip, with legacy portraits remaining exact",()=>{
 for(const character of CHARACTERS)for(const expression of EXPRESSIONS)for(const color of AVATAR_COLORS)for(const style of ["realistic","vibrant"] as const)for(const frame of ["classic","bold","none"] as const){
  const portrait={character,expression,color:color.id,style,frame};
  assert.deepEqual(parsePortrait(avatarKey(portrait)),portrait);
 }
 const legacy=avatarKey({character:"maya",expression:"Neutral",color:"plum"});
 assert.equal(profilePortrait(legacy),legacy);
 assert.equal(parsePortrait(legacy+":invalid"),null);
 assert.equal(parsePortrait(legacy+":realistic:invalid"),null);
 assert.equal(parsePortrait(legacy+":realistic:bold:extra"),null);
 const updated=avatarKey({character:"jordan",expression:"Angry",color:"rose",style:"vibrant",frame:"bold"});
 assert.equal(shareableAvatar({avatar:updated,shareAvatar:true},"anonymous"),undefined);
 assert.equal(shareableAvatar({avatar:updated,shareAvatar:true},"personal"),updated);
 let w=openAccount(createWorkspace(),"member@example.test","quick").workspace;
 w=applyWorkspaceAction(w,{kind:"profile",profile:{...projectWorkspace(w).profile,avatar:updated}});
 w=openAccount(w,"another@example.test","register").workspace;
 assert.notEqual(projectWorkspace(w).profile.avatar,updated);
 w=openAccount(parseWorkspace(JSON.stringify(w))!,"member@example.test","sign-in").workspace;
 assert.equal(projectWorkspace(w).profile.avatar,updated);
});
