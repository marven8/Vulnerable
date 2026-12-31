import {localPhotoAvatar} from "./local-photo-avatar";
import {initialProfilePortrait,profilePortrait,shareableAvatar} from "./avatar-domain";
import type { IdentityMode, ProfileVisibility } from "../profile-identity";
import type { PostAudience } from "../post-audience";
import type { ResponseType } from "../community-domain";
import type { RequestKind, TimePreference, RequestStatus } from "../provider-request-domain";
import type { ProviderCategory } from "../provider-domain";

export const DEMO_PASSWORD = "Practice-only-123";
export const DEMO_EMAIL = "member@example.test";
export const DEMO_RESET_PASSWORD = "Practice-reset-456";
export function demoEmailValid(email:string){return /^[a-z0-9._+-]{1,64}@example\.test$/i.test(email.trim());}
export function demoCredentialsValid(email: string, password: string) {
  return demoEmailValid(email) && password === DEMO_PASSWORD;
}
export const DEMO_TYPES: ResponseType[] = ["support", "perspective", "advice"];
export const DEMO_MEMBERS = {self: "You (fictional)", river: "KindVoice", hope: "HopefulHeart"} as const;
export type AccountMember = `account-${number}`;
export type Member = keyof typeof DEMO_MEMBERS | AccountMember;
export type Peer = Exclude<Member,"self">;
export type DemoProviderListing={id:string;name:string;category:ProviderCategory;focus:string;location:string;accepting:boolean};
export type DemoProviderInboxItem={member:AccountMember;label:string;kind:RequestKind;time:TimePreference;status:RequestStatus};
export type DemoMemberInfo={id:AccountMember;label:string;acceptsMessages:boolean};
export const isAccountMember=(m:Member):m is AccountMember=>m.startsWith("account-");
export function demoPeers(s:DemoState):Peer[]{return ["river","hope",...s.members.map(m=>m.id)];}
export function demoMemberLabel(s:DemoState,m:Member){return isAccountMember(m)?s.members.find(x=>x.id===m)?.label??"Fictional member":DEMO_MEMBERS[m];}
export function demoPeerBlocked(s:DemoState,m:Member){return s.blocked.includes(m)||s.blockedBy.includes(m);}
export function demoCanRequest(s:DemoState,m:Peer){return !demoPeerBlocked(s,m)&&(!isAccountMember(m)||!!s.members.find(x=>x.id===m)?.acceptsMessages);}
export type Viewer = Member | "guest";
export type Draft = {title:string; body:string; topic:string|null; mode:IdentityMode; audience:PostAudience; allowed:ResponseType[]};
export type Reply = {avatar?:string; mode?:IdentityMode; id:string; author:Member; label:string; body:string; type:ResponseType; parentId:string|null; createdAt:string};
export type Post = Draft & {avatar?:string; id:string; author:Member; label:string; status:"draft"|"published"|"removed"; createdAt:string; updatedAt:string; replies:Reply[]};
export type Journal = {id:string; title:string; body:string; category:string; favorite:boolean; status:"draft"|"saved"; createdAt:string; updatedAt:string};
export type DemoProfile = {username:string; displayName:string; bio:string; interests:string; topics:string; avatar:string; photoAvatar?:string; shareAvatar?:boolean; mode:IdentityMode; visibility:ProfileVisibility};
type Invite = {id:string; postId:string; member:Peer; status:"pending"|"accepted"|"declined"|"revoked"; incoming:boolean};
type Report = {id:string; target:string; kind:"community"|"message"; reason:string; status:"pending"|"dismissed"|"removed"; note?:string};
type Notice = {id:string; postId:string; type:ResponseType; read:boolean};
type Application = {name:string; category:ProviderCategory; focus:string; location:string; credential:string; accepting:boolean};
type PracticeApplicationReview={status:"pending"|"approved"|"rejected"|"suspended";note:string};
export type DemoMessageThread={member:Peer;incoming:boolean;status:"pending"|"accepted"|"declined"|"closed";messages:{id:string;body:string;isMine:boolean;reported:boolean;read:boolean;removed:boolean}[]};
export type DemoState = {
  next:number; members:DemoMemberInfo[]; blockedBy:Member[]; peerProviders:DemoProviderListing[]; providerInbox:DemoProviderInboxItem[]; posts:Post[]; journal:Journal[]; profile:DemoProfile; muted:Member[]; blocked:Member[];
  invites:Invite[]; reports:Report[]; prefs:Record<ResponseType,boolean>; notices:Notice[]; activityPrefs:{messages:boolean;providers:boolean}; followed:Record<string,string[]>;
  savedProviders:string[]; inquiries:string[]; inquiryDetails:Record<string,{kind:RequestKind;time:TimePreference;status:RequestStatus}>; application:Application|null; applicationReview:PracticeApplicationReview|null; practiceReset:"idle"|"requested"|"opened"|"completed"; messageOptIn:boolean; messageThreads:DemoMessageThread[];
};
const stamp = "2026-01-01T12:00:00.000Z";
export const emptyDraft: Draft = {title:"",body:"",topic:null,mode:"anonymous",audience:"limited",allowed:[]};
export function createDemoState(): DemoState {
  return {
    next:1, members:[],blockedBy:[],peerProviders:[],providerInbox:[], profile:{username:"demo_member",displayName:"Demo member",bio:"",interests:"",topics:"",avatar:initialProfilePortrait(),mode:"anonymous",visibility:"private"},
    posts:[
      {...emptyDraft,id:"sample-1",author:"river",label:"Anonymous",title:"Learning to take things one day at a time",body:"Some days are harder than others. I am learning that I do not have to figure everything out at once.",topic:"Personal growth",audience:"community",allowed:["support","perspective"],status:"published",createdAt:stamp,updatedAt:stamp,replies:[{id:"sample-reply",author:"hope",label:"HopefulHeart",body:"One day at a time is enough. You deserve patience with yourself.",type:"support",parentId:null,createdAt:stamp}]},
      {...emptyDraft,id:"sample-2",author:"hope",label:"HopefulHeart",title:"A reminder to be gentle with yourself",body:"We give other people so much understanding. Sometimes we need to give ourselves that same kindness.",topic:"Life changes",mode:"pseudonymous",audience:"community",allowed:[...DEMO_TYPES],status:"published",createdAt:stamp,updatedAt:stamp,replies:[]},
      {...emptyDraft,id:"sample-3",author:"river",label:"KindVoice",title:"A little reflection",body:"I made time for a short walk today. I just wanted to share that small win.",topic:"Emotional support",mode:"pseudonymous",audience:"community",status:"published",createdAt:stamp,updatedAt:stamp,replies:[]},
      {...emptyDraft,id:"sample-invite",author:"hope",label:"HopefulHeart",title:"A limited practice conversation",body:"This fictional post demonstrates an accepted invitation.",topic:"Relationships",mode:"pseudonymous",audience:"limited",allowed:["support"],status:"published",createdAt:stamp,updatedAt:stamp,replies:[]}
    ],
    journal:[], muted:[],blocked:[],invites:[{id:"incoming-1",postId:"sample-invite",member:"hope",status:"pending",incoming:true}],reports:[],prefs:{support:true,perspective:false,advice:false},notices:[],activityPrefs:{messages:false,providers:false},followed:{},savedProviders:[],inquiries:[],inquiryDetails:{},application:null,applicationReview:null,practiceReset:"idle",messageOptIn:false,messageThreads:[]
  };
}
export function labelFor(profile:DemoProfile,mode:IdentityMode) {
  return mode==="anonymous"?"Anonymous":mode==="pseudonymous"?profile.username.trim()||"demo_member":profile.displayName.trim()||"Demo member";
}
export function canRead(s:DemoState,p:Post,viewer:Viewer="self") {
  if(p.status!=="published")return false;
  if(viewer==="self" && demoPeerBlocked(s,p.author))return false;
  if(viewer!=="guest" && viewer!=="self" && p.author==="self" && demoPeerBlocked(s,viewer))return false;
  if(p.audience==="community"||p.author===viewer)return true;
  return s.invites.some(i=>i.postId===p.id&&i.status==="accepted"&&((viewer==="self"&&i.incoming)||(viewer===i.member&&!i.incoming)));
}
export function visiblePosts(s:DemoState,viewer:Viewer="self",topic:string|null=null,query="") {
  const q=query.trim().toLowerCase();
  return s.posts.filter(p=>canRead(s,p,viewer)&&(viewer!=="self"||!s.muted.includes(p.author))&&(!topic||p.topic===topic)&&(!q||[p.title,p.body,p.topic,p.label].join(" ").toLowerCase().includes(q)));
}
// Only show a reply when its entire chain of ancestors is visible. Orphans and
// cycles (including malformed local data) cannot surface as stand-alone replies.
export function visibleReplies(s:DemoState,p:Post) {
  const rows=p.replies.filter(r=>!demoPeerBlocked(s,r.author)&&!s.muted.includes(r.author));
  const children=new Map<string|null,Reply[]>();
  for(const row of rows){const list=children.get(row.parentId)??[];list.push(row);children.set(row.parentId,list);}
  const visible=new Set<string>(),stack=[...(children.get(null)??[])];
  while(stack.length){const row=stack.pop()!;if(visible.has(row.id))continue;visible.add(row.id);stack.push(...(children.get(row.id)??[]));}
  return rows.filter(row=>visible.has(row.id));
}
function withoutReplyBranch(rows:Reply[],id:string):Reply[]{
  const removed=new Set([id]),children=new Map<string|null,Reply[]>();
  for(const row of rows){const list=children.get(row.parentId)??[];list.push(row);children.set(row.parentId,list);}
  const stack=[id];while(stack.length){for(const row of children.get(stack.pop()!)??[]){if(!removed.has(row.id)){removed.add(row.id);stack.push(row.id);}}}
  return rows.filter(row=>!removed.has(row.id));
}
export function draftError(d:Draft, publish:boolean) {
  if(d.title.length>100||d.body.length>2000)return "Keep titles under 100 and posts under 2,000 characters.";
  if(publish&&!d.body.trim())return "Write what is on your mind before publishing.";
  if(!d.body.trim()&&!d.title.trim())return "Add a title or some writing before saving.";
  if(!["anonymous","pseudonymous","personal"].includes(d.mode)||!["community","limited"].includes(d.audience)||d.allowed.some(t=>!DEMO_TYPES.includes(t)))return "Choose a valid identity, audience and response type.";
  return "";
}
export type Action =
 | {kind:"reset"}
 | {kind:"followDiscussion";id:string;follow:boolean}
 | {kind:"readDiscussion";id:string}
 | {kind:"activityPref";preference:"messages"|"providers";value:boolean}
 | {kind:"post";id:string|null;draft:Draft;publish:boolean}
 | {kind:"removePost";id:string}
 | {kind:"reply";postId:string;type:ResponseType;body:string;parentId:string|null;mode:IdentityMode;fixture?:boolean}
 | {kind:"removeReply";postId:string;id:string}
 | {kind:"safety";member:Member;mode:"mute"|"block"}
 | {kind:"report";target:string;reason:string}
 | {kind:"reviewReport";id:string;decision:"dismissed"|"removed";note:string}
 | {kind:"invite";postId:string;member:Peer}
 | {kind:"decide";id:string;status:"accepted"|"declined"|"revoked"}
 | {kind:"journal";entry:Omit<Journal,"createdAt"|"updatedAt">}
 | {kind:"deleteJournal";id:string}
 | {kind:"profile";profile:DemoProfile}
 | {kind:"pref";type:ResponseType;value:boolean}
 | {kind:"read";id:string}
 | {kind:"saveProvider";id:string}
 | {kind:"inquiry";id:string;requestKind?:RequestKind;time?:TimePreference}
 | {kind:"providerReply";member:AccountMember;decision:"accepted"|"declined"}
 | {kind:"inquiryDecision";id:string;decision:Exclude<RequestStatus,"pending">}
 | {kind:"application";application:Application}
 | {kind:"applicationReview";decision:"approved"|"rejected"|"suspended";note:string}
 | {kind:"practiceResetRequest";email:string}
 | {kind:"practiceResetOpen"}
 | {kind:"practiceResetFinish"}
 | {kind:"messageOpt";value:boolean}
 | {kind:"messageRequest";member:Peer;incoming:boolean}
 | {kind:"messageDecision";member:Peer;decision:"accepted"|"declined"|"closed"}
 | {kind:"messageSend";member:Peer;body:string;fixture?:boolean;read?:boolean}
 | {kind:"messageRead";member:Peer}
 | {kind:"messageReport";member:Peer;id:string};
export function demoReducer(s:DemoState,a:Action):DemoState {
 const now=new Date().toISOString(), id="demo-"+s.next;
 switch(a.kind){
  case "followDiscussion":{const p=s.posts.find(p=>p.id===a.id);if(a.follow&&(!p||p.author==="self"||!canRead(s,p)||s.muted.includes(p.author)))return s;
   const followed={...s.followed};if(a.follow){if(!(a.id in followed)&&Object.keys(followed).length<100)followed[a.id]=p!.replies.map(r=>r.id);}else delete followed[a.id];return {...s,followed};}
  case "readDiscussion":{const p=s.posts.find(p=>p.id===a.id);if(!p||!(a.id in s.followed)||!canRead(s,p)||s.muted.includes(p.author))return s;return {...s,followed:{...s.followed,[a.id]:[...new Set([...s.followed[a.id],...visibleReplies(s,p).map(r=>r.id)])]}};}
  case "activityPref":return {...s,activityPrefs:{...s.activityPrefs,[a.preference]:a.value}};
  case "reset":return createDemoState();
  case "post":{
   const prev=s.posts.find(p=>p.id===a.id);
   if(a.id&&(!prev||prev.author!=="self"||prev.status==="removed"))return s;
   if(draftError(a.draft,a.publish))return s;
   if(prev?.status==="published"&&!a.publish)return s;
   // Published identity, audience and response permissions remain immutable.
   const d=prev?.status==="published"?{...a.draft,mode:prev.mode,audience:prev.audience,allowed:prev.allowed}:a.draft;
   const p:Post={...d,avatar:prev?.status==="published"?prev.avatar:shareableAvatar(s.profile,d.mode),title:d.title.trim(),body:d.body.trim(),allowed:[...new Set(d.allowed)],id:prev?.id??id,author:"self",label:prev?.status==="published"?prev.label:labelFor(s.profile,d.mode),status:a.publish?"published":"draft",createdAt:prev?.createdAt??now,updatedAt:now,replies:prev?.replies??[]};
   return {...s,next:s.next+1,posts:[p,...s.posts.filter(x=>x.id!==p.id)]};
  }
  case "removePost":return {...s,posts:s.posts.map(p=>p.id===a.id&&p.author==="self"?{...p,status:"removed",title:"",body:"",replies:[]}:p),notices:s.posts.some(p=>p.id===a.id&&p.author==="self")?s.notices.filter(n=>n.postId!==a.id):s.notices,invites:s.invites.map(i=>i.postId===a.id&&s.posts.some(p=>p.id===a.id&&p.author==="self")?{...i,status:"revoked"}:i)};
  case "reply":{
   const p=s.posts.find(p=>p.id===a.postId);
    const author:Member=a.fixture?"hope":"self";
   if(!p||!canRead(s,p,author)||!a.body.trim()||a.body.length>1000||!p.allowed.includes(a.type)||(a.parentId!==null&&!visibleReplies(s,p).some(r=>r.id===a.parentId)))return s;
   if(a.fixture&&((p.author!=="self"&&!(p.id in s.followed))||s.blocked.includes("hope")||s.muted.includes("hope")))return s;
   const reply:Reply={id,author,mode:a.fixture?"pseudonymous":a.mode,avatar:a.fixture?undefined:shareableAvatar(s.profile,a.mode),label:a.fixture?"HopefulHeart":labelFor(s.profile,a.mode),body:a.body.trim(),type:a.type,parentId:a.parentId,createdAt:now};
   const notice=a.fixture&&p.author==="self"&&s.prefs[a.type]?{id:id+"-notice",postId:p.id,type:a.type,read:false}:null;
   return {...s,next:s.next+1,posts:s.posts.map(x=>x.id===p.id?{...x,replies:[...x.replies,reply]}:x),notices:notice?[notice,...s.notices]:s.notices};
  }
  case "removeReply":return {...s,posts:s.posts.map(p=>p.id===a.postId&&p.replies.some(r=>r.id===a.id&&r.author==="self")?{...p,replies:withoutReplyBranch(p.replies,a.id)}:p)};
  case "safety":{
   if(a.member==="self")return s;
   const key=a.mode==="mute"?"muted":"blocked", adding=!s[key].includes(a.member);
   return {...s,[key]:adding?[...s[key],a.member]:s[key].filter(x=>x!==a.member),invites:a.mode==="block"&&adding?s.invites.map(i=>i.member===a.member?{...i,status:"revoked"}:i):s.invites,notices:adding&&a.member==="hope"?[]:s.notices,followed:adding?Object.fromEntries(Object.entries(s.followed).filter(([id])=>s.posts.find(p=>p.id===id)?.author!==a.member)):s.followed,messageThreads:a.mode==="block"&&adding?s.messageThreads.map(t=>t.member===a.member?{...t,status:"closed"}:t):s.messageThreads};
  }
  case "report":return s.reports.some(r=>r.target===a.target)?s:{...s,next:s.next+1,reports:[...s.reports,{id,target:a.target,kind:"community",reason:a.reason.slice(0,200),status:"pending"}]};
  case "reviewReport":{
   const r=s.reports.find(r=>r.id===a.id&&r.status==="pending");if(!r||!a.note.trim())return s;
   const reports=s.reports.map(x=>x.id===r.id?{...x,status:a.decision,note:a.note.trim().slice(0,500)}:x);
   if(r.kind==="message")return {...s,reports,messageThreads:a.decision==="removed"?s.messageThreads.map(t=>({...t,messages:t.messages.map(m=>m.id===r.target?{...m,body:"",removed:true,read:true}:m)})):s.messageThreads};
   return {...s,reports,followed:a.decision==="removed"?Object.fromEntries(Object.entries(s.followed).filter(([id])=>id!==r.target)):s.followed,posts:a.decision==="removed"?s.posts.map(p=>p.id===r.target?{...p,status:"removed"}:{...p,replies:withoutReplyBranch(p.replies,r.target)}):s.posts};
  }
  case "invite":{
   if(demoPeerBlocked(s,a.member)||!s.posts.some(p=>p.id===a.postId&&p.author==="self"&&p.status==="published"&&p.audience==="limited")||s.invites.some(i=>i.postId===a.postId&&i.member===a.member&&["pending","accepted"].includes(i.status)))return s;
   return {...s,next:s.next+1,invites:[...s.invites,{id,postId:a.postId,member:a.member,status:"pending",incoming:false}]};
  }
  case "decide":return {...s,invites:s.invites.map(i=>i.id===a.id&&!demoPeerBlocked(s,i.member)&&((i.status==="pending"&&a.status!=="revoked")||(!i.incoming&&["pending","accepted"].includes(i.status)&&a.status==="revoked"))?{...i,status:a.status}:i)};
  case "journal":{
   if(!a.entry.body.trim()&&!a.entry.title.trim())return s;
   const prev=s.journal.find(j=>j.id===a.entry.id);
   const j:Journal={...a.entry,id:a.entry.id||id,createdAt:prev?.createdAt??now,updatedAt:now};
   return {...s,next:s.next+1,journal:[j,...s.journal.filter(x=>x.id!==j.id)]};
  }
  case "deleteJournal":return {...s,journal:s.journal.filter(j=>j.id!==a.id)};
  case "profile":{const {photoAvatar,...profile}=a.profile;const photo=localPhotoAvatar(photoAvatar);return {...s,profile:{...profile,avatar:profilePortrait(profile.avatar),...(photo?{photoAvatar:photo}:{})}};}
  case "pref":return {...s,prefs:{...s.prefs,[a.type]:a.value}};
  case "read":return {...s,notices:s.notices.map(n=>n.id===a.id?{...n,read:true}:n)};
  case "saveProvider":return {...s,savedProviders:s.savedProviders.includes(a.id)?s.savedProviders.filter(x=>x!==a.id):[...s.savedProviders,a.id]};
  case "inquiry":return s.inquiries.includes(a.id)?s:{...s,inquiries:[...s.inquiries,a.id],inquiryDetails:{...s.inquiryDetails,[a.id]:{kind:a.requestKind??"availability",time:a.time??"flexible",status:"pending"}}};
  case "providerReply":return s;
  case "inquiryDecision":{const current=s.inquiryDetails[a.id];if(!current||!(current.status==="pending"||(current.status==="accepted"&&a.decision==="cancelled")))return s;return {...s,inquiryDetails:{...s.inquiryDetails,[a.id]:{...current,status:a.decision}}};}
  case "application":{
   if(s.applicationReview?.status==="suspended"||![a.application.name,a.application.focus,a.application.location,a.application.credential].every(x=>x.trim()))return s;
   return {...s,application:a.application,applicationReview:{status:"pending",note:""}};
  }
  case "applicationReview":{
   const current=s.applicationReview;if(!s.application||!current||!a.note.trim())return s;
   if(!(current.status==="pending"&&["approved","rejected"].includes(a.decision)||current.status==="approved"&&a.decision==="suspended"||current.status==="suspended"&&["approved","rejected"].includes(a.decision)))return s;
   return {...s,applicationReview:{status:a.decision,note:a.note.trim().slice(0,500)}};
  }
  case "practiceResetRequest":return demoEmailValid(a.email)?{...s,practiceReset:"requested"}:s;
  case "practiceResetOpen":return s.practiceReset==="requested"?{...s,practiceReset:"opened"}:s;
  case "practiceResetFinish":return s.practiceReset==="opened"?{...s,practiceReset:"completed"}:s;
  case "messageOpt":return {...s,messageOptIn:a.value};
  case "messageRequest":{
   if(demoPeerBlocked(s,a.member)||(!a.incoming&&!demoCanRequest(s,a.member))||s.messageThreads.some(t=>t.member===a.member)||(a.incoming&&!s.messageOptIn))return s;
   return {...s,messageThreads:[...s.messageThreads,{member:a.member,incoming:a.incoming,status:"pending",messages:[]}]};
  }
  case "messageDecision":return {...s,messageThreads:s.messageThreads.map(t=>t.member===a.member&&!demoPeerBlocked(s,t.member)&&((t.status==="pending"&&["accepted","declined","closed"].includes(a.decision))||(t.status==="accepted"&&a.decision==="closed"))?{...t,status:a.decision}:t)};
  case "messageSend":{
   if(!a.body.trim()||a.body.length>1000||demoPeerBlocked(s,a.member)||!s.messageThreads.some(t=>t.member===a.member&&t.status==="accepted"))return s;
   return {...s,next:s.next+1,messageThreads:s.messageThreads.map(t=>t.member===a.member?{...t,messages:[...t.messages,{id,body:a.body.trim(),isMine:!a.fixture,reported:false,read:!a.fixture||!!a.read,removed:false}]}:t)};
  }
  case "messageRead":return demoPeerBlocked(s,a.member)?s:{...s,messageThreads:s.messageThreads.map(t=>t.member===a.member?{...t,messages:t.messages.map(m=>m.read?m:{...m,read:true})}:t)};
  case "messageReport":{
   const m=s.messageThreads.find(t=>t.member===a.member&&!demoPeerBlocked(s,a.member))?.messages.find(m=>m.id===a.id&&!m.isMine&&!m.reported&&!m.removed);
   if(!m)return s;
   return {...s,next:s.next+1,reports:[...s.reports,{id,target:m.id,kind:"message",reason:"Reported practice message",status:"pending"}],messageThreads:s.messageThreads.map(t=>t.member===a.member?{...t,messages:t.messages.map(x=>x.id===m.id?{...x,reported:true}:x)}:t)};
  }
 }
}

export function demoFollowedDiscussions(s:DemoState){return s.posts.filter(p=>p.id in s.followed&&canRead(s,p)&&!s.muted.includes(p.author)).map(p=>({post:p,unread:visibleReplies(s,p).filter(r=>r.author!=="self"&&!s.followed[p.id].includes(r.id)).length}));}

export function demoUnreadMessages(s:DemoState){return s.messageThreads.filter(t=>!demoPeerBlocked(s,t.member)).reduce((sum,t)=>sum+t.messages.filter(m=>!m.isMine&&!m.read&&!m.removed).length,0);}

