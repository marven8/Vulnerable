import { withFocusedWebTab } from "../../src/focused-web-tab";
import React,{useCallback,useEffect,useRef,useState} from "react";
import {Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {router} from "expo-router";
import {DemoVent} from "../../src/demo/community";
import {useAuth} from "../../src/auth-context";
import {IdentityModePicker} from "../../src/IdentityModePicker";
import type {IdentityMode} from "../../src/profile-identity";
import {POST_AUDIENCE_OPTIONS,describePostAudience,type PostAudience} from "../../src/post-audience";
import {EXPLORE_TOPICS,getVentPreviewResult,VENT_MAX_LENGTH} from "../../src/recovered-screen-content";
import {usePagedCollection} from "../../src/use-paged-collection";
import {CollectionControls} from "../../src/CollectionControls";
import type {CollectionCursor} from "../../src/collection-pages";
import {createMemberMutation} from "../../src/member-mutation";
import {community,communityConfigured} from "../../src/community-service";
import {RESPONSE_TYPES,RESPONSE_LABELS,type ResponseType,type SavedDraft,type DraftVersion} from "../../src/community-domain";
import {colors,spacing,radius} from "../../src/theme";

function VentScreen(){
 const {user,loading,demoActive,demoAccountId}=useAuth();
 if(loading)return <View style={s.content}><Text>Checking your session…</Text></View>;
 if(demoActive)return <DemoVent key={demoAccountId??"practice"}/>;
 return <VentComposer key={user?.id??"guest"} actor={user?.id??null}/>;
}
function VentComposer({actor}:{actor:string|null}){
 const [body,setBody]=useState(""),[title,setTitle]=useState("");
 const [draftRef,setDraftRef]=useState<Pick<DraftVersion,"id"|"revision">|null>(null),[discard,setDiscard]=useState<SavedDraft|null>(null);
 const [mode,setMode]=useState<IdentityMode>("anonymous");
 const [audience,setAudience]=useState<PostAudience>("limited");
 const [topic,setTopic]=useState<string|null>(null);
 const [allowed,setAllowed]=useState<ResponseType[]>([]);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[confirmation,setConfirmation]=useState<"publish"|"signin"|null>(null);
 const inFlight=useRef(false),mounted=useRef(false);
 const [saveMutation]=useState(createMemberMutation),[publishMutation]=useState(createMemberMutation);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const currentDraft=()=>({title,body,topic,audience,identity:mode,allowedResponses:allowed});
 const fetchDrafts=useCallback((cursor:CollectionCursor|null)=>actor?community.drafts(actor,cursor):Promise.resolve({items:[],next:null}),[actor]);
 const draftPage=usePagedCollection(fetchDrafts,!!actor&&communityConfigured),drafts=draftPage.items;
 function loadDraft(d:SavedDraft){saveMutation.clear();publishMutation.clear();setDraftRef({id:d.id,revision:d.revision});setTitle(d.title??"");setBody(d.body);setTopic(d.topic);setMode(d.identity);setAudience(d.audience);setAllowed(d.allowedResponses);setConfirmation(null);setNotice("");}
 function clearDraft(){saveMutation.clear();publishMutation.clear();setDraftRef(null);setTitle("");setBody("");setTopic(null);setMode("anonymous");setAudience("limited");setAllowed([]);setConfirmation(null);}
 async function saveDraft(){if(!actor||inFlight.current)return;inFlight.current=true;setBusy(true);try{const ref=await community.saveDraft(actor,currentDraft(),draftRef,saveMutation);if(mounted.current){setDraftRef(ref);draftPage.refresh();setNotice("Draft saved to your account.");setConfirmation(null);}}catch(e){if(mounted.current)setNotice( "Could not confirm draft save. "+(e instanceof Error?e.message:"Try again."));}finally{inFlight.current=false;if(mounted.current)setBusy(false);}}
 async function deleteDraft(d:SavedDraft){if(!actor||inFlight.current)return;inFlight.current=true;setBusy(true);try{await community.deleteDraft(actor,d);if(mounted.current){if(draftRef?.id===d.id)clearDraft();setDiscard(null);draftPage.refresh();setNotice("Draft discarded.");}}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"Draft not discarded.");}finally{inFlight.current=false;if(mounted.current)setBusy(false);}}
 const submit=async()=>{
  if(inFlight.current||!actor)return;
  inFlight.current=true;setBusy(true);
  try{
   const id=await community.publish(actor,currentDraft(),draftRef,publishMutation);
   if(!mounted.current)return;
   clearDraft();draftPage.refresh();setNotice("");
   router.push({pathname:"/community-post",params:{id}} as never);
  }catch(e){if(mounted.current){setNotice( "Could not confirm publication. "+(e instanceof Error?e.message:"Try again."));setConfirmation(null);}}
  finally{inFlight.current=false;if(mounted.current)setBusy(false);}
 };
 const proceed=()=>{
  setNotice("");setConfirmation(null);
  if(!body.trim()||body.length>VENT_MAX_LENGTH||!communityConfigured){const r=getVentPreviewResult(body);setNotice(r.title+". "+r.message);return;}
  if(!actor){setConfirmation("signin");return;}
  setConfirmation("publish");
 };
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
 <Text accessibilityRole="header" style={s.heading}>Let it out.</Text>
 <Text style={s.body}>Sometimes putting things into words can help. Share only what you feel comfortable sharing.</Text>
 {!communityConfigured&&<Text style={s.body}>Preview only: no writing is saved or published because Supabase is not connected.</Text>}
 {actor&&communityConfigured&&<View style={s.card}><Text style={s.label}>Your saved drafts</Text><Text style={s.small}>These drafts are stored in your account, not published. For confidential writing, use your encrypted journal instead.</Text>{!draftPage.loading&&!draftPage.error&&!drafts.length&&<Text style={s.body}>No saved drafts.</Text>}{drafts.map(d=><View key={d.id} style={s.chip}><Text style={s.label}>{d.title||d.body.slice(0,70)}</Text><Pressable accessibilityRole="button" disabled={busy} onPress={()=>loadDraft(d)} style={s.chip}><Text style={s.label}>Resume saved draft</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={()=>setDiscard(d)} style={s.chip}><Text style={s.label}>Discard saved draft</Text></Pressable></View>)}{discard&&<><Text style={s.body}>Discard this saved draft?</Text><Pressable accessibilityRole="button" disabled={busy} onPress={()=>void deleteDraft(discard)} style={s.chip}><Text style={s.label}>Confirm discard</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>setDiscard(null)} style={s.chip}><Text style={s.label}>Keep draft</Text></Pressable></>}<CollectionControls loading={draftPage.loading} error={draftPage.error} pageError={draftPage.pageError} hasMore={!!draftPage.next} loadingMore={draftPage.loadingMore} disabled={busy} retry={draftPage.refresh} more={()=>void draftPage.more()} label="Load older drafts"/><Pressable accessibilityRole="button" disabled={busy} onPress={()=>draftPage.refresh()} style={s.chip}><Text style={s.label}>Refresh saved drafts</Text></Pressable>{draftRef&&<Pressable accessibilityRole="button" disabled={busy} onPress={clearDraft} style={s.chip}><Text style={s.label}>Start another post</Text></Pressable>}</View>}
 <View style={s.card}><Text style={s.label}>Post title (optional)</Text><TextInput accessibilityLabel="Post title (optional)" value={title} onChangeText={value=>{setTitle(value);setConfirmation(null);}} maxLength={100} editable={!busy} style={[s.input,{minHeight:44}]}/><Text style={s.label}>What's on your mind?</Text><TextInput accessibilityLabel="Write your thoughts" value={body} onChangeText={value=>{setBody(value);setConfirmation(null);setNotice("");}} maxLength={VENT_MAX_LENGTH} multiline textAlignVertical="top" placeholder="Start wherever you are..." placeholderTextColor={colors.muted} editable={!busy} style={s.input}/><Text style={s.small}>{body.length}/{VENT_MAX_LENGTH} characters</Text></View>
 <Text style={s.label}>Topic (optional)</Text><View style={s.chips}>{[null,...EXPLORE_TOPICS].map(t=><Pressable key={t??"none"} accessibilityRole="radio" accessibilityState={{checked:topic===t}} aria-checked={topic===t} disabled={busy} onPress={()=>{setTopic(t);setConfirmation(null);}} style={[s.chip,topic===t&&s.selected]}><Text style={s.body}>{t??"No topic"}</Text></Pressable>)}</View>
 <Text style={s.label}>Identity for this post</Text><Text style={s.small}>Separate from your profile default. Anonymous does not mean untraceable.</Text><IdentityModePicker disabled={busy} value={mode} onChange={value=>{setMode(value);setConfirmation(null);}}/>
 <Text style={s.label}>Intended audience</Text>{POST_AUDIENCE_OPTIONS.map(o=><Pressable key={o.value} accessibilityRole="radio" accessibilityState={{checked:audience===o.value}} aria-checked={audience===o.value} disabled={busy} onPress={()=>{setAudience(o.value);setConfirmation(null);}} style={[s.chip,audience===o.value&&s.selected]}><Text style={s.label}>{o.label}</Text></Pressable>)}
 <Text style={s.body}>{audience==="limited"?"Only you and members who accept your invitation may read this post.":describePostAudience(audience)}</Text>
 <Text style={s.label}>Responses you welcome (optional)</Text>
 {RESPONSE_TYPES.map(t=><Pressable key={t} accessibilityRole="checkbox" accessibilityState={{checked:allowed.includes(t)}} aria-checked={allowed.includes(t)} disabled={busy} onPress={()=>{setAllowed(prev=>prev.includes(t)?prev.filter(x=>x!==t):[...prev,t]);setConfirmation(null);}} style={[s.chip,allowed.includes(t)&&s.selected]}><Text style={s.body}>{allowed.includes(t)?"✓ ":""}{RESPONSE_LABELS[t]}</Text></Pressable>)}
 {!allowed.length&&<Text style={s.small}>No responses requested. Others may read according to your audience selection.</Text>}
 {actor&&communityConfigured&&<Pressable accessibilityRole="button" disabled={busy} onPress={()=>void saveDraft()} style={s.chip}><Text style={s.label}>{draftRef?"Save draft changes":"Save post draft"}</Text></Pressable>}
 <Pressable accessibilityRole="button" disabled={busy} onPress={proceed} style={s.button}><Text style={s.buttonText}>{busy?"Publishing…":communityConfigured?"Continue to publish":"Check preview"}</Text></Pressable>
 {notice!==""&&<Text accessibilityRole="alert" style={s.body}>{notice}</Text>}
 {confirmation&&<View style={s.card}>{confirmation==="publish"&&<><Text style={s.label}>Review your post</Text>{!!title.trim()&&<Text style={s.label}>{title.trim()}</Text>}<Text style={s.body}>{body.trim()}</Text><Text style={s.small}>{topic??"No topic"} · {mode} · {audience==="limited"?"Limited audience":"Community"} · {allowed.length?allowed.map(t=>RESPONSE_LABELS[t]).join(", "):"No responses requested"}</Text></>}<Text style={s.label}>{confirmation==="signin"?"Sign in to publish":audience==="community"?"Share with the community?":"Save as a limited-audience post?"}</Text><Text style={s.body}>{confirmation==="signin"?"Your current guest draft will not transfer.":audience==="community"?"Public visitors may read this post. Your chosen label will be saved; the service can still associate it with your account.":"Only you can read this post until you invite a member and they accept. Your chosen label is saved."}</Text><Pressable accessibilityRole="button" disabled={busy} style={s.button} onPress={()=>confirmation==="signin"?router.push("/sign-in"):void submit()}><Text style={s.buttonText}>{confirmation==="signin"?"Sign in":"Publish"}</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} style={s.chip} onPress={()=>setConfirmation(null)}><Text style={s.label}>Cancel</Text></Pressable></View>}
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,gap:spacing.md,paddingBottom:spacing.xxl},heading:{color:colors.dark,fontSize:29,fontWeight:"700"},body:{color:colors.dark,fontSize:15,lineHeight:23},label:{color:colors.dark,fontWeight:"700",fontSize:16},small:{color:colors.dark,fontSize:12,lineHeight:18},card:{backgroundColor:colors.white,borderWidth:1,borderColor:colors.border,borderRadius:radius.large,padding:spacing.lg,gap:spacing.md},input:{minHeight:190,backgroundColor:colors.background,color:colors.dark,fontSize:16,padding:spacing.md,borderRadius:radius.medium},chips:{flexDirection:"row",flexWrap:"wrap",gap:spacing.sm},chip:{borderWidth:1,borderColor:colors.border,backgroundColor:colors.white,borderRadius:radius.medium,padding:spacing.md},selected:{backgroundColor:colors.lavender,borderColor:colors.purple},button:{backgroundColor:colors.purple,padding:spacing.lg,borderRadius:radius.medium,alignItems:"center"},buttonText:{color:colors.white,fontWeight:"700",fontSize:16}});

export default withFocusedWebTab(VentScreen);
