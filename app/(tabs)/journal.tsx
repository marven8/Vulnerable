import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Alert,AppState,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useAuth} from "../../src/auth-context";
import {JournalPreview} from "../../src/JournalPreview";
import {JOURNAL_PROMPTS} from "../../src/recovered-screen-content";
import {createRecoveryCode,fetchKeyCheck,loadJournalKey,setupJournal,recoverJournal,listJournalEntries,newJournalId,saveJournalEntry,deleteJournalEntry,type OpenEntry} from "../../src/journal-service";
import {JOURNAL_MAX_LENGTH,type Envelope} from "../../src/journal-crypto";
import {colors,spacing,radius} from "../../src/theme";
function Button({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,disabled&&{opacity:0.55}]}><Text style={s.label}>{title}</Text></Pressable>;}
export default function JournalScreen(){
 const {user,loading,demoActive}=useAuth();
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(demoActive)return <DemoJournal/>;
 if (!user) return <View style={s.content}><Text accessibilityRole="header" style={s.heading}>Your journal is private</Text><Text style={s.body}>Sign in to open your journal space. Your reflections are not part of your public profile.</Text><Button title="Sign in" onPress={()=>router.push("/sign-in?returnTo=/(tabs)/journal" as never)}/><Button title="Create an account" onPress={()=>router.push("/register")}/></View>;
 if(Platform.OS==="web")return <JournalPreview/>;
 return <JournalGate key={user.id} owner={user.id}/>;
}
function DemoJournal(){
 const [draft,setDraft]=useState(""),[entries,setEntries]=useState<string[]>([]);
 return <ScrollView style={s.screen} contentContainerStyle={s.content}><Text accessibilityRole="header" style={s.heading}>Demo journal</Text><Text style={s.body}>Fictional practice only. Entries are temporary, not encrypted or uploaded. Do not enter private information.</Text><TextInput accessibilityLabel="Fictional journal entry" value={draft} onChangeText={setDraft} multiline maxLength={JOURNAL_MAX_LENGTH} style={[s.input,{minHeight:160}]}/><Button title="Save practice entry" disabled={!draft.trim()} onPress={()=>{setEntries(prev=>[draft.trim(),...prev]);setDraft("");}}/>{entries.map((entry,i)=><View key={i} style={s.card}><Text style={s.body}>{entry}</Text><Button title="Delete practice entry" onPress={()=>setEntries(prev=>prev.filter((_,j)=>j!==i))}/></View>)}</ScrollView>;
}
function JournalGate({owner}:{owner:string}){
 const [key,setKey]=useState<Uint8Array|null>(null),[check,setCheck]=useState<Envelope|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[generated,setGenerated]=useState(""),[recovery,setRecovery]=useState(""),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[reload,setReload]=useState(0);
 const inFlight=useRef(false),activeRef=useRef(false),generation=useRef(0);
 useFocusEffect(useCallback(()=>{
  activeRef.current=true;const current=++generation.current;
  setLoading(true);setError("");setKey(null);setGenerated("");setRecovery("");setConfirmed(false);
  void fetchKeyCheck(owner).then(async c=>{if(current!==generation.current)return;setCheck(c);if(c){const k=await loadJournalKey(owner,c);if(current===generation.current)setKey(k);}}).catch(e=>{if(current===generation.current)setError(e instanceof Error?e.message:"Could not open journal.");}).finally(()=>{if(current===generation.current)setLoading(false);});
  return()=>{activeRef.current=false;++generation.current;setKey(null);setGenerated("");setRecovery("");setConfirmed(false);};
 },[owner,reload]));
 useEffect(()=>{const sub=AppState.addEventListener("change",state=>{if(state!=="active"){++generation.current;setKey(null);setGenerated("");setRecovery("");setConfirmed(false);setLoading(false);}});return()=>sub.remove();},[]);
 const unlock=async()=>{
  if(inFlight.current||!check)return;
  inFlight.current=true;setBusy(true);const current=generation.current;
  try{const k=await loadJournalKey(owner,check);if(activeRef.current&&current===generation.current){if(k)setKey(k);else setError("Recovery code required on this device.");}}catch{if(activeRef.current)setError("Could not unlock. Use your recovery code.");}finally{inFlight.current=false;if(activeRef.current)setBusy(false);}
 };
 const finish=async()=>{
  if(inFlight.current)return;
  inFlight.current=true;setBusy(true);const current=generation.current;setError("");
  try{const k=check?await recoverJournal(owner,recovery,check):await setupJournal(owner,generated);if(activeRef.current&&current===generation.current){setKey(k);setGenerated("");setRecovery("");setConfirmed(false);}}
  catch(e){if(activeRef.current)setError(e instanceof Error?e.message:"Could not finish journal setup.");}finally{inFlight.current=false;if(activeRef.current)setBusy(false);}
 };
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(key)return <JournalEditor owner={owner} journalKey={key} lock={()=>setKey(null)}/>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <Text accessibilityRole="header" style={s.heading}>Your encrypted journal</Text>
  <Text style={s.body}>Your writing is encrypted on this device before upload. The service never receives your recovery key or the plaintext of entries. If you lose every device and your recovery code, your journal cannot be recovered.</Text>
  {!!error&&<Text accessibilityRole="alert" style={s.body}>{error}</Text>}
  {error&&!check&&!generated?<Button title="Retry connection" onPress={()=>setReload(n=>n+1)}/>:check?<><Button title="Unlock using this device" disabled={busy} onPress={()=>void unlock()}/><Text style={s.label}>Recover from your saved code</Text><TextInput accessibilityLabel="Journal recovery code" autoCapitalize="none" autoCorrect={false} secureTextEntry value={recovery} onChangeText={setRecovery} style={s.input}/><Button title="Recover journal" disabled={busy||!recovery.trim()} onPress={()=>void finish()}/></>:!generated?<Button title="Create my journal key" onPress={()=>{try{setGenerated(createRecoveryCode());setConfirmed(false);}catch{setError("Secure random generation unavailable on this device.");}}}/>:<>
  <Text style={s.label}>Save this recovery code privately, offline</Text><Text selectable style={s.code}>{generated}</Text><Text style={s.body}>Do not share it or send it to support. It is the encryption key. You will need it if this device is lost.</Text><Pressable accessibilityRole="checkbox" accessibilityState={{checked:confirmed}} onPress={()=>setConfirmed(v=>!v)}><Text style={s.label}>{confirmed?"☑":"□"} I have stored my recovery code securely.</Text></Pressable><Button title="Initialize encrypted journal" disabled={!confirmed||busy} onPress={()=>void finish()}/><Button title="Cancel setup" disabled={busy} onPress={()=>{setGenerated("");setConfirmed(false);}}/></>}
 </ScrollView>;
}
type Draft={id:string;body:string;savedBody:string;version:string|null};
function JournalEditor({owner,journalKey,lock}:{owner:string;journalKey:Uint8Array;lock:()=>void}){
 const [entries,setEntries]=useState<OpenEntry[]>([]),[draft,setDraft]=useState<Draft|null>(null),[loading,setLoading]=useState(true),[failed,setFailed]=useState(""),[busy,setBusy]=useState(false);
 const mounted=useRef(false),inFlight=useRef(false);
 useEffect(()=>{mounted.current=true;let active=true;void listJournalEntries(owner,journalKey).then(rows=>{if(active)setEntries(rows);}).catch(e=>{if(active)setFailed(e instanceof Error?e.message:"Could not open entries.");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;mounted.current=false;};},[owner,journalKey]);
 const save=useCallback(async()=>{
  if(!draft||!draft.body.trim()||draft.body===draft.savedBody||inFlight.current)return;
  const snapshot=draft;inFlight.current=true;setBusy(true);setFailed("");
  try{const saved=await saveJournalEntry(owner,journalKey,snapshot.id,snapshot.body,snapshot.version);if(mounted.current){setEntries(prev=>[saved,...prev.filter(e=>e.id!==saved.id)]);setDraft(cur=>cur?.id===snapshot.id?{...cur,version:saved.updated_at,savedBody:snapshot.body}:cur);}}
  catch(e){if(mounted.current)setFailed(e instanceof Error?e.message:"Could not save entry.");}
  finally{inFlight.current=false;if(mounted.current)setBusy(false);}
 },[draft,owner,journalKey]);
 useEffect(()=>{if(!draft||busy||failed||!draft.body.trim()||draft.body===draft.savedBody)return;const timer=setTimeout(()=>void save(),1250);return()=>clearTimeout(timer);},[draft,busy,failed,save]);
 const choose=(next:Draft|null)=>{
  if(busy)return;
  const change=()=>{setDraft(next);setFailed("");};
  if(draft&&draft.body!==draft.savedBody)Alert.alert("Discard unsaved writing?","Only saved encrypted entries persist when you switch or leave this screen.",[{text:"Cancel",style:"cancel"},{text:"Discard",style:"destructive",onPress:change}]);else change();
 };
 const remove=()=>{
  if(!draft?.version||busy)return;const d=draft;
  Alert.alert("Delete this entry?","This cannot be undone.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:()=>{if(inFlight.current)return;inFlight.current=true;setBusy(true);void deleteJournalEntry(owner,d.id,d.version!).then(()=>{if(mounted.current){setEntries(prev=>prev.filter(e=>e.id!==d.id));setDraft(null);}}).catch(e=>{if(mounted.current)setFailed(e.message??"Could not delete.");}).finally(()=>{inFlight.current=false;if(mounted.current)setBusy(false);});}}]);
 };
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <Text accessibilityRole="header" style={s.heading}>Your private journal</Text><Text style={s.small}>Encrypted on this device. Only saved entries persist when you leave the screen. In-app or community notifications never use journal data.</Text>
  <Button title="Lock journal" disabled={busy} onPress={()=>{if(draft&&draft.body!==draft.savedBody)Alert.alert("Lock and discard unsaved changes?","Saved entries remain encrypted.",[{text:"Cancel",style:"cancel"},{text:"Lock",onPress:lock}]);else lock();}}/>
  {!!failed&&<Text accessibilityRole="alert" style={s.body}>{failed}</Text>}
  <Button title="New reflection" disabled={busy} onPress={()=>choose({id:newJournalId(),body:"",savedBody:"",version:null})}/>
  {draft&&<View style={s.card}><Text style={s.label}>Your reflection</Text><TextInput accessibilityLabel="Private journal entry" value={draft.body} onChangeText={v=>{setDraft(cur=>cur?{...cur,body:v}:cur);setFailed("");}} multiline autoCorrect={false} maxLength={JOURNAL_MAX_LENGTH} style={[s.input,{minHeight:220,textAlignVertical:"top"}]}/><Text style={s.small}>{busy?"Saving encrypted entry…":draft.body===draft.savedBody?"Saved or empty":failed?"Not saved":"Unsaved — autosave when you pause"}</Text><Button title="Save now" disabled={busy||!draft.body.trim()||draft.body===draft.savedBody} onPress={()=>void save()}/>{draft.version&&<Button title="Delete entry" disabled={busy} onPress={remove}/>}</View>}
  <Text accessibilityRole="header" style={s.label}>Reflection prompts</Text>{JOURNAL_PROMPTS.map(prompt=><Button key={prompt} title={prompt} disabled={busy} onPress={()=>choose({id:newJournalId(),body:prompt+"\n\n",savedBody:"",version:null})}/>)}
  <Text accessibilityRole="header" style={s.label}>Saved entries</Text>{entries.length?entries.map(entry=><Pressable key={entry.id} disabled={busy} accessibilityRole="button" onPress={()=>choose({id:entry.id,body:entry.body,savedBody:entry.body,version:entry.updated_at})} style={s.card}><Text style={s.label}>{new Date(entry.updated_at).toLocaleString()}</Text><Text numberOfLines={2} style={s.body}>{entry.body}</Text></Pressable>):<Text style={s.body}>No saved entries.</Text>}
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,gap:spacing.md,paddingBottom:spacing.xxl},heading:{fontSize:27,fontWeight:"700",color:colors.dark},label:{fontSize:16,fontWeight:"700",color:colors.dark},body:{fontSize:16,lineHeight:24,color:colors.dark},small:{fontSize:12,lineHeight:18,color:colors.dark},card:{padding:spacing.lg,gap:spacing.sm,backgroundColor:colors.white,borderRadius:radius.large,borderColor:colors.border,borderWidth:1},button:{padding:spacing.md,minHeight:44,backgroundColor:colors.lavender,borderRadius:radius.medium},input:{backgroundColor:colors.white,borderRadius:radius.medium,borderColor:colors.border,borderWidth:1,padding:spacing.md,color:colors.dark,fontSize:16},code:{fontSize:17,color:colors.dark,padding:spacing.lg,backgroundColor:colors.lavender,borderRadius:radius.medium}});
