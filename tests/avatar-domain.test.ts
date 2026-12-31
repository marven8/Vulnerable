import {test} from "node:test";
import assert from "node:assert/strict";
import {AVATAR_COLORS,CHARACTERS,EXPRESSIONS,avatarKey,parsePortrait,shareableAvatar,visibleAvatar} from "../src/demo/avatar-domain";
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
 assert.equal(projectWorkspace(w).profile.avatar,"♡");
 w=openAccount(parseWorkspace(JSON.stringify(w))!,"member@example.test","sign-in").workspace;
 assert.equal(projectWorkspace(w).profile.avatar,avatar);assert.equal(projectWorkspace(w).profile.shareAvatar,true);
});
