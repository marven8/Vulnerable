import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Alert,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {router,useFocusEffect,useLocalSearchParams} from "expo-router";
import {DemoConversation} from "../src/demo/community";
import {useAuth} from "../src/auth-context";
import {community,requireCommunityActor} from "../src/community-service";
import {RESPONSE_LABELS,type CommunityPost,type CommunityResponse,type ResponseType} from "../src/community-domain";
import {IdentityModePicker} from "../src/IdentityModePicker";
import type {IdentityMode} from "../src/profile-identity";
import {colors,spacing,radius} from "../src/theme";
function Button({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,disabled&&{opacity:0.55}]}><Text style={s.label}>{title}</Text></Pressable>;}
export default function CommunityPostScreen(){
 const {id}=useLocalSearchParams<{id?:string}>();const {user,loading,demoActive}=useAuth();
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(demoActive&&typeof id==="string")return <DemoConversation key={id} id={id}/>;
 if(typeof id!=="string"||!/^[0-9a-f-]{36}$/i.test(id))return <View style={s.content}><Text>Post unavailable.</Text></View>;
 return <Detail key={id+":"+(user?.id??"guest")} id={id} actor={user?.id??null}/>;
}
function Detail({id,actor}:{id:string;actor:string|null}){
 const [post,setPost]=useState<CommunityPost|null>(null),[responses,setResponses]=useState<CommunityResponse[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 const [body,setBody]=useState(""),[type,setType]=useState<ResponseType|null>(null),[mode,setMode]=useState<IdentityMode>("anonymous"),[invite,setInvite]=useState(""),[busy,setBusy]=useState(false);
 const inFlight=useRef(false),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useFocusEffect(useCallback(()=>{let active=true;setLoading(true);setError("");void Promise.all([community.post(id),community.responses(id)]).then(([p,r])=>{if(active){setPost(p);setResponses(p?r:[]);}}).catch(e=>{if(active){setPost(null);setResponses([]);setError(e.message??"Could not load post.");}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[id,refresh]));
 const act=async(work:()=>Promise<unknown>,after?:()=>void)=>{
  if(!actor||inFlight.current)return;
  inFlight.current=true;setBusy(true);
  try{await requireCommunityActor(actor);if(!mounted.current)return;await work();if(mounted.current){after?.();setRefresh(x=>x+1);}}catch(e){if(mounted.current)Alert.alert("Request not completed",e instanceof Error?e.message:"Try again.");}finally{inFlight.current=false;if(mounted.current)setBusy(false);}
 };
 const confirm=(title:string,message:string,work:()=>Promise<unknown>)=>Alert.alert(title,message,[{text:"Cancel",style:"cancel"},{text:"Confirm",style:"destructive",onPress:()=>void act(work)}]);
 const report=(response:string|null)=>Alert.alert("Report content","Choose the reason. Reports are recorded for review; no immediate response is guaranteed.",[
  {text:"Harassment",onPress:()=>void act(()=>community.report(id,response,"harassment"),()=>Alert.alert("Report recorded","Your report has been recorded."))},
  {text:"Safety concern",onPress:()=>void act(()=>community.report(id,response,"safety"),()=>Alert.alert("Report recorded","Your report has been recorded."))},
  {text:"Spam or other",onPress:()=>void act(()=>community.report(id,response,"other"),()=>Alert.alert("Report recorded","Your report has been recorded."))},
  {text:"Cancel",style:"cancel"}
 ]);
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(!post)return <View style={s.content}><Text style={s.label}>{error||"This conversation is unavailable."}</Text><Button title="Return to Explore" onPress={()=>router.replace("/(tabs)/explore")}/><Button title="Try again" onPress={()=>setRefresh(n=>n+1)}/></View>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <View style={s.card}><Text accessibilityRole="header" style={s.heading}>{post.publicLabel}{post.isMine?" · You":""}</Text><Text style={s.body}>{post.topic??"Conversation"} · {post.audience==="limited"?"Limited audience":"Community"}</Text><Text style={s.body}>{post.body}</Text><Text style={s.small}>{post.allowedResponses.length?"Welcomes: "+post.allowedResponses.map(t=>RESPONSE_LABELS[t]).join(", "):"No responses requested"}</Text></View>
  {actor&&post.isMine&&<><Button disabled={busy} title="Remove post" onPress={()=>confirm("Remove this post?","It will no longer be visible in the community.",()=>community.removePost(id))}/>{post.audience==="limited"&&<View style={s.card}><Text style={s.label}>Invite a member</Text><Text style={s.small}>Enter their exact visible pseudonymous username. They must accept before viewing.</Text><TextInput accessibilityLabel="Member username" value={invite} onChangeText={setInvite} maxLength={24} autoCapitalize="none" style={s.input}/><Button disabled={busy||!invite.trim()} title="Send invitation" onPress={()=>void act(()=>community.invite(id,invite),()=>{setInvite("");Alert.alert("Invitation requested","Manage invitations in Community settings.");})}/><Button title="Manage invitations" onPress={()=>router.push("/community-settings" as never)}/></View>}</>}
  {actor&&!post.isMine&&<View style={s.card}><Button disabled={busy} title="Report post" onPress={()=>report(null)}/><Button disabled={busy} title="Block author" onPress={()=>confirm("Block this member?","Their community content and your content will be hidden from each other while signed in. Limited invitations are revoked.",()=>community.block(id))}/></View>}
  <Text accessibilityRole="header" style={s.heading}>Responses</Text>
  {responses.length?responses.map(r=><View key={r.id} style={s.card}><Text style={s.label}>{r.publicLabel}{r.isMine?" · You":""}</Text><Text style={s.small}>{RESPONSE_LABELS[r.responseType]}</Text><Text style={s.body}>{r.body}</Text>{actor&&(r.isMine?<Button disabled={busy} title="Remove response" onPress={()=>confirm("Remove response?","This response will no longer be visible.",()=>community.removeResponse(r.id))}/> : <><Button disabled={busy} title="Report response" onPress={()=>report(r.id)}/><Button disabled={busy} title="Block responder" onPress={()=>confirm("Block this member?","Their community content and yours will be hidden from each other while signed in.",()=>community.block(id,r.id))}/></>)}</View>):<Text style={s.body}>No visible responses yet.</Text>}
  {actor&&post.allowedResponses.length>0?<View style={s.card}><Text style={s.label}>Respond as requested</Text>{post.allowedResponses.map(t=><Button key={t} title={(type===t?"✓ ":"")+RESPONSE_LABELS[t]} disabled={busy} onPress={()=>setType(t)}/>)}<IdentityModePicker value={mode} onChange={setMode}/><TextInput accessibilityLabel="Write response" multiline value={body} onChangeText={setBody} maxLength={1000} editable={!busy} style={[s.input,{minHeight:100}]} placeholder="Write with care…"/><Button title={busy?"Working…":"Send response"} disabled={busy||!type||!body.trim()} onPress={()=>{if(type)void act(()=>community.reply(actor,post,body,type,mode),()=>setBody(""));}}/></View>:!actor&&post.allowedResponses.length>0?<Button title="Sign in to respond" onPress={()=>router.push("/sign-in")}/>:null}
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,gap:spacing.md,paddingBottom:spacing.xxl},heading:{fontSize:22,fontWeight:"700",color:colors.dark},label:{fontSize:16,fontWeight:"700",color:colors.dark},body:{fontSize:16,lineHeight:23,color:colors.dark},small:{fontSize:12,lineHeight:18,color:colors.dark},card:{padding:spacing.lg,gap:spacing.sm,backgroundColor:colors.white,borderRadius:radius.large,borderColor:colors.border,borderWidth:1},button:{padding:spacing.md,borderRadius:radius.medium,backgroundColor:colors.lavender,minHeight:44},input:{backgroundColor:colors.background,borderRadius:radius.medium,padding:spacing.md,color:colors.dark,borderColor:colors.border,borderWidth:1}});
