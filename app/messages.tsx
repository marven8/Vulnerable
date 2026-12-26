import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Switch,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useAuth} from "../src/auth-context";
import {Button,Field,Message,Screen,s,dateLabel} from "../src/demo/ui";
import {createMemberMutation} from "../src/member-mutation";
import {memberMessages} from "../src/member-message-service";
import {type MessageThread,type MessagePreferences,type MessageReason} from "../src/member-message-domain";
import {DemoMessages} from "../src/demo/messages";
import {CollectionControls} from "../src/CollectionControls";
import {usePagedCollection} from "../src/use-paged-collection";
import {collectionAccessLost,type CollectionCursor} from "../src/collection-pages";

export default function Messages(){const {user,loading,demoActive,demoAccountId}=useAuth();if(loading)return <ActivityIndicator/>;if(demoActive)return <DemoMessages key={demoAccountId??"practice"}/>;if(!user)return <Screen title="Member messages" warning="Sign in to manage your message requests."><Button title="Sign in" onPress={()=>router.push("/sign-in")}/></Screen>;return <ConnectedMessages key={user.id} actor={user.id}/>;}
const warning="Account-restricted messages are not end-to-end encrypted. Do not share confidential health information, passwords, or identifying documents. This is not monitored emergency support. A reported message may be reviewed by an authorized moderator.";
function ConnectedMessages({actor}:{actor:string}){
 const [selected,setSelected]=useState<string|null>(null);
 return <Screen title="Member messages" warning={warning}>{selected?<Conversation key={selected} actor={actor} id={selected} back={()=>setSelected(null)}/>:<Inbox actor={actor} open={setSelected}/>}</Screen>;
}
function Inbox({actor,open}:{actor:string;open:(id:string)=>void}){
 const [prefs,setPrefs]=useState<MessagePreferences|null>(null),[username,setUsername]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[prefsLoading,setPrefsLoading]=useState(true), [prefsError,setPrefsError]=useState("");
 const lock=useRef(false),mounted=useRef(false);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const fetchThreads=useCallback((cursor:CollectionCursor|null)=>memberMessages.threads(actor,cursor),[actor,refresh]);
 const page=usePagedCollection(fetchThreads);
 useFocusEffect(useCallback(()=>{let alive=true;setPrefs(null);setPrefsLoading(true);setPrefsError("");void memberMessages.prefs(actor).then(p=>{if(alive)setPrefs(p);}).catch(e=>{if(alive)setPrefsError(e instanceof Error?e.message:"Could not load message settings.");}).finally(()=>{if(alive)setPrefsLoading(false);});return()=>{alive=false;};},[actor,refresh]));
 async function action(work:()=>Promise<unknown>,after?:()=>void){if(lock.current)return;lock.current=true;setBusy(true);setNotice("");try{await work();if(mounted.current){after?.();setRefresh(x=>x+1);}}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"Request not completed.");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 return <>
 <Button title="Refresh messages" disabled={busy||page.loading||prefsLoading} onPress={()=>setRefresh(x=>x+1)}/>
 <Text style={s.sub}>Message requests</Text><Text style={s.body}>Only members using a visible pseudonymous profile can solicit requests; no anonymous post identity or email is searchable.</Text>
 {prefsLoading&&<ActivityIndicator accessibilityLabel="Loading message settings"/>}<Message text={prefsError}/>
 {prefs&&<View style={s.card}><Text style={s.body}>Allow new requests</Text><Switch accessibilityLabel="Allow new message requests" value={prefs.allowRequests&&prefs.eligible} disabled={busy||!prefs.eligible} onValueChange={allow=>void action(()=>memberMessages.setPrefs(actor,allow))}/>{!prefs.eligible&&<><Text style={s.body}>Choose a visible username in Profile first.</Text><Button title="Manage profile" onPress={()=>router.push("/(tabs)/profile")}/></>}</View>}
 {prefs?.eligible&&<View style={s.card}><Field label="Exact member username" value={username} onChange={setUsername} disabled={busy} max={24}/><Button title="Request conversation" disabled={busy||!username.trim()} primary onPress={()=>void action(()=>memberMessages.request(actor,username),()=>{setUsername("");setNotice("Request sent. Wait for consent before messaging.");})}/></View>}
 <Text style={s.sub}>Inbox</Text>{!page.loading&&!page.error&&!page.items.length&&<Text style={s.body}>No visible conversations.</Text>}
 {page.items.map(t=><View key={t.id} style={s.card}><Text style={s.buttonText}>{t.label} · {t.status}</Text><Text style={s.body}>{t.incoming&&t.status==="pending"?"Incoming request":t.unread?String(t.unread)+" unread":"No unread messages"}</Text><Button title="Open message conversation" disabled={busy} onPress={()=>open(t.id)}/></View>)}
 <CollectionControls loading={page.loading} error={page.error} pageError={page.pageError} hasMore={!!page.next} loadingMore={page.loadingMore} disabled={busy} retry={page.refresh} more={()=>void page.more()} label="Load older conversations"/>
 <Message text={notice}/>
 </>;
}
function Conversation({actor,id,back}:{actor:string;id:string;back:()=>void}){
 const [thread,setThread]=useState<MessageThread|null>(null),[threadLoading,setThreadLoading]=useState(true),[threadError,setThreadError]=useState(""),[body,setBody]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[report,setReport]=useState<string|null>(null),[confirm,setConfirm]=useState<"close"|"block"|null>(null);
 const [sendMutation]=useState(createMemberMutation);
 const lock=useRef(false),mounted=useRef(false);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useFocusEffect(useCallback(()=>{let alive=true;setThread(null);setThreadLoading(true);setThreadError("");void memberMessages.thread(actor,id).then(t=>{if(alive){setThread(t);if(!t)setThreadError("Conversation unavailable.");}}).catch(e=>{if(alive)setThreadError(e instanceof Error?e.message:"Conversation could not be loaded.");}).finally(()=>{if(alive)setThreadLoading(false);});return()=>{alive=false;};},[actor,id,refresh]));
 const fetchMessages=useCallback((cursor:CollectionCursor|null)=>memberMessages.list(actor,id,cursor),[actor,id,refresh]);
 const page=usePagedCollection(fetchMessages,!!thread&&!threadLoading);
 const newest=page.items[0]?.id;
 useFocusEffect(useCallback(()=>{let alive=true;if(thread&&!threadLoading&&!page.loading&&newest)void memberMessages.read(actor,id,newest).catch(()=>{if(alive)setNotice("Read status could not be updated. Refresh the conversation to retry.");});return()=>{alive=false;};},[actor,id,thread,threadLoading,page.loading,newest]));
 async function action(work:()=>Promise<unknown>,after?:()=>void){if(lock.current)return;lock.current=true;setBusy(true);setNotice("");try{await work();if(mounted.current){after?.();setRefresh(x=>x+1);}}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"Request not completed.");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 return <View style={s.card}>
 <Button title="Back to messages" disabled={busy} onPress={back}/><Button title="Refresh messages" disabled={busy||threadLoading||page.loading} onPress={()=>setRefresh(x=>x+1)}/>
 {threadLoading?<ActivityIndicator accessibilityLabel="Loading conversation"/>:(!thread||collectionAccessLost(page.error))?<><Text accessibilityRole="alert" style={s.body}>{threadError||page.error||"Conversation unavailable."}</Text><Button title="Try again" onPress={()=>setRefresh(x=>x+1)}/></>:<>
 <Text style={s.sub}>{thread.label}</Text><Text style={s.body}>Status: {thread.status}</Text>
 {thread.status==="pending"&&thread.incoming&&<><Button title="Accept message request" disabled={busy} onPress={()=>void action(()=>memberMessages.decide(actor,id,"accepted"))}/><Button title="Decline message request" disabled={busy} onPress={()=>void action(()=>memberMessages.decide(actor,id,"declined"))}/></>}
 {thread.status==="pending"&&!thread.incoming&&<Text style={s.body}>Messages cannot be sent until the other member accepts.</Text>}
 {["pending","accepted"].includes(thread.status)&&<Button title="Close conversation" disabled={busy} onPress={()=>setConfirm("close")}/>}
 <Button title="Block member" disabled={busy} onPress={()=>setConfirm("block")}/>{confirm&&<><Text style={s.body}>{confirm==="block"?"Blocking closes this thread and revokes limited invitations in both directions.":"Closing stops new messages; the conversation cannot be reopened."}</Text><Button title="Confirm" disabled={busy} onPress={()=>{const choice=confirm;setConfirm(null);void action(()=>choice==="block"?memberMessages.block(actor,id):memberMessages.decide(actor,id,"closed"),()=>{if(choice==="block")back();});}}/><Button title="Cancel" disabled={busy} onPress={()=>setConfirm(null)}/></>}
 <CollectionControls loading={page.loading} error={page.error} pageError={page.pageError} hasMore={!!page.next} loadingMore={page.loadingMore} disabled={busy} retry={page.refresh} more={()=>void page.more()} label="Load older messages"/>
 {!page.loading&&!page.error&&!page.items.length&&<Text style={s.body}>No visible messages.</Text>}
 {[...page.items].reverse().map(m=><View key={m.id} style={s.card}><Text style={s.muted}>{m.isMine?"You":thread.label} · {dateLabel(m.createdAt)}</Text><Text style={s.body}>{m.body}</Text>{!m.isMine&&<Button title="Report message" disabled={busy} onPress={()=>setReport(m.id)}/>}</View>)}
 {report&&<View style={s.card}><Text style={s.body}>Choose reason. Only the reported message may be reviewed.</Text>{(["harassment","safety","spam","other"] as MessageReason[]).map(reason=><Button key={reason} title={reason} onPress={()=>void action(()=>memberMessages.report(actor,report,reason),()=>{setReport(null);setNotice("Report recorded for review.");})} disabled={busy}/>)}<Button title="Cancel report" disabled={busy} onPress={()=>setReport(null)}/></View>}
 {thread.status==="accepted"&&<><Field label="Write a message" value={body} onChange={setBody} disabled={busy} multiline max={1000}/><Button title="Send message" disabled={busy||!body.trim()} primary onPress={()=>void action(()=>memberMessages.send(actor,id,body,sendMutation),()=>setBody(""))}/></>}
 </>}
 <Message text={notice}/>
 </View>;
}
