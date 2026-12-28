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
import {Button,Choice,Field,Message,Screen,dateLabel,s} from "./ui";
const TOPICS=[...EXPLORE_TOPICS,"Stress","Grief","Mental wellness"];
export function openDemoPost(id:string){router.push({pathname:"/community-post",params:{id}} as never);}
function editDemoPost(id:string){router.push({pathname:"/(tabs)/vent",params:{demoEdit:id}} as never);}
function PostCard({post,children}:{post:Post;children?:React.ReactNode}){
 const {state}=useDemo();
 return <View style={s.card}>
 <Text style={s.muted}>{post.label}{post.author==="self"?" · You":""} · {post.topic??"Conversation"} · {dateLabel(post.createdAt)}</Text>
 {!!post.title&&<Text style={s.sub}>{post.title}</Text>}<Text style={s.body}>{post.body}</Text>
 <Text style={s.muted}>{post.audience==="limited"?"Limited audience (simulation)":"Community (simulation)"} · {visibleReplies(state,post).length} responses and replies</Text>
 <Text style={s.muted}>{post.allowed.length?"Welcomes: "+post.allowed.map(t=>RESPONSE_LABELS[t]).join(", "):"No responses requested"}</Text>{children}
 </View>;
}
export function DemoExplore(){
 const {state}=useDemo();const [query,setQuery]=useState(""),[topic,setTopic]=useState<string|null>(null),[viewer,setViewer]=useState<Viewer>("self"),[mine,setMine]=useState(false),[publishedNotice,setPublishedNotice]=useState(false);
 const params=useLocalSearchParams<{freshPost?:string}>();
 useEffect(()=>{if(params.freshPost){setQuery("");setTopic(null);setViewer("self");setMine(false);setPublishedNotice(true);router.setParams({freshPost:""});}},[params.freshPost]);
 const rows=visiblePosts(state,viewer,topic,query).filter(p=>viewer!=="self"||!mine||p.author==="self");
 return <Screen title="Explore">
 <Button title="Explore professional support" onPress={()=>router.push("/providers")}/>
 <Button title="Invitations, safety and notifications" onPress={()=>router.push("/community-settings")}/>
 <Button title="Share what's on your mind" onPress={()=>router.push("/(tabs)/vent")} primary/>
 {publishedNotice&&<View style={s.banner}><Text accessibilityRole="alert" style={s.body}>Your vent is published. Find it here in Explore.</Text><Button title="Dismiss publication notice" onPress={()=>setPublishedNotice(false)}/></View>}
 <Text style={s.sub}>Community conversations</Text><Text style={s.body}>Published vents appear here. Saved drafts stay in Vent.</Text>
 {viewer==="self"&&<Choice checkbox title="My published vents" selected={mine} onPress={()=>{setMine(v=>!v);setTopic(null);setQuery("");}}/>}
 <Field label="Search conversations" value={query} onChange={setQuery}/>
 <View style={s.row}>{[null,...TOPICS].map(t=><Choice key={t??"all"} title={t??"All topics"} selected={topic===t} onPress={()=>setTopic(t)}/>)}</View>
 <Text style={s.body}>Preview audience (read-only for other viewers)</Text>
 <View style={s.row}>{(["self","guest","river","hope"] as Viewer[]).map(v=><Choice key={v} title={v==="guest"?"Guest view":v==="self"?"My view":demoMemberLabel(state,v)+" view"} selected={viewer===v} onPress={()=>setViewer(v)}/>)}</View>
 {rows.length===0&&<Text style={s.body}>No matching conversations.</Text>}
 {rows.map(p=><PostCard key={p.id} post={p}>{viewer==="self"&&<Button title="Open conversation" onPress={()=>openDemoPost(p.id)}/>}</PostCard>)}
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
 function save(publish:boolean){const error=draftError(draft,publish);if(error){setNotice(error);return;} dispatch({kind:"post",id:editing,draft,publish});reset();if(publish)router.replace({pathname:"/(tabs)/explore",params:{freshPost:String(Date.now())}} as never);else setNotice("Practice draft saved. Find it below.");}
 return <Screen title="Let it out.">
 <Text style={s.body}>Share only what you feel comfortable sharing. Use fictional writing for this demonstration.</Text>
 <Button title="Start a new post" onPress={reset}/>
 <Text style={s.sub}>Your drafts</Text><Text style={s.body}>Drafts are unpublished and only available to this practice account. Published vents appear in Explore.</Text><Button title="View published vents in Explore" onPress={()=>router.push("/(tabs)/explore")}/>
 {state.posts.filter(p=>p.author==="self"&&p.status==="draft").length===0&&<Text style={s.muted}>No saved drafts yet.</Text>}
 {state.posts.filter(p=>p.author==="self"&&p.status==="draft").map(p=><View style={s.card} key={p.id}><Text style={s.body}>{p.title||p.body.slice(0,70)}</Text><Button title="Resume draft" onPress={()=>loadPost(p.id)}/><Button title="Discard draft" onPress={()=>setDiscard(p.id)}/>{discard===p.id&&<><Text style={s.body}>Discard this fictional draft?</Text><Button title="Confirm discard draft" onPress={()=>{dispatch({kind:"removePost",id:p.id});if(editing===p.id)reset();setDiscard(null);}}/><Button title="Keep draft" onPress={()=>setDiscard(null)}/></>}</View>)}
 {preview?<><View style={s.card}><Text style={s.sub}>Preview your post</Text><Text style={s.muted}>{locked?existing?.label:labelFor(state.profile,draft.mode)} · {draft.topic??"Conversation"}</Text>{!!draft.title&&<Text style={s.sub}>{draft.title}</Text>}<Text style={s.body}>{draft.body}</Text><Text style={s.body}>{draft.audience==="limited"?"Limited audience: only you until a fictional invitation is accepted.":"Community: visible in the fictional community feed."}</Text><Text style={s.body}>{draft.allowed.length?draft.allowed.map(t=>RESPONSE_LABELS[t]).join(" · "):"No responses requested"}</Text></View><Button title={locked?"Save post edits":"Publish practice post"} primary onPress={()=>save(true)}/><Button title="Go back and edit" onPress={()=>setPreview(false)}/></>:<>
 <Field label="Post title (optional)" value={draft.title} onChange={title=>update({title})}/>
 <Field label="Write your thoughts" value={draft.body} onChange={body=>update({body})} multiline max={2000}/>
 <Text style={s.muted}>{draft.body.length}/2000 characters</Text>
 <Text style={s.sub}>Topic</Text><View style={s.row}>{[null,...TOPICS].map(t=><Choice key={t??"none"} title={t??"No topic"} selected={t===draft.topic} onPress={()=>update({topic:t})}/>)}</View>
 {locked?<Text style={s.body}>Published identity, audience and response preferences stay unchanged when editing.</Text>:<>
 <Text style={s.sub}>Identity for this post</Text><IdentityModePicker value={draft.mode} onChange={mode=>update({mode})}/><Text style={s.body}>Shown as: {labelFor(state.profile,draft.mode)}</Text>
 <Text style={s.sub}>Intended audience</Text><Choice title="Limited audience" selected={draft.audience==="limited"} onPress={()=>update({audience:"limited"})}/><Choice title="Community" selected={draft.audience==="community"} onPress={()=>update({audience:"community"})}/>
 <Text style={s.sub}>Responses you welcome</Text>{DEMO_TYPES.map(t=><Choice key={t} checkbox title={RESPONSE_LABELS[t]} selected={draft.allowed.includes(t)} onPress={()=>update({allowed:draft.allowed.includes(t)?draft.allowed.filter(x=>x!==t):[...draft.allowed,t]})}/>)}
 {!draft.allowed.length&&<Text style={s.body}>No responses requested.</Text>}
 </>}
 {!locked&&<Button title="Save practice draft" onPress={()=>save(false)}/>}
 <Button title="Preview my post" primary onPress={()=>{const error=draftError(draft,true);setNotice(error);if(!error)setPreview(true);}}/>
 </>}<Message text={notice}/>
 </Screen>;
}
export function DemoConversation({id}:{id:string}){
 const {state,dispatch}=useDemo();const [type,setType]=useState<ResponseType|null>(null),[body,setBody]=useState(""),[mode,setMode]=useState<IdentityMode>(state.profile.mode),[parent,setParent]=useState<string|null>(null),[notice,setNotice]=useState(""),[confirm,setConfirm]=useState<string|null>(null);
 const p=state.posts.find(x=>x.id===id);
 if(!p||!canRead(state,p)||state.muted.includes(p.author))return <Screen title="Conversation unavailable"><Button title="Return to Explore" onPress={()=>router.replace("/(tabs)/explore")}/></Screen>;
 const rows=visibleReplies(state,p);
 const report=(target:string)=>{dispatch({kind:"report",target,reason:"Fictional safety concern"});setNotice("Practice report recorded locally. Nothing has been sent.");};
 const safety=(r:{author:Reply["author"]})=><View style={s.row}><Button title={state.muted.includes(r.author)?"Unmute member":"Mute member"} onPress={()=>{dispatch({kind:"safety",member:r.author,mode:"mute"});setNotice("Practice mute updated.");}}/><Button title={state.blocked.includes(r.author)?"Unblock member":"Block member"} onPress={()=>{dispatch({kind:"safety",member:r.author,mode:"block"});setNotice("Practice block updated.");}}/></View>;
 return <Screen title="Conversation">
 <Button title="Return to Explore" onPress={()=>router.replace("/(tabs)/explore")}/><PostCard post={p}>
 {p.author==="self"?<><Button title="Edit post" onPress={()=>editDemoPost(p.id)}/><Button title="Delete post" onPress={()=>setConfirm("post")}/>{p.audience==="limited"&&<><Text style={s.sub}>Invite a fictional member</Text>{demoPeers(state).map(member=><Button key={member} title={"Invite "+demoMemberLabel(state,member)} disabled={demoPeerBlocked(state,member)||state.invites.some(i=>i.postId===p.id&&i.member===member&&["pending","accepted"].includes(i.status))} onPress={()=>dispatch({kind:"invite",postId:p.id,member})}/>)}<Button title="Manage practice invitations" onPress={()=>router.push("/community-settings")}/></>}</>:<><Button title={p.id in state.followed?"Unfollow discussion":"Follow discussion"} onPress={()=>{dispatch({kind:"followDiscussion",id:p.id,follow:!(p.id in state.followed)});setNotice(p.id in state.followed?"Discussion unfollowed.":"Following this fictional discussion.");}}/>{p.id in state.followed&&<Button title="Manage followed discussions" onPress={()=>router.navigate("/followed-discussions")}/>}<Button title="Report post" onPress={()=>report(p.id)}/>{safety(p)}</>}
 </PostCard>
 <Text style={s.sub}>Community responses</Text>
 {!rows.length&&<Text style={s.body}>No responses yet.</Text>}
 {rows.filter(r=>r.parentId===null).map(r=><View style={s.card} key={r.id}><Text style={s.buttonText}>{r.label} · {RESPONSE_LABELS[r.type]}</Text><Text style={s.body}>{r.body}</Text><View style={s.row}>
 {p.allowed.length>0&&<Button title="Reply to response" onPress={()=>{setParent(r.id);setType(p.allowed.includes(r.type)?r.type:p.allowed[0]);setNotice("");}}/>}
 {r.author==="self"?<Button title="Remove response" onPress={()=>setConfirm(r.id)}/>:<Button title="Report response" onPress={()=>report(r.id)}/>}</View>{r.author!=="self"&&safety(r)}
 {rows.filter(child=>child.parentId===r.id).map(child=><View key={child.id} style={s.reply}><Text style={s.buttonText}>{child.label} · {RESPONSE_LABELS[child.type]}</Text><Text style={s.body}>{child.body}</Text>{child.author==="self"?<Button title="Remove reply" onPress={()=>setConfirm(child.id)}/>:<Button title="Report reply" onPress={()=>report(child.id)}/>}</View>)}</View>)}
 {confirm&&<View style={s.card}><Text style={s.body}>{confirm==="post"?"Remove this practice post?":"Remove this response or reply?"}</Text><Button title="Confirm removal" onPress={()=>{if(confirm==="post"){dispatch({kind:"removePost",id:p.id});router.replace("/(tabs)/explore");}else dispatch({kind:"removeReply",postId:p.id,id:confirm});setConfirm(null);}}/><Button title="Cancel removal" onPress={()=>setConfirm(null)}/></View>}
 {p.allowed.length===0?<Text style={s.body}>The author has requested no responses.</Text>:<View style={s.card}><Text style={s.sub}>{parent?"Reply to selected response":"Add a response"}</Text>{parent&&<Button title="Cancel reply" onPress={()=>{setParent(null);setBody("");}}/>}
 {p.allowed.map(t=><Choice key={t} title={RESPONSE_LABELS[t]} selected={type===t} onPress={()=>setType(t)}/>)}
 <IdentityModePicker value={mode} onChange={setMode}/><Field label={parent?"Write a respectful reply":"Write response"} value={body} onChange={setBody} multiline max={1000}/>
 <Button title={parent?"Add reply":"Send practice response"} primary disabled={!type||!p.allowed.includes(type)||!body.trim()||(!!parent&&!rows.some(r=>r.id===parent))} onPress={()=>{if(type){dispatch({kind:"reply",postId:p.id,type,body,parentId:parent,mode});setBody("");setParent(null);setNotice("Practice response added.");}}}/>
 {p.author!=="self"&&p.id in state.followed&&canRead(state,p,"hope")&&!state.blocked.includes("hope")&&!state.muted.includes("hope")&&<Button title="Simulate new discussion response" onPress={()=>{dispatch({kind:"reply",postId:p.id,type:p.allowed[0],body:"A fictional update to this followed conversation.",parentId:null,mode:"pseudonymous",fixture:true});setNotice("Fictional discussion update added.");}}/>}
 {p.author==="self"&&canRead(state,p,"hope")&&!state.blocked.includes("hope")&&<Button title="Simulate a member response" onPress={()=>{dispatch({kind:"reply",postId:p.id,type:p.allowed[0],body:"Thank you for sharing this practice post.",parentId:null,mode:"pseudonymous",fixture:true});setNotice("Fictional member response added. Check notification preferences.");}}/>}
 </View>}
 <Message text={notice}/>
 </Screen>;
}
