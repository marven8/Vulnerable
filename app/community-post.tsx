import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {router,useFocusEffect,useLocalSearchParams} from "expo-router";
import {DemoConversation} from "../src/demo/community";
import {followedDiscussions} from "../src/followed-discussions";
import {useAuth} from "../src/auth-context";
import {createMemberMutation} from "../src/member-mutation";
import {CollectionControls} from "../src/CollectionControls";
import {usePagedCollection} from "../src/use-paged-collection";
import {collectionAccessLost,type CollectionCursor} from "../src/collection-pages";
import {community,requireCommunityActor,type ResponseGroup} from "../src/community-service";
import {RESPONSE_LABELS,type CommunityPost,type CommunityResponse,type ResponseType} from "../src/community-domain";
import {IdentityModePicker} from "../src/IdentityModePicker";
import type {IdentityMode} from "../src/profile-identity";
import {EXPLORE_TOPICS} from "../src/recovered-screen-content";
import {colors,spacing,radius} from "../src/theme";
function Button({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,disabled&&{opacity:0.55}]}><Text style={s.label}>{title}</Text></Pressable>;}
export default function CommunityPostScreen(){
 const {id,responseType}=useLocalSearchParams<{id?:string;responseType?:string}>();const {user,loading,demoActive,demoAccountId}=useAuth();
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(demoActive&&typeof id==="string")return <DemoConversation key={(demoAccountId??"practice")+":"+id} id={id} initialType={typeof responseType==="string"?responseType:undefined}/>;
 if(typeof id!=="string"||!/^[0-9a-f-]{36}$/i.test(id))return <View style={s.content}><Text>Post unavailable.</Text></View>;
 return <Detail key={id+":"+(user?.id??"guest")} id={id} actor={user?.id??null}/>;
}
function Detail({id,actor}:{id:string;actor:string|null}){
 const [post,setPost]=useState<CommunityPost|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 const [body,setBody]=useState(""),[type,setType]=useState<ResponseType|null>(null),[mode,setMode]=useState<IdentityMode>("anonymous"),[invite,setInvite]=useState(""),[busy,setBusy]=useState(false);
 const [parent,setParent]=useState<string|null>(null),[notice,setNotice]=useState(""),[editor,setEditor]=useState<{title:string;body:string;topic:string|null;revision:number}|null>(null);
 const [confirmation,setConfirmation]=useState<{title:string;message:string;work:()=>Promise<unknown>}|null>(null),[reportTarget,setReportTarget]=useState<string|null|undefined>(undefined);
 const [following,setFollowing]=useState<boolean|null>(null);
 useFocusEffect(useCallback(()=>{let active=true;setFollowing(null);if(actor)void followedDiscussions.has(actor,id).then(value=>{if(active)setFollowing(value);}).catch(()=>{});return()=>{active=false;};},[actor,id,refresh]));
 const inFlight=useRef(false),mounted=useRef(false);
 const [responseMutation]=useState(createMemberMutation);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const spotlight=useRef<string|null>(null);
 useFocusEffect(useCallback(()=>{let active=true;setLoading(true);setPost(null);setError("");void community.post(id).then(p=>{if(active)setPost(p);}).catch(e=>{if(active)setError(e instanceof Error?e.message:"Could not load post.");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[id,refresh]));
 const fetchResponses=useCallback(async(cursor:CollectionCursor|null)=>{
  const page=await community.responses(id,cursor);
  // Preserve a deliberately selected older root after sending its reply.
  if(!cursor&&spotlight.current&&!page.items.some(r=>r.id===spotlight.current)){
   const focus=await community.responses(id,null,spotlight.current);
   if(focus.items.length)page.items.unshift(...focus.items);
  }
  return page;
 },[id,refresh]);
 const responsePage=usePagedCollection(fetchResponses,!!post&&!loading),responses=responsePage.items;
 const act=async(work:()=>Promise<unknown>,after?:()=>void)=>{
  if(!actor||inFlight.current)return;
  inFlight.current=true;setBusy(true);
  try{await requireCommunityActor(actor);if(!mounted.current)return;await work();if(mounted.current){after?.();setRefresh(x=>x+1);}}catch(e){if(mounted.current)setNotice("Request not completed. "+(e instanceof Error?e.message:"Try again."));}finally{inFlight.current=false;if(mounted.current)setBusy(false);}
 };
 const confirm=(title:string,message:string,work:()=>Promise<unknown>)=>setConfirmation({title,message,work});
 const report=(response:string|null)=>setReportTarget(response);
 const reportReason=(reason:"harassment"|"safety"|"spam"|"other")=>{
   if(reportTarget===undefined)return;
   void act(()=>community.report(id,reportTarget,reason),()=>{setReportTarget(undefined);setNotice("Report recorded for review. No immediate response is guaranteed.");});
 };
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(!post||collectionAccessLost(responsePage.error))return <View style={s.content}><Text style={s.label}>{error||"This conversation is unavailable."}</Text><Button title="Return to Explore" onPress={()=>router.replace("/(tabs)/explore")}/><Button title="Try again" onPress={()=>setRefresh(n=>n+1)}/></View>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <View style={s.card}><Text accessibilityRole="header" style={s.heading}>{post.publicLabel}{post.isMine?" · You":""}</Text><Text style={s.body}>{post.topic??"Conversation"} · {post.audience==="limited"?"Limited audience":"Community"}</Text>{!!post.title&&<Text style={s.heading}>{post.title}</Text>}<Text style={s.body}>{post.body}</Text>{post.revision>1&&<Text style={s.small}>Edited</Text>}<Text style={s.small}>{post.allowedResponses.length?"Welcomes: "+post.allowedResponses.map(t=>RESPONSE_LABELS[t]).join(", "):"No responses requested"}</Text></View>
  {actor&&post.isMine&&<><Button disabled={busy} title="Edit post" onPress={()=>{setEditor({title:post.title??"",body:post.body,topic:post.topic,revision:post.revision});setNotice("");}}/>{editor&&<View style={s.card}><Text style={s.label}>Edit your post</Text><Text style={s.small}>Identity, audience and requested response types cannot be changed.</Text><TextInput accessibilityLabel="Edit post title" value={editor.title} editable={!busy} onChangeText={title=>setEditor(e=>e?{...e,title}:e)} maxLength={100} style={s.input}/><TextInput accessibilityLabel="Edit post body" value={editor.body} editable={!busy} onChangeText={body=>setEditor(e=>e?{...e,body}:e)} multiline maxLength={2000} style={[s.input,{minHeight:100}]}/><Text style={s.label}>Topic</Text>{[null,...EXPLORE_TOPICS].map(topic=><Button key={topic??"none"} title={(editor.topic===topic?"✓ ":"")+(topic??"No topic")} onPress={()=>setEditor(e=>e?{...e,topic}:e)} disabled={busy}/>)}<Button title="Save post changes" disabled={busy||!editor.body.trim()} onPress={()=>void act(()=>community.edit(actor,{...post,revision:editor.revision},editor),()=>{setEditor(null);setNotice("Post updated.");})}/><Button title="Cancel edit" disabled={busy} onPress={()=>setEditor(null)}/></View>}<Button disabled={busy} title="Remove post" onPress={()=>confirm("Remove this post?","It will no longer be visible in the community.",()=>community.removePost(id))}/>{post.audience==="limited"&&<View style={s.card}><Text style={s.label}>Invite a member</Text><Text style={s.small}>Enter their exact visible pseudonymous username. They must accept before viewing.</Text><TextInput accessibilityLabel="Member username" value={invite} editable={!busy} onChangeText={setInvite} maxLength={24} autoCapitalize="none" style={s.input}/><Button disabled={busy||!invite.trim()} title="Send invitation" onPress={()=>void act(()=>community.invite(id,invite),()=>{setInvite("");setNotice("Invitation requested. Manage invitations in Community settings.");})}/><Button title="Manage invitations" onPress={()=>router.push("/community-settings" as never)}/></View>}</>}
  {actor&&!post.isMine&&<View style={s.card}>{following!==null&&<Button title={following?"Unfollow discussion":"Follow discussion"} disabled={busy} onPress={()=>void act(()=>followedDiscussions.set(actor,id,!following),()=>setNotice(following?"Discussion unfollowed.":"Following this discussion. Updates appear in Activity."))}/>}{following&&<Button title="Manage followed discussions" onPress={()=>router.navigate("/followed-discussions")}/>}<Button disabled={busy} title="Report post" onPress={()=>report(null)}/><Button title="Mute author" disabled={busy} onPress={()=>confirm("Mute this member?","Their posts and responses will be hidden from your view. You can unmute in settings.",()=>community.mute(actor,id))}/><Button disabled={busy} title="Block author" onPress={()=>confirm("Block this member?","Their community content and your content will be hidden from each other while signed in. Limited invitations are revoked.",()=>community.block(id))}/></View>}
  <Text accessibilityRole="header" style={s.heading}>Responses</Text>
  <Text style={s.small}>Newest responses first. Replies can be expanded within each response.</Text>
  {responses.length?responses.map(r=><View key={r.id} style={s.card}>
   <ResponseContent r={r}/>
   {actor&&post.allowedResponses.length>0&&<Button title="Reply to response" disabled={busy} onPress={()=>{setParent(r.id);setType(post.allowedResponses.includes(r.responseType)?r.responseType:post.allowedResponses[0]);setNotice("");}}/>}
   {actor&&(r.isMine?<Button disabled={busy} title="Remove response" onPress={()=>confirm("Remove response?","This response and its replies will no longer be visible.",()=>community.removeResponse(r.id))}/>:<><Button disabled={busy} title="Report response" onPress={()=>report(r.id)}/><Button title="Mute responder" disabled={busy} onPress={()=>void act(()=>community.mute(actor,id,r.id))}/><Button disabled={busy} title="Block responder" onPress={()=>confirm("Block this member?","Their community content and yours will be hidden from each other while signed in.",()=>community.block(id,r.id))}/></>)}
   <PagedReplies postId={id} group={r} busy={busy} render={child=><View key={child.id} style={{borderLeftWidth:2,borderLeftColor:colors.lavender,paddingLeft:spacing.md,gap:spacing.sm}}><ResponseContent r={child}/>{actor&&(child.isMine?<Button title="Remove reply" disabled={busy} onPress={()=>confirm("Remove reply?","This reply will no longer be visible.",()=>community.removeResponse(child.id))}/>:<><Button title="Report reply" disabled={busy} onPress={()=>report(child.id)}/><Button title="Mute responder" disabled={busy} onPress={()=>void act(()=>community.mute(actor,id,child.id))}/><Button title="Block responder" disabled={busy} onPress={()=>confirm("Block this member?","Their community content and yours will be hidden from each other while signed in.",()=>community.block(id,child.id))}/></>)}</View>}/>
  </View>):!responsePage.loading&&!responsePage.error?<Text style={s.body}>No visible responses yet.</Text>:null}
  <CollectionControls loading={responsePage.loading} error={responsePage.error} pageError={responsePage.pageError} hasMore={!!responsePage.next} loadingMore={responsePage.loadingMore} disabled={busy} retry={responsePage.refresh} more={()=>void responsePage.more()} label="Load older responses"/>
  <Button title="Refresh conversation" disabled={busy||responsePage.loading} onPress={()=>{spotlight.current=null;setRefresh(n=>n+1);}}/>
  {confirmation&&<View style={s.card}><Text style={s.label}>{confirmation.title}</Text><Text style={s.body}>{confirmation.message}</Text><Button title="Confirm" disabled={busy} onPress={()=>{const work=confirmation.work;setConfirmation(null);void act(work);}}/><Button title="Cancel" onPress={()=>setConfirmation(null)}/></View>}
  {reportTarget!==undefined&&<View style={s.card}><Text style={s.label}>Report content</Text><Text style={s.body}>Choose a reason. Reports are recorded for review; no immediate response is guaranteed.</Text>{(["harassment","safety","spam","other"] as const).map(reason=><Button key={reason} title={reason==="safety"?"Safety concern":reason[0].toUpperCase()+reason.slice(1)} disabled={busy} onPress={()=>reportReason(reason)}/>)}<Button title="Cancel report" onPress={()=>setReportTarget(undefined)}/></View>}
  {!!notice&&<Text accessibilityRole="alert" style={s.body}>{notice}</Text>}
  {actor&&post.allowedResponses.length>0?<View style={s.card}><Text style={s.label}>{parent?"Reply to selected response":"Respond as requested"}</Text>{parent&&<Button title="Cancel reply" disabled={busy} onPress={()=>{setParent(null);setBody("");}}/>}{post.allowedResponses.map(t=><Button key={t} title={(type===t?"✓ ":"")+RESPONSE_LABELS[t]} disabled={busy} onPress={()=>setType(t)}/>)}<IdentityModePicker disabled={busy} value={mode} onChange={setMode}/><TextInput accessibilityLabel="Write response" multiline value={body} onChangeText={setBody} maxLength={1000} editable={!busy} style={[s.input,{minHeight:100}]} placeholder="Write with care…"/><Button title={busy?"Working…":parent?"Send reply":"Send response"} disabled={busy||!type||!body.trim()||!!parent&&!responses.some(r=>r.id===parent&&!r.parentResponseId)} onPress={()=>{if(type)void act(()=>community.reply(actor,post,body,type,mode,parent,responseMutation),()=>{spotlight.current=parent;setBody("");setParent(null);setNotice("Response added.");});}}/></View>:!actor&&post.allowedResponses.length>0?<Button title="Sign in to respond" onPress={()=>router.push("/sign-in")}/>:null}
 </ScrollView>;
}
function PagedReplies({postId,group,busy,render}:{postId:string;group:ResponseGroup;busy:boolean;render:(child:CommunityResponse)=>React.ReactNode}){
 const first=useRef(true);
 const fetch=useCallback((cursor:CollectionCursor|null)=>{if(!cursor&&first.current){first.current=false;return Promise.resolve(group.replyPage);}return community.replies(postId,group.id,cursor);},[postId,group.id,group.replyPage]);
 const page=usePagedCollection(fetch);
 return <View style={{gap:spacing.sm}}>{page.items.map(render)}<CollectionControls loading={page.loading} error={page.error} pageError={page.pageError} hasMore={!!page.next} loadingMore={page.loadingMore} disabled={busy} retry={page.refresh} more={()=>void page.more()} label="Load older replies"/></View>;
}
function ResponseContent({r}:{r:CommunityResponse}){return <><Text style={s.label}>{r.publicLabel}{r.isMine?" · You":""}</Text><Text style={s.small}>{RESPONSE_LABELS[r.responseType]}</Text><Text style={s.body}>{r.body}</Text></>;}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,gap:spacing.md,paddingBottom:spacing.xxl},heading:{fontSize:22,fontWeight:"700",color:colors.dark},label:{fontSize:16,fontWeight:"700",color:colors.dark},body:{fontSize:16,lineHeight:23,color:colors.dark},small:{fontSize:12,lineHeight:18,color:colors.dark},card:{padding:spacing.lg,gap:spacing.sm,backgroundColor:colors.white,borderRadius:radius.large,borderColor:colors.border,borderWidth:1},button:{padding:spacing.md,borderRadius:radius.medium,backgroundColor:colors.lavender,minHeight:44},input:{backgroundColor:colors.background,borderRadius:radius.medium,padding:spacing.md,color:colors.dark,borderColor:colors.border,borderWidth:1}});
