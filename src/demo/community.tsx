import React,{useEffect,useState} from "react";
import {Pressable,Text,View} from "react-native";
import {router,useLocalSearchParams} from "expo-router";
import {IdentityModePicker} from "../IdentityModePicker";
import {RESPONSE_LABELS} from "../community-domain";
import type {ResponseType} from "../community-domain";
import type {IdentityMode} from "../profile-identity";
import {EXPLORE_TOPICS} from "../recovered-screen-content";
import {canRead,DEMO_TYPES,demoPeers,demoMemberLabel,demoPeerBlocked,draftError,emptyDraft,labelFor,visiblePosts,visibleReplies,type Draft,type Post,type Viewer,type Reply} from "./domain";
import {useDemo} from "./context";
import {AvatarPortrait} from "./AvatarStudio";
import {visibleAvatar} from "./avatar-domain";
import {Button,Choice,Disclosure,Field,Message,Screen,dateLabel,ink,s} from "./ui";
const TOPICS=[...EXPLORE_TOPICS,"Stress","Grief","Mental wellness"];
const responseColors:Record<ResponseType,{ink:string;bg:string;hint:string}>={
 support:{ink:"#285F49",bg:"#E1F3E8",hint:"Offer encouragement or a listening ear."},
 perspective:{ink:"#185C71",bg:"#E1F1F6",hint:"Agree, respectfully disagree, or offer a different viewpoint."},
 advice:{ink:"#79335D",bg:"#F7E4F0",hint:"Offer honest, direct feedback or constructive suggestions."},
};
function ResponseTypes({allowed,onSelect}:{allowed:ResponseType[];onSelect?:(type:ResponseType)=>void}){
 return allowed.length?<View style={s.row}>{allowed.map(t=>{
  const style={backgroundColor:responseColors[t].bg,borderRadius:20,paddingHorizontal:10,paddingVertical:6},label=<Text style={{color:responseColors[t].ink,fontWeight:"700",fontSize:13}}>{RESPONSE_LABELS[t]}</Text>;
  return onSelect?<Pressable key={t} accessibilityRole="button" accessibilityLabel={"Comment with "+RESPONSE_LABELS[t]} onPress={()=>onSelect(t)} style={[style,{borderWidth:1,borderColor:responseColors[t].ink,minHeight:44,justifyContent:"center"}]}>{label}</Pressable>:<View key={t} style={style}>{label}</View>;
 })}</View>:null;
}
function ResponseChoice({type,selected,onPress}:{type:ResponseType;selected:boolean;onPress:()=>void}){
 const c=responseColors[type];
 return <Pressable accessibilityRole="radio" accessibilityLabel={RESPONSE_LABELS[type]} accessibilityState={{checked:selected}} aria-checked={selected} onPress={onPress} style={{borderWidth:2,borderColor:selected?c.ink:"#D3D1D6",borderRadius:12,backgroundColor:selected?c.ink:c.bg,padding:12,minHeight:48,gap:3}}>
 <Text style={{fontSize:15,fontWeight:"700",color:selected?"#FFFFFF":c.ink}}>{selected?"✓ ":""}{RESPONSE_LABELS[type]}</Text>
 <Text style={{fontSize:13,color:selected?"#FFFFFF":c.ink}}>{c.hint}</Text></Pressable>;
}
// Keep a depth-first reading order without creating an unbounded recursive UI.
function threadRows(rows:Reply[]){
 const children=new Map<string|null,Reply[]>();
 for(const row of rows){const list=children.get(row.parentId)??[];list.push(row);children.set(row.parentId,list);}
 const result:{reply:Reply;depth:number}[]=[],stack=(children.get(null)??[]).map(reply=>({reply,depth:0})).reverse(),seen=new Set<string>();
 while(stack.length){const item=stack.pop()!;if(seen.has(item.reply.id))continue;seen.add(item.reply.id);result.push(item);const list=children.get(item.reply.id)??[];for(let i=list.length-1;i>=0;i--)stack.push({reply:list[i],depth:item.depth+1});}
 return result;
}
export function openDemoPost(id:string,responseType?:ResponseType){router.push({pathname:"/community-post",params:{id,...(responseType?{responseType}:{})}} as never);}
function editDemoPost(id:string){router.push({pathname:"/(tabs)/vent",params:{demoEdit:id}} as never);}
const postSurface=["#EFE5F4","#E6EDE4","#F3E5E7","#F3EADD"];
function PostCard({post,children,chooseType,preview=false}:{post:Post;children?:React.ReactNode;chooseType?:(type:ResponseType)=>void;preview?:boolean}){
 const tint=postSurface[Array.from(post.topic??"Conversation").reduce((n,c)=>n+c.charCodeAt(0),0)%postSurface.length];
 return <View style={[s.card,{backgroundColor:tint,borderColor:"transparent",borderRadius:22,padding:17,gap:10}]}>
 <View style={{flexDirection:"row",alignItems:"center",gap:10}}>
 <AvatarPortrait value={visibleAvatar(post.mode,post.label,post.avatar,post.author)} anonymous={post.mode==="anonymous"} size={48}/>
 <View style={{flex:1,minWidth:0,gap:2}}><Text style={[s.buttonText,{fontSize:15,color:"#302A35"}]}>{post.label}{post.author==="self"?" · You":""}</Text><Text style={s.muted}>{post.topic??"Conversation"} · {dateLabel(post.createdAt)}</Text></View>
 </View>
 {!!post.title&&<Text style={{fontSize:22,lineHeight:27,fontWeight:"800",letterSpacing:-.6,color:"#33223E"}}>{post.title}</Text>}<Text numberOfLines={preview?4:undefined} style={[s.body,{fontSize:16,lineHeight:23}]}>{post.body}</Text>
 <Text style={s.muted}>{post.audience==="limited"?"Limited audience":"Visible to community"}</Text><View style={s.rule}/>
 <Text style={[s.buttonText,!post.allowed.length&&s.muted]}>{post.allowed.length?"Responses welcomed":"No responses requested"}</Text><ResponseTypes allowed={post.allowed} onSelect={chooseType}/>{children}
 </View>;
}
export function DemoFeedCard({post,interactive=true}:{post:Post;interactive?:boolean}){
 const {state}=useDemo(); const count=visibleReplies(state,post).length;
 return <PostCard post={post} preview>
 {interactive&&<View style={[s.row,{justifyContent:"space-between",borderTopWidth:1,borderTopColor:"#D6CADB",paddingTop:4}]}><Button title={count===1?"1 reply":count+" replies"} label={(count===1?"1 reply":count+" replies")+" — Open conversation"} variant="quiet" onPress={()=>openDemoPost(post.id)}/>{post.allowed.length>0&&<Button title="Respond" variant="quiet" onPress={()=>openDemoPost(post.id)}/>}</View>}
 {post.allowed.length===0&&<Text style={s.muted}>Comments are closed by the author.</Text>}
 </PostCard>;
}
export function DemoExplore(){
 const {state}=useDemo();const [query,setQuery]=useState(""),[topic,setTopic]=useState<string|null>(null),[viewer,setViewer]=useState<Viewer>("self");
 const rows=visiblePosts(state,viewer,topic,query);
 return <Screen title="Community" tab>
 <Field label="Search conversations" placeholder="Try a topic, feeling or keyword" value={query} onChange={setQuery}/>
 <View style={{flexDirection:"row",flexWrap:"wrap",gap:6}}>{[null,"Life changes","Relationships","Personal growth"].map(t=><Pressable key={t??"all"} accessibilityRole="button" accessibilityLabel={t?"Quick filter: "+t:"For you — all topics"} onPress={()=>setTopic(t)} style={{backgroundColor:topic===t?"#E5D8EF":"transparent",borderRadius:20,paddingVertical:9,paddingHorizontal:10,minHeight:40,justifyContent:"center"}}><Text style={{fontSize:13,color:ink,fontWeight:topic===t?"800":"600"}}>{t==="Life changes"?"Life":t==="Personal growth"?"Growth":t??"For you"}</Text></Pressable>)}</View>
 <View style={{gap:6}}><Disclosure title="Topic filter" summary={topic??"All topics"}><View style={s.row}>{[null,...TOPICS].map(t=><Choice key={t??"all"} title={t??"All topics"} selected={topic===t} onPress={()=>setTopic(t)}/>)}</View></Disclosure>
 <Disclosure title="Community tools" menu><Button title="Explore professional support" variant="row" onPress={()=>router.push("/providers")}/><Button title="Invitations, safety and notifications" variant="row" onPress={()=>router.push("/community-settings")}/>
 <Disclosure title="Audience preview" summary={viewer==="self"?"My view":viewer==="guest"?"Guest view":demoMemberLabel(state,viewer)+" view"}><Text style={s.muted}>Read-only for other viewers.</Text>{(["self","guest","river","hope"] as Viewer[]).map(v=><Choice key={v} title={v==="guest"?"Guest view":v==="self"?"My view":demoMemberLabel(state,v)+" view"} selected={viewer===v} onPress={()=>setViewer(v)}/>)}</Disclosure></Disclosure></View>
 <View style={s.titleRow}><Text style={[s.sub,{flex:1}]}>Conversations</Text><Button title="Share what's on your mind" variant="quiet" onPress={()=>router.push("/(tabs)/vent")}/></View>
 {viewer!=="self"&&<Text style={s.muted}>Read-only audience preview · {viewer==="guest"?"Guest":demoMemberLabel(state,viewer)}</Text>}
 <View testID="explore-feed" style={{gap:12}}>
 {rows.length===0&&<View style={s.card}><Text style={s.body}>No matching conversations.</Text></View>}
 {rows.map(p=><DemoFeedCard key={p.id} post={p} interactive={viewer==="self"}/>)}
 </View>
 </Screen>;
}
export function DemoVent(){
 const {state,dispatch}=useDemo();const params=useLocalSearchParams<{demoEdit?:string}>();
 const [draft,setDraft]=useState<Draft>(()=>({...emptyDraft,mode:state.profile.mode})),[editing,setEditing]=useState<string|null>(null),[preview,setPreview]=useState(false),[notice,setNotice]=useState(""),[discard,setDiscard]=useState<string|null>(null);
 const existing=state.posts.find(p=>p.id===editing&&p.author==="self"&&p.status!=="removed");
 const locked=existing?.status==="published";
 function loadPost(id:string){const p=state.posts.find(x=>x.id===id&&x.author==="self"&&x.status!=="removed");if(!p)return;setDraft({title:p.title,body:p.body,topic:p.topic,mode:p.mode,audience:p.audience,allowed:[...p.allowed]});setEditing(id);setPreview(false);setNotice("");}
 useEffect(()=>{if(typeof params.demoEdit==="string"&&params.demoEdit){loadPost(params.demoEdit);router.setParams({demoEdit:""});}},[params.demoEdit]);
 function update(p:Partial<Draft>){setDraft(d=>({...d,...p}));setPreview(false);setNotice("");}
 function reset(){setDraft({...emptyDraft,mode:state.profile.mode});setEditing(null);setPreview(false);setNotice("");}
 function save(publish:boolean){const error=draftError(draft,publish);if(error){setNotice(error);return;} dispatch({kind:"post",id:editing,draft,publish});reset();if(publish)router.replace("/(tabs)/explore");else setNotice("Practice draft saved. Find it in Your drafts.");}
 const drafts=state.posts.filter(p=>p.author==="self"&&p.status==="draft");
 return <Screen key={preview?"preview":"editor"} title="Vent" tab footer={!preview?<><Message text={notice}/><Button title="Preview my post" primary onPress={()=>{const error=draftError(draft,true);setNotice(error);if(!error)setPreview(true);}}/>{!locked&&<Button title="Save practice draft" variant="quiet" onPress={()=>save(false)}/>}</>:undefined}>
 <View style={s.titleRow}><Text style={[s.muted,{flex:1}]}>Express yourself, on your terms.</Text>{(editing||draft.body||draft.title)&&<Button title="Start a new post" variant="quiet" onPress={reset}/>}</View>
 <Disclosure title="Your drafts" summary={drafts.length+" saved"}>{drafts.length===0&&<Text style={s.muted}>No saved drafts.</Text>}
 {drafts.map(p=><View style={s.card} key={p.id}><Text style={s.body}>{p.title||p.body.slice(0,70)}</Text><Button title="Resume draft" onPress={()=>loadPost(p.id)}/><Button title="Discard draft" onPress={()=>setDiscard(p.id)}/>{discard===p.id&&<><Text style={s.body}>Discard this fictional draft?</Text><Button title="Confirm discard draft" onPress={()=>{dispatch({kind:"removePost",id:p.id});if(editing===p.id)reset();setDiscard(null);}}/><Button title="Keep draft" onPress={()=>setDiscard(null)}/></>}</View>)}</Disclosure>
 {preview?<><View style={s.card}><Text style={s.sub}>Preview your post</Text><Text style={s.muted}>{locked?existing?.label:labelFor(state.profile,draft.mode)} · {draft.topic??"Conversation"}</Text>{!!draft.title&&<Text style={s.sub}>{draft.title}</Text>}<Text style={s.body}>{draft.body}</Text><Text style={s.body}>{draft.audience==="limited"?"Limited audience: only you until a fictional invitation is accepted.":"Community: visible in the fictional community feed."}</Text><Text style={s.body}>{draft.allowed.length?draft.allowed.map(t=>RESPONSE_LABELS[t]).join(" · "):"No responses requested"}</Text></View><Button title={locked?"Save post edits":"Publish practice post"} primary onPress={()=>save(true)}/><Button title="Go back and edit" onPress={()=>setPreview(false)}/></>:<>
 <View style={{gap:8}}><Field label="Write your thoughts" placeholder="What’s on your mind?" value={draft.body} onChange={body=>update({body})} multiline max={2000}/>
 <Field label="Post title (optional)" value={draft.title} onChange={title=>update({title})}/>
 <Text style={[s.muted,{textAlign:"right"}]}>{draft.body.length}/2000 characters</Text></View>
 <Disclosure title="Topic" summary={draft.topic??"Optional"}><View style={s.row}>{[null,...TOPICS].map(t=><Choice key={t??"none"} title={t??"No topic"} selected={t===draft.topic} onPress={()=>update({topic:t})}/>)}</View></Disclosure>
 {locked?<Text style={s.body}>Published identity, audience and response preferences stay unchanged when editing.</Text>:<>
 <Disclosure title="Posting as" summary={labelFor(state.profile,draft.mode)}><IdentityModePicker value={draft.mode} onChange={mode=>update({mode})}/></Disclosure>
 <Disclosure title="Who can see this?" summary={draft.audience==="limited"?"Only you until an invitation is accepted":"Visible to the fictional community"}><Choice title="Limited audience" selected={draft.audience==="limited"} onPress={()=>update({audience:"limited"})}/><Text style={s.muted}>Only you and members whose invitations have been accepted.</Text><Choice title="Community" selected={draft.audience==="community"} onPress={()=>update({audience:"community"})}/><Text style={s.muted}>Visible to the fictional community feed.</Text></Disclosure>
 <Disclosure title="Response preferences" summary={draft.allowed.length?draft.allowed.map(t=>RESPONSE_LABELS[t]).join(" · "):"No responses requested"}>{DEMO_TYPES.map(t=><View key={t} style={{gap:3}}><Choice checkbox title={RESPONSE_LABELS[t]} selected={draft.allowed.includes(t)} onPress={()=>update({allowed:draft.allowed.includes(t)?draft.allowed.filter(x=>x!==t):[...draft.allowed,t]})}/><Text style={s.muted}>{responseColors[t].hint}</Text></View>)}
 {!draft.allowed.length&&<Text style={s.body}>Just let me vent. No responses requested.</Text>}</Disclosure>
 </>}
 </>}{preview&&<Message text={notice}/>}
 </Screen>;
}
export function DemoConversation({id,initialType}:{id:string;initialType?:string}){
 const {state,dispatch}=useDemo();const [type,setType]=useState<ResponseType|null>(()=>state.posts.find(p=>p.id===id)?.allowed.find(t=>t===initialType)??null),[body,setBody]=useState(""),[mode,setMode]=useState<IdentityMode>(state.profile.mode),[parent,setParent]=useState<string|null>(null),[notice,setNotice]=useState(""),[confirm,setConfirm]=useState<string|null>(null);
 const p=state.posts.find(x=>x.id===id),rows=p?visibleReplies(state,p):[],activeParent=rows.find(r=>r.id===parent);
 useEffect(()=>{if(parent&&!activeParent){setParent(null);setType(null);setBody("");}},[parent,activeParent?.id]);
 if(!p||!canRead(state,p)||state.muted.includes(p.author))return <Screen title="Conversation unavailable"><Button title="Return to Explore" onPress={()=>router.replace("/(tabs)/explore")}/></Screen>;
 const canComment=p.allowed.length>0;
 const report=(target:string)=>{dispatch({kind:"report",target,reason:"Fictional safety concern"});setNotice("Practice report recorded locally. Nothing has been sent.");};
 const safety=(r:{author:Reply["author"]})=><View style={s.row}><Button title={state.muted.includes(r.author)?"Unmute member":"Mute member"} onPress={()=>{dispatch({kind:"safety",member:r.author,mode:"mute"});setNotice("Practice mute updated.");}}/><Button title={state.blocked.includes(r.author)?"Unblock member":"Block member"} onPress={()=>{dispatch({kind:"safety",member:r.author,mode:"block"});setNotice("Practice block updated.");}}/></View>;
 function resetComposer(){setParent(null);setType(null);setBody("");}
 function startReply(reply:Reply){if(parent===reply.id)return;setParent(reply.id);setType(p!.allowed.includes(reply.type)?reply.type:null);setBody("");setNotice("");}
 function composer(target:Reply|null){
  const selected=type!==null&&p!.allowed.includes(type);
  return <View testID={target?"inline-reply-composer":"comment-composer"} style={[s.card,{borderColor:"#D5C5E0",borderWidth:1,backgroundColor:"#FCFAFD"}]}>
  <Text style={s.sub}>{target?"Reply to "+target.label:"Add a comment"}</Text>
  <Text style={s.muted}>Choose a response welcomed by the author.</Text>
  {(p!.allowed.includes("perspective")||p!.allowed.includes("advice"))&&<Text style={s.muted}>You don't have to agree. Be candid and challenge ideas respectfully, without attacking the person.</Text>}
  {p!.allowed.map(t=><ResponseChoice key={t} type={t} selected={type===t} onPress={()=>setType(t)}/>)}
  <Disclosure title="Reply identity" summary={labelFor(state.profile,mode)}><IdentityModePicker value={mode} onChange={setMode}/></Disclosure><Field label={target?"Write a respectful reply":"Write response"} value={body} onChange={setBody} multiline max={1000}/>
  {!selected&&<Text style={s.muted}>Select a response type above to send your comment.</Text>}
  <Button title={target?"Add reply":"Send practice response"} primary disabled={!selected||!body.trim()} onPress={()=>{if(type&&selected){dispatch({kind:"reply",postId:p!.id,type,body,parentId:target?.id??null,mode});resetComposer();setNotice("Practice response added.");}}}/>
  {target&&<Button title="Cancel reply" onPress={resetComposer}/>}
  </View>;
 }
 return <Screen title="Conversation">
 <Button title="Return to Explore" variant="quiet" onPress={()=>router.replace("/(tabs)/explore")}/><PostCard post={p}/>
 {canComment?activeParent?<View style={s.card}><Text style={s.body}>Replying to {activeParent.label} in the discussion below.</Text><Button title="Write a new comment" onPress={resetComposer}/></View>:parent?<Text style={s.body}>The selected reply is no longer available.</Text>:composer(null):<View style={s.banner}><Text style={s.body}>The author has requested no responses. You can read this conversation, but commenting is closed.</Text></View>}
 <Text style={s.sub}>Community responses · {rows.length}</Text>
 {!rows.length&&<Text style={s.body}>No responses yet.</Text>}
 {threadRows(rows).map(({reply:r,depth})=><View key={r.id} style={[s.card,depth>0&&{marginLeft:Math.min(depth,2)*12,borderLeftWidth:3,borderLeftColor:responseColors[r.type].ink}]}>
 {r.parentId&&<Text style={s.muted}>Replying to {rows.find(x=>x.id===r.parentId)?.label??"a member"}</Text>}
 <View style={{flexDirection:"row",alignItems:"center",gap:9}}><AvatarPortrait value={visibleAvatar(r.mode,r.label,r.avatar,r.author)} size={37}/><Text style={[s.buttonText,{flex:1}]}>{r.label}{r.author==="self"?" · You":""} · {RESPONSE_LABELS[r.type]}</Text></View><Text style={s.body}>{r.body}</Text>
 <View style={s.row}>
 {canComment&&<Button title={depth?"Reply to reply":"Reply to response"} variant="quiet" onPress={()=>startReply(r)}/>}
 </View>
 <Disclosure title="Response options" menu>{r.author==="self"?<Button title={depth?"Remove reply":"Remove response"} variant="row" onPress={()=>setConfirm(r.id)}/>:<Button title={depth?"Report reply":"Report response"} variant="row" onPress={()=>report(r.id)}/>}
 {r.author!=="self"&&depth===0&&safety(r)}</Disclosure>
 {activeParent?.id===r.id&&canComment&&composer(r)}
 </View>)}
 {canComment&&p.author!=="self"&&p.id in state.followed&&canRead(state,p,"hope")&&!state.blocked.includes("hope")&&!state.muted.includes("hope")&&<Button title="Simulate new discussion response" onPress={()=>{dispatch({kind:"reply",postId:p.id,type:p.allowed[0],body:"A fictional update to this followed conversation.",parentId:null,mode:"pseudonymous",fixture:true});setNotice("Fictional discussion update added.");}}/>}
 {canComment&&p.author==="self"&&canRead(state,p,"hope")&&!state.blocked.includes("hope")&&!state.muted.includes("hope")&&<Button title="Simulate a member response" onPress={()=>{dispatch({kind:"reply",postId:p.id,type:p.allowed[0],body:"Thank you for sharing this practice post.",parentId:null,mode:"pseudonymous",fixture:true});setNotice("Fictional member response added. Check notification preferences.");}}/>}
 <Disclosure title="Conversation options" menu>
 {p.author==="self"?<><Button title="Edit post" onPress={()=>editDemoPost(p.id)}/><Button title="Delete post" onPress={()=>setConfirm("post")}/>{p.audience==="limited"&&<><Text style={s.sub}>Invite a fictional member</Text>{demoPeers(state).map(member=><Button key={member} title={"Invite "+demoMemberLabel(state,member)} disabled={demoPeerBlocked(state,member)||state.invites.some(i=>i.postId===p.id&&i.member===member&&["pending","accepted"].includes(i.status))} onPress={()=>dispatch({kind:"invite",postId:p.id,member})}/>)}<Button title="Manage practice invitations" onPress={()=>router.push("/community-settings")}/></>}</>:<><Button title={p.id in state.followed?"Unfollow discussion":"Follow discussion"} onPress={()=>{dispatch({kind:"followDiscussion",id:p.id,follow:!(p.id in state.followed)});setNotice(p.id in state.followed?"Discussion unfollowed.":"Following this fictional discussion.");}}/>{p.id in state.followed&&<Button title="Manage followed discussions" onPress={()=>router.navigate("/followed-discussions")}/>}<Button title="Report post" onPress={()=>report(p.id)}/>{safety(p)}</>}
 </Disclosure>
 {confirm&&<View style={s.card}><Text style={s.body}>{confirm==="post"?"Remove this practice post?":"Remove this response or reply, including its replies?"}</Text><Button title="Confirm removal" onPress={()=>{if(confirm==="post"){dispatch({kind:"removePost",id:p.id});router.replace("/(tabs)/explore");}else{dispatch({kind:"removeReply",postId:p.id,id:confirm});resetComposer();}setConfirm(null);}}/><Button title="Cancel removal" onPress={()=>setConfirm(null)}/></View>}
 <Message text={notice}/>
 </Screen>;
}

