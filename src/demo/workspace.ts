// Browser-local fictional account workspace; no production credentials or data.
import {localPhotoAvatar} from "./local-photo-avatar";
import {initialProfilePortrait,profilePortrait} from "./avatar-domain";
import {createDemoState,demoReducer,demoEmailValid,DEMO_EMAIL,isAccountMember,type AccountMember,type Action,type DemoState,type Member,type Post,type DemoMessageThread} from "./domain";
export const DEMO_STORAGE_KEY="vulnerable.demo.workspace.v1";
export const MAX_DEMO_ACCOUNTS=20;
export type DemoAccount={id:AccountMember;email:string;state:DemoState};
export type DemoWorkspace={version:1;active:AccountMember|null;last:AccountMember|null;nextAccount:number;next:number;accounts:DemoAccount[];posts:Post[]};
export function createWorkspace():DemoWorkspace{return {version:1,active:null,last:null,nextAccount:1,next:1,accounts:[],posts:createDemoState().posts};}
const normalize=(email:string)=>email.trim().toLowerCase();
export function suggestedEmail(w:DemoWorkspace){if(!w.accounts.some(a=>a.email===DEMO_EMAIL))return DEMO_EMAIL;let n=2;while(w.accounts.some(a=>a.email==="member"+n+"@example.test"))n++;return "member"+n+"@example.test";}
export function loginEmail(w:DemoWorkspace){return w.accounts.find(a=>a.id===w.last)?.email??DEMO_EMAIL;}
function privateState(s:DemoState):DemoState{return {...s,posts:[],members:[],blockedBy:[],peerProviders:[],providerInbox:[],next:1,practiceReset:"idle"};}
export function openAccount(w:DemoWorkspace,email:string,mode:"register"|"sign-in"|"quick"):{workspace:DemoWorkspace;error:string}{
 email=normalize(email);if(!demoEmailValid(email))return {workspace:w,error:"Use a fictional address ending in @example.test."};
 const existing=w.accounts.find(a=>a.email===email);
 if(existing){if(mode==="register")return {workspace:w,error:"This practice account already exists. Sign in or choose a different fictional address."};return {workspace:{...w,active:existing.id,last:existing.id},error:""};}
 if(mode==="sign-in"&&email!==DEMO_EMAIL)return {workspace:w,error:"No saved practice account matches that email on this browser. Create one first."};
 if(w.accounts.length>=MAX_DEMO_ACCOUNTS)return {workspace:w,error:"This browser already has 20 practice accounts. Use an existing practice account."};
 const id:AccountMember=`account-${w.nextAccount}`,state=createDemoState();
 if(email!==DEMO_EMAIL)state.profile={...state.profile,username:"practice_"+w.nextAccount,displayName:"Practice member "+w.nextAccount,avatar:initialProfilePortrait(w.nextAccount)};
 return {workspace:{...w,active:id,last:id,nextAccount:w.nextAccount+1,accounts:[...w.accounts,{id,email,state:privateState(state)}]},error:""};
}
export function closeAccount(w:DemoWorkspace):DemoWorkspace{return {...w,active:null};}
const relative=(owner:AccountMember,m:Member):Member=>m===owner?"self":m;
const absolute=(owner:AccountMember,m:Member):Member=>m==="self"?owner:m;
function mapPost(p:Post,convert:(m:Member)=>Member):Post{return {...p,author:convert(p.author),replies:p.replies.map(r=>({...r,author:convert(r.author)}))};}
export function accountLabel(a:DemoAccount){return a.state.profile.visibility!=="private"&&a.state.profile.mode!=="anonymous"?(a.state.profile.username||a.state.profile.displayName||"Practice member "+a.id.slice(8)):"Practice member "+a.id.slice(8);}
export function projectWorkspace(w:DemoWorkspace,owner=w.active):DemoState{
 const a=w.accounts.find(x=>x.id===owner);if(!a)return createDemoState();
 const peers=w.accounts.filter(x=>x.id!==a.id),available=peers.filter(x=>!x.state.blocked.includes(a.id)&&!a.state.blocked.includes(x.id));
 return {...a.state,next:w.next,posts:w.posts.filter(p=>p.status==="published"||p.author===a.id).map(p=>mapPost(p,m=>relative(a.id,m))),
 members:peers.map(x=>({id:x.id,label:accountLabel(x),acceptsMessages:x.state.messageOptIn})),blockedBy:peers.filter(x=>x.state.blocked.includes(a.id)).map(x=>x.id),
 peerProviders:available.filter(x=>x.state.application&&x.state.applicationReview?.status==="approved").map(x=>({id:"demo-provider-"+x.id,name:"Fictional listing: "+x.state.application!.name,category:x.state.application!.category,focus:x.state.application!.focus,location:x.state.application!.location,accepting:x.state.application!.accepting})),
 providerInbox:available.filter(x=>x.state.inquiryDetails["demo-provider-"+a.id]).map(x=>({member:x.id,label:accountLabel(x),...x.state.inquiryDetails["demo-provider-"+a.id]}))};
}
export function applyWorkspaceAction(w:DemoWorkspace,action:Action):DemoWorkspace{
 const owner=w.active,account=w.accounts.find(a=>a.id===owner);if(!owner||!account||action.kind==="reset"||action.kind.startsWith("practiceReset"))return w;
 const before=projectWorkspace(w);
 if(action.kind==="providerReply"){
  if(account.state.applicationReview?.status!=="approved"||!before.providerInbox.some(i=>i.member===action.member&&i.status==="pending"))return w;
  const key="demo-provider-"+owner;
  return {...w,accounts:w.accounts.map(a=>a.id===action.member?{...a,state:{...a.state,inquiryDetails:{...a.state.inquiryDetails,[key]:{...a.state.inquiryDetails[key],status:action.decision}}}}:a)};
 }
 if(action.kind==="inquiry"&&action.id.startsWith("demo-provider-account-")&&!before.peerProviders.some(p=>p.id===action.id&&p.accepting))return w;
 if(action.kind==="inquiryDecision"&&action.id.startsWith("demo-provider-account-")&&action.decision!=="cancelled")return w;
 // Registered practice accounts must decide for themselves; no fixture impersonation.
 if(action.kind==="invite"&&isAccountMember(action.member)&&!w.accounts.some(a=>a.id===action.member))return w;
 if(action.kind==="decide"){const i=before.invites.find(i=>i.id===action.id);if(i&&isAccountMember(i.member)&&(!i.incoming&&action.status!=="revoked"||i.incoming&&action.status==="revoked"))return w;}
 if(action.kind==="messageRequest"&&isAccountMember(action.member)&&(action.incoming||!w.accounts.some(a=>a.id===action.member)))return w;
 if(action.kind==="messageDecision"&&isAccountMember(action.member)){const t=before.messageThreads.find(t=>t.member===action.member);if(t&&!t.incoming&&action.decision!=="closed")return w;}
 if(action.kind==="messageSend"&&isAccountMember(action.member)&&action.fixture)return w;
 const after=demoReducer(before,action);if(after===before)return w;
 const changed=after.posts.map(p=>mapPost(p,m=>absolute(owner,m)));let accounts=w.accounts.map(a=>a.id===owner?{...a,state:privateState(after)}:a);
 const update=(id:AccountMember,fn:(s:DemoState)=>DemoState)=>{accounts=accounts.map(a=>a.id===id?{...a,state:fn(a.state)}:a);};
 for(const i of after.invites){if(!isAccountMember(i.member))continue;const old=before.invites.find(x=>x.id===i.id);if(old&&old.status===i.status)continue;update(i.member,s=>({...s,invites:[...s.invites.filter(x=>x.id!==i.id),{...i,member:owner,incoming:!i.incoming}]}));}
 if(action.kind==="reply"&&!action.fixture){
  const p=after.posts.find(p=>p.id===action.postId),prev=before.posts.find(p=>p.id===action.postId);
  if(p&&prev&&p.replies.length>prev.replies.length){
   const reply=p.replies[p.replies.length-1],parent=prev.replies.find(r=>r.id===reply.parentId);
   // Notify both the vent author and the directly replied-to member, without
   // duplicate notices or self-notifications; honor each recipient's preference.
   const recipients=new Set([p.author,parent?.author]);
   for(const member of recipients)if(member&&isAccountMember(member))update(member,s=>s.prefs[reply.type]&&!s.blocked.includes(owner)&&!s.muted.includes(owner)?{...s,notices:[{id:reply.id+"-notice",postId:p.id,type:reply.type,read:false},...s.notices]}:s);
  }
 }
 for(const t of after.messageThreads){
  if(!isAccountMember(t.member))continue;const old=before.messageThreads.find(x=>x.member===t.member);if(old===t)continue;
  update(t.member,s=>{const peer=s.messageThreads.find(x=>x.member===owner);const payload:DemoMessageThread={member:owner,incoming:!t.incoming,status:t.status,messages:peer?.messages??[]};
   for(const m of t.messages){const prior=old?.messages.find(x=>x.id===m.id);if(!prior)payload.messages=[...payload.messages,{...m,isMine:!m.isMine,read:!m.isMine,reported:false}];else if(m.removed&&!prior.removed)payload.messages=payload.messages.map(x=>x.id===m.id?{...x,removed:true,body:"",read:true}:x);}
   return {...s,messageThreads:[...s.messageThreads.filter(x=>x.member!==owner),payload]};});
 }
 const removed=new Set(changed.filter(p=>p.status==="removed").map(p=>p.id));
 if(removed.size)accounts=accounts.map(a=>({...a,state:{...a.state,invites:a.state.invites.map(i=>removed.has(i.postId)?{...i,status:"revoked"}:i),notices:a.state.notices.filter(n=>!removed.has(n.postId))}}));
 return {...w,accounts,next:after.next,posts:[...changed,...w.posts.filter(p=>!changed.some(q=>q.id===p.id))]};
}
export function parseWorkspace(raw:string|null):DemoWorkspace|null{
 if(!raw)return null;try{
 const w=JSON.parse(raw) as DemoWorkspace;
 if(w.version!==1||!Array.isArray(w.accounts)||!Array.isArray(w.posts)||w.accounts.length>MAX_DEMO_ACCOUNTS||!Number.isSafeInteger(w.next)||w.next<1||!Number.isSafeInteger(w.nextAccount)||w.nextAccount<1)return null;
 const ids=new Set<string>(),emails=new Set<string>();for(const a of w.accounts){
 if(!/^account-\d+$/.test(a.id)||ids.has(a.id)||!demoEmailValid(a.email)||a.email!==normalize(a.email)||emails.has(a.email)||!a.state?.profile||!Array.isArray(a.state.journal)||!Array.isArray(a.state.invites)||!Array.isArray(a.state.messageThreads)||!Array.isArray(a.state.blocked)||!Array.isArray(a.state.muted)||!a.state.prefs||!a.state.activityPrefs||!a.state.inquiryDetails||!a.state.followed||!Array.isArray(a.state.notices)||!Array.isArray(a.state.reports)||!Array.isArray(a.state.inquiries)||!Array.isArray(a.state.savedProviders))return null;ids.add(a.id);emails.add(a.email);}
 if((w.active!==null&&!ids.has(w.active))||(w.last!==null&&!ids.has(w.last))||w.posts.some(p=>!p.id||!Array.isArray(p.replies)))return null;
 // Upgrade stored profile symbols in place without touching accounts, identity,
 // avatar sharing choices, or any historical post/reply snapshots.
 return {...w,accounts:w.accounts.map(a=>{const {photoAvatar:rawPhoto,...profile}=a.state.profile,avatar=profilePortrait(profile.avatar),photoAvatar=localPhotoAvatar(rawPhoto);return avatar===profile.avatar&&photoAvatar===rawPhoto?a:{...a,state:{...a.state,profile:{...profile,avatar,...(photoAvatar?{photoAvatar}:{})}}};})};
 }catch{return null;}
}

