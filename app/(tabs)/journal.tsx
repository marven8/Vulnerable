import { withFocusedWebTab } from "../../src/focused-web-tab";
import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Alert,AppState,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {DemoJournal} from "../../src/demo/journal";
import {useAuth} from "../../src/auth-context";
import {JournalPreview} from "../../src/JournalPreview";
import {JOURNAL_PROMPTS} from "../../src/recovered-screen-content";
import {createRecoveryCode,fetchKeyCheck,loadJournalKey,setupJournal,recoverJournal,listJournalEntries,newJournalId,saveJournalEntry,deleteJournalEntry,type OpenEntry} from "../../src/journal-service";
import {JOURNAL_MAX_LENGTH,JOURNAL_CATEGORIES,blankJournalPayload,type JournalPayload,type Envelope} from "../../src/journal-crypto";
import {colors,spacing,radius} from "../../src/theme";
import {createJournalSessionFence} from "../../src/journal-session";
import {mergeJournalPage,type JournalCursor} from "../../src/journal-pages";
function Button({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,disabled&&{opacity:0.55}]}><Text style={s.label}>{title}</Text></Pressable>;}
function JournalScreen(){
 const {user,loading,demoActive,demoAccountId}=useAuth();
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(demoActive)return <DemoJournal key={demoAccountId??"practice"}/>;
 if (!user) return <View style={s.content}><Text accessibilityRole="header" style={s.heading}>Your journal is private</Text><Text style={s.body}>Sign in to open your journal space. Your reflections are not part of your public profile.</Text><Button title="Sign in" onPress={()=>router.push("/sign-in?returnTo=/(tabs)/journal" as never)}/><Button title="Create an account" onPress={()=>router.push("/register")}/></View>;
 if(Platform.OS==="web")return <JournalPreview/>;
 return <JournalGate key={user.id} owner={user.id}/>;
}
function JournalGate({owner}:{owner:string}){
 const [key,setKey]=useState<Uint8Array|null>(null),[check,setCheck]=useState<Envelope|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[generated,setGenerated]=useState(""),[recovery,setRecovery]=useState(""),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[reload,setReload]=useState(0);
 const inFlight=useRef(false),fence=useRef(createJournalSessionFence()).current,held=useRef<Uint8Array|null>(null);
 const clearKey=useCallback(()=>{
  const previous=held.current;held.current=null;
  // Best-effort clearing of the owned key buffer. Writes encrypt synchronously
  // before awaiting their network request, so this cannot corrupt ciphertext.
  previous?.fill(0);setKey(null);
 },[]);
 const clearSecrets=useCallback(()=>{clearKey();setGenerated("");setRecovery("");setConfirmed(false);},[clearKey]);
 const canUse=useCallback((candidate:Uint8Array)=>fence.isActive()&&held.current===candidate,[fence]);
 const adoptKey=useCallback((candidate:Uint8Array,token:number)=>{
  if(!fence.accepts(token)){candidate.fill(0);return false;}
  clearKey();held.current=candidate;setKey(candidate);return true;
 },[fence,clearKey]);
 useFocusEffect(useCallback(()=>{
  const suspend=()=>{fence.suspend();clearSecrets();setCheck(null);setError("");setLoading(true);};
  const refresh=()=>{
   const token=fence.begin();clearSecrets();setCheck(null);setError("");setLoading(true);setBusy(inFlight.current);
   void fetchKeyCheck(owner).then(c=>{if(fence.accepts(token))setCheck(c);})
   .catch(e=>{if(fence.accepts(token))setError(e instanceof Error?e.message:"Could not open journal.");})
   .finally(()=>{if(fence.accepts(token))setLoading(false);});
  };
  if(AppState.currentState==="active"||AppState.currentState==null)refresh();else suspend();
  const sub=AppState.addEventListener("change",state=>{if(state==="active"){if(!fence.isActive())refresh();}else suspend();});
  return()=>{sub.remove();fence.suspend();clearSecrets();setCheck(null);setLoading(true);};
 },[owner,reload,fence,clearSecrets]));
 const unlock=async()=>{
  if(inFlight.current||!check||loading||!fence.isActive())return;
  inFlight.current=true;setBusy(true);setError("");const token=fence.current();
  try{const k=await loadJournalKey(owner,check);if(k)adoptKey(k,token);else if(fence.accepts(token))setError("Recovery code required on this device.");}
  catch{if(fence.accepts(token))setError("Could not unlock. Use your recovery code.");}
  finally{inFlight.current=false;if(fence.isActive())setBusy(false);}
 };
 const finish=async()=>{
  if(inFlight.current||loading||!fence.isActive()||(!check&&(!generated||!confirmed)))return;
  inFlight.current=true;setBusy(true);const token=fence.current();setError("");
  let candidate:Uint8Array|null=null;
  try{
   candidate=check?await recoverJournal(owner,recovery,check):await setupJournal(owner,generated);
   const savedCheck=check??await fetchKeyCheck(owner);
   if(!savedCheck)throw new Error("Journal setup not confirmed. Reopen to retry.");
   if(adoptKey(candidate,token)){candidate=null;setCheck(savedCheck);setGenerated("");setRecovery("");setConfirmed(false);}
  }catch(e){if(fence.accepts(token))setError(e instanceof Error?e.message:"Could not finish journal setup.");}
  finally{candidate?.fill(0);inFlight.current=false;if(fence.isActive()){setBusy(false);if(!fence.accepts(token))setReload(n=>n+1);}}
 };
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(key)return <JournalEditor owner={owner} journalKey={key} lock={clearKey} canUse={canUse}/>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <Text accessibilityRole="header" style={s.heading}>Your encrypted journal</Text>
  <Text style={s.body}>Your writing is encrypted on this device before upload. The service never receives your recovery key or the plaintext of entries. If you lose every device and your recovery code, your journal cannot be recovered.</Text>
  {!!error&&<Text accessibilityRole="alert" style={s.body}>{error}</Text>}
  {error&&!check&&!generated?<Button title="Retry connection" onPress={()=>setReload(n=>n+1)}/>:check?<><Button title="Unlock using this device" disabled={busy} onPress={()=>void unlock()}/><Text style={s.label}>Recover from your saved code</Text><TextInput accessibilityLabel="Journal recovery code" autoCapitalize="none" autoCorrect={false} secureTextEntry value={recovery} onChangeText={setRecovery} style={s.input}/><Button title="Recover journal" disabled={busy||!recovery.trim()} onPress={()=>void finish()}/></>:!generated?<Button title="Create my journal key" onPress={()=>{try{setGenerated(createRecoveryCode());setConfirmed(false);}catch{setError("Secure random generation unavailable on this device.");}}}/>:<>
  <Text style={s.label}>Save this recovery code privately, offline</Text><Text selectable style={s.code}>{generated}</Text><Text style={s.body}>Do not share it or send it to support. It is the encryption key. You will need it if this device is lost.</Text><Pressable accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} aria-checked={confirmed} onPress={()=>setConfirmed(v=>!v)}><Text style={s.label}>{confirmed?"☑":"□"} I have stored my recovery code securely.</Text></Pressable><Button title="Initialize encrypted journal" disabled={!confirmed||busy} onPress={()=>void finish()}/><Button title="Cancel setup" disabled={busy} onPress={()=>{setGenerated("");setConfirmed(false);}}/></>}
 </ScrollView>;
}
type Draft={id:string;payload:JournalPayload;saved:JournalPayload;version:string|null};
function changed(d:Draft){return JSON.stringify(d.payload)!==JSON.stringify(d.saved);}
function JournalEditor({owner,journalKey,lock,canUse}:{owner:string;journalKey:Uint8Array;lock:()=>void;canUse:(key:Uint8Array)=>boolean}){
 const [entries,setEntries]=useState<OpenEntry[]>([]),[draft,setDraft]=useState<Draft|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(""),[busy,setBusy]=useState(false),[query,setQuery]=useState(""),[favorites,setFavorites]=useState(false);
 const [nextPage,setNextPage]=useState<JournalCursor|null>(null),[pageLoading,setPageLoading]=useState(false),[pageError,setPageError]=useState("");
 const mounted=useRef(false),inFlight=useRef(false),paging=useRef(false);
 useEffect(()=>{mounted.current=true;let active=true;void listJournalEntries(owner,journalKey).then(page=>{if(active&&canUse(journalKey)){setEntries(page.items);setNextPage(page.next);}}).catch(e=>{if(active)setFailed(e instanceof Error?e.message:"Could not open entries.");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;mounted.current=false;};},[owner,journalKey,canUse]);
 async function loadOlder(){
  if(!nextPage||paging.current||!canUse(journalKey))return;
  paging.current=true;setPageLoading(true);setPageError("");
  try{const page=await listJournalEntries(owner,journalKey,nextPage);if(mounted.current&&canUse(journalKey)){setEntries(prev=>mergeJournalPage(prev,page.items));setNextPage(page.next);}}
  catch{if(mounted.current&&canUse(journalKey))setPageError("Could not load older entries. Try again.");}
  finally{paging.current=false;if(mounted.current&&canUse(journalKey))setPageLoading(false);}
 }
 function update(changes:Partial<JournalPayload>){setDraft(current=>current?{...current,payload:{...current.payload,...changes}}:current);setFailed("");}
 const save=useCallback(async(status?:JournalPayload["status"])=>{
  if(!draft||inFlight.current||!canUse(journalKey))return;
  const payload={...draft.payload,status:status??draft.payload.status};
  if(!payload.title.trim()&&!payload.body.trim()||payload.status==="saved"&&!payload.body.trim()||JSON.stringify(payload)===JSON.stringify(draft.saved))return;
  const snapshot=draft;inFlight.current=true;setBusy(true);setFailed("");
  try{const saved=await saveJournalEntry(owner,journalKey,snapshot.id,payload,snapshot.version);if(mounted.current){setEntries(prev=>[saved,...prev.filter(e=>e.id!==saved.id)]);setDraft(cur=>cur?.id===snapshot.id?{...cur,version:saved.updated_at,payload:{...cur.payload,status:payload.status},saved:payload}:cur);}}
  catch(e){if(mounted.current)setFailed(e instanceof Error?e.message:"Could not save entry.");}
  finally{inFlight.current=false;if(mounted.current)setBusy(false);}
 },[draft,owner,journalKey,canUse]);
 useEffect(()=>{if(!draft||busy||failed||!changed(draft)||(!draft.payload.title.trim()&&!draft.payload.body.trim()))return;const timer=setTimeout(()=>void save(),1250);return()=>clearTimeout(timer);},[draft,busy,failed,save]);
 const choose=(next:Draft|null)=>{
  if(busy)return;
  const change=()=>{setDraft(next);setFailed("");};
  if(draft&&changed(draft))Alert.alert("Discard unsaved writing?","Only saved encrypted entries persist when you switch or leave this screen.",[{text:"Cancel",style:"cancel"},{text:"Discard",style:"destructive",onPress:change}]);else change();
 };
 const start=(prompt="")=>choose({id:newJournalId(),payload:{...blankJournalPayload,body:prompt?prompt+"\n\n":""},saved:blankJournalPayload,version:null});
 const remove=()=>{
  if(!draft?.version||busy)return;const d=draft;
  Alert.alert("Delete this entry?","This cannot be undone.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:()=>{if(inFlight.current||!canUse(journalKey))return;inFlight.current=true;setBusy(true);void deleteJournalEntry(owner,d.id,d.version!).then(()=>{if(mounted.current){setEntries(prev=>prev.filter(e=>e.id!==d.id));setDraft(null);}}).catch(e=>{if(mounted.current)setFailed(e.message??"Could not delete.");}).finally(()=>{inFlight.current=false;if(mounted.current)setBusy(false);});}}]);
 };
 const visible=entries.filter(e=>(!favorites||e.favorite)&&[e.title,e.body,e.category].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <Text accessibilityRole="header" style={s.heading}>Your private journal</Text><Text style={s.small}>Title, category, favorite, draft status and text are encrypted together on this device. Search is local. Dates and encrypted record sizes remain visible to the service. Journal data never generates community notifications.</Text>
  <Button title="Lock journal" disabled={busy} onPress={()=>{if(draft&&changed(draft))Alert.alert("Lock and discard unsaved changes?","Saved entries remain encrypted.",[{text:"Cancel",style:"cancel"},{text:"Lock",onPress:lock}]);else lock();}}/>
  {!!failed&&<Text accessibilityRole="alert" style={s.body}>{failed}</Text>}
  <Button title="New reflection" disabled={busy} onPress={()=>start()}/>
  {draft&&<View style={s.card}><Text style={s.label}>Your reflection</Text><TextInput accessibilityLabel="Journal title" value={draft.payload.title} onChangeText={title=>update({title})} maxLength={100} placeholder="Optional title" style={s.input}/><TextInput accessibilityLabel="Private journal entry" value={draft.payload.body} onChangeText={body=>update({body})} multiline autoCorrect={false} maxLength={JOURNAL_MAX_LENGTH} style={[s.input,{minHeight:220,textAlignVertical:"top"}]}/>
  <Text style={s.label}>Category</Text>{JOURNAL_CATEGORIES.map(category=><Pressable key={category} accessibilityRole="radio" accessibilityLabel={category} accessibilityState={{checked:draft.payload.category===category}} aria-checked={draft.payload.category===category} style={s.button} onPress={()=>update({category})}><Text style={s.label}>{draft.payload.category===category?"✓ ":""}{category}</Text></Pressable>)}
  <Pressable accessibilityRole="checkbox" accessibilityState={{checked:draft.payload.favorite}} aria-checked={draft.payload.favorite} style={s.button} onPress={()=>update({favorite:!draft.payload.favorite})}><Text style={s.label}>{draft.payload.favorite?"✓ ":""}Favorite entry</Text></Pressable>
  <Text style={s.small}>{busy?"Saving encrypted entry…":failed?"Not saved":changed(draft)?"Unsaved — autosave when you pause":draft.version?"Encrypted "+draft.payload.status:"Empty reflection"}</Text>
  <Button title="Save encrypted draft" disabled={busy||(!draft.payload.title.trim()&&!draft.payload.body.trim())} onPress={()=>void save("draft")}/><Button title="Save entry" disabled={busy||!draft.payload.body.trim()} onPress={()=>void save("saved")}/>{draft.version&&<Button title="Delete entry" disabled={busy} onPress={remove}/>}</View>}
  <Text accessibilityRole="header" style={s.label}>Reflection prompts</Text>{JOURNAL_PROMPTS.map(prompt=><Button key={prompt} title={prompt} disabled={busy} onPress={()=>start(prompt)}/>)}
  <Text accessibilityRole="header" style={s.label}>Your entries</Text><TextInput accessibilityLabel="Search journal entries" placeholder="Search encrypted entries locally" value={query} onChangeText={setQuery} style={s.input}/><Pressable accessibilityRole="checkbox" accessibilityState={{checked:favorites}} aria-checked={favorites} style={s.button} onPress={()=>setFavorites(v=>!v)}><Text style={s.label}>{favorites?"✓ ":""}Favorites only</Text></Pressable>
  {visible.length?visible.map(entry=>{const payload:JournalPayload={title:entry.title,body:entry.body,category:entry.category,favorite:entry.favorite,status:entry.status};return <Pressable key={entry.id} disabled={busy} accessibilityRole="button" onPress={()=>choose({id:entry.id,payload,saved:payload,version:entry.updated_at})} style={s.card}><Text style={s.label}>{entry.title||new Date(entry.updated_at).toLocaleString()}</Text><Text style={s.small}>{entry.category} · {entry.status} · {new Date(entry.updated_at).toLocaleString()}</Text><Text numberOfLines={2} style={s.body}>{entry.body}</Text></Pressable>;}):<Text style={s.body}>No matching loaded entries.</Text>}
  {nextPage&&<><Text style={s.small}>Search and favorite filters apply to the {entries.length} entries loaded on this device. Load older entries to search more.</Text><Button title={pageLoading?"Loading older entries…":"Load older entries"} disabled={pageLoading||busy} onPress={()=>void loadOlder()}/></>}
  {!!pageError&&<Text accessibilityRole="alert" style={s.body}>{pageError}</Text>}
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,gap:spacing.md,paddingBottom:spacing.xxl},heading:{fontSize:27,fontWeight:"700",color:colors.dark},label:{fontSize:16,fontWeight:"700",color:colors.dark},body:{fontSize:16,lineHeight:24,color:colors.dark},small:{fontSize:12,lineHeight:18,color:colors.dark},card:{padding:spacing.lg,gap:spacing.sm,backgroundColor:colors.white,borderRadius:radius.large,borderColor:colors.border,borderWidth:1},button:{padding:spacing.md,minHeight:44,backgroundColor:colors.lavender,borderRadius:radius.medium},input:{backgroundColor:colors.white,borderRadius:radius.medium,borderColor:colors.border,borderWidth:1,padding:spacing.md,color:colors.dark,fontSize:16},code:{fontSize:17,color:colors.dark,padding:spacing.lg,backgroundColor:colors.lavender,borderRadius:radius.medium}});

export default withFocusedWebTab(JournalScreen);
