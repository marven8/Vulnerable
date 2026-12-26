import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Switch,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useAuth} from "../src/auth-context";
import {Button,Message,Screen,s,dateLabel} from "../src/demo/ui";
import {DemoSupportRequests} from "../src/demo/providers";
import {usePagedCollection} from "../src/use-paged-collection";
import {CollectionControls} from "../src/CollectionControls";
import type {CollectionCursor} from "../src/collection-pages";
import {supportRequests} from "../src/provider-request-service";
import {REQUEST_KINDS,TIME_PREFERENCES,canTransition,type ProviderRequest,type RequestSettings,type RequestStatus} from "../src/provider-request-domain";
export default function SupportRequests(){const {user,loading,demoActive,demoAccountId}=useAuth();if(loading)return <ActivityIndicator/>;if(demoActive)return <DemoSupportRequests key={demoAccountId??"practice"}/>;if(!user)return <Screen title="Support requests" warning="Sign in to view your own requests."><Button title="Sign in" onPress={()=>router.push("/sign-in")}/></Screen>;return <Connected key={user.id} actor={user.id}/>;}
function Connected({actor}:{actor:string}){
 const [prefs,setPrefs]=useState<RequestSettings|null>(null),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[confirm,setConfirm]=useState<string|null>(null),[loading,setLoading]=useState(true), [prefsError,setPrefsError]=useState("");
 const lock=useRef(false),mounted=useRef(false);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const fetchRequests=useCallback((cursor:CollectionCursor|null)=>supportRequests.list(actor,cursor),[actor,refresh]);
 const page=usePagedCollection(fetchRequests),rows=page.items;
 useFocusEffect(useCallback(()=>{let alive=true;setLoading(true);setPrefs(null);setPrefsError("");void supportRequests.settings(actor).then(p=>{if(alive)setPrefs(p);}).catch(e=>{if(alive)setPrefsError(e instanceof Error?e.message:"Could not load settings.");}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[actor,refresh]));
 async function action(work:()=>Promise<unknown>){if(lock.current)return;lock.current=true;setBusy(true);setNotice("");try{await work();if(mounted.current){setConfirm(null);setRefresh(n=>n+1);setNotice("Request settings updated.");}}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"Try again.");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 function decide(r:ProviderRequest,status:Exclude<RequestStatus,"pending">){void action(()=>supportRequests.decide(actor,r.id,status));}
 return <Screen title="Support requests" warning="A request or acceptance is not a booked appointment, guarantee of care, medical record, or payment. No clinical details or contact information are collected here.">
 <Button title="Explore providers" onPress={()=>router.push("/providers")}/><Button title="Refresh requests" disabled={busy||loading||page.loading} onPress={()=>setRefresh(n=>n+1)}/>
 <Message text={prefsError}/>{prefs?.eligible&&<View style={s.card}><Text style={s.sub}>Provider preferences</Text><Text style={s.body}>Receive structured requests (turning off cancels pending requests).</Text><Switch accessibilityLabel="Allow provider inquiries" value={prefs.allowRequests} disabled={busy} onValueChange={allow=>void action(()=>supportRequests.setSettings(actor,allow))}/></View>}
 {!page.loading&&!page.error&&!rows.length?<Text style={s.body}>No visible requests.</Text>:rows.map(r=><View key={r.id} style={s.card}><Text style={s.sub}>{r.displayName}</Text><Text style={s.body}>{r.direction==="incoming"?"Received":"Sent"} · {REQUEST_KINDS[r.kind]} · {TIME_PREFERENCES[r.timePreference]}</Text><Text style={s.body}>Status: {r.status} · {dateLabel(r.updatedAt)}</Text>{r.status==="accepted"&&<Text style={s.muted}>Provider acknowledged the request. No appointment time has been arranged.</Text>}
 {canTransition(r.status,r.direction,"accepted")&&<><Button title="Accept request" disabled={busy} onPress={()=>decide(r,"accepted")}/><Button title="Decline request" disabled={busy} onPress={()=>decide(r,"declined")}/></>}
 {canTransition(r.status,r.direction,"cancelled")&&(confirm===r.id?<><Text style={s.body}>Cancel this support request?</Text><Button title="Confirm cancellation" disabled={busy} onPress={()=>decide(r,"cancelled")}/><Button title="Keep request" onPress={()=>setConfirm(null)}/></>:<Button title="Cancel request" disabled={busy} onPress={()=>setConfirm(r.id)}/>)}</View>)}
 <CollectionControls loading={page.loading} error={page.error} pageError={page.pageError} hasMore={!!page.next} loadingMore={page.loadingMore} disabled={busy} retry={page.refresh} more={()=>void page.more()} label="Load older requests"/>
 <Message text={notice}/>
 </Screen>;
}
