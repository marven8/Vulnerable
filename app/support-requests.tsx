import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Switch,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useAuth} from "../src/auth-context";
import {Button,Message,Screen,s,dateLabel} from "../src/demo/ui";
import {DemoSupportRequests} from "../src/demo/providers";
import {supportRequests} from "../src/provider-request-service";
import {REQUEST_KINDS,TIME_PREFERENCES,canTransition,type ProviderRequest,type RequestSettings,type RequestStatus} from "../src/provider-request-domain";
export default function SupportRequests(){const {user,loading,demoActive}=useAuth();if(loading)return <ActivityIndicator/>;if(demoActive)return <DemoSupportRequests/>;if(!user)return <Screen title="Support requests" warning="Sign in to view your own requests."><Button title="Sign in" onPress={()=>router.push("/sign-in")}/></Screen>;return <Connected key={user.id} actor={user.id}/>;}
function Connected({actor}:{actor:string}){
 const [rows,setRows]=useState<ProviderRequest[]>([]),[prefs,setPrefs]=useState<RequestSettings|null>(null),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[confirm,setConfirm]=useState<string|null>(null),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState("");
 const lock=useRef(false),mounted=useRef(false);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useFocusEffect(useCallback(()=>{let alive=true;setLoading(true);setRows([]);setLoadError("");void Promise.all([supportRequests.settings(actor),supportRequests.list(actor)]).then(([p,r])=>{if(alive){setPrefs(p);setRows(r);}}).catch(()=>{if(alive){setPrefs(null);setLoadError("Could not load support requests. Check your connection and try again.");}}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[actor,refresh]));
 async function action(work:()=>Promise<unknown>){if(lock.current)return;lock.current=true;setBusy(true);setNotice("");try{await work();if(mounted.current){setConfirm(null);setRefresh(n=>n+1);setNotice("Request settings updated.");}}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"Try again.");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 function decide(r:ProviderRequest,status:Exclude<RequestStatus,"pending">){void action(()=>supportRequests.decide(actor,r.id,status));}
 return <Screen title="Support requests" warning="A request or acceptance is not a booked appointment, guarantee of care, medical record, or payment. No clinical details or contact information are collected here.">
 <Button title="Explore providers" onPress={()=>router.push("/providers")}/><Button title="Refresh requests" disabled={busy||loading} onPress={()=>setRefresh(n=>n+1)}/>
 {!loading&&!loadError&&prefs?.eligible&&<View style={s.card}><Text style={s.sub}>Provider preferences</Text><Text style={s.body}>Receive structured requests (turning off cancels pending requests).</Text><Switch accessibilityLabel="Allow provider inquiries" value={prefs.allowRequests} disabled={busy} onValueChange={allow=>void action(()=>supportRequests.setSettings(actor,allow))}/></View>}
 {loading?<ActivityIndicator/>:loadError?<Message text={loadError}/>:!rows.length?<Text style={s.body}>No visible requests.</Text>:rows.map(r=><View key={r.id} style={s.card}><Text style={s.sub}>{r.displayName}</Text><Text style={s.body}>{r.direction==="incoming"?"Received":"Sent"} · {REQUEST_KINDS[r.kind]} · {TIME_PREFERENCES[r.timePreference]}</Text><Text style={s.body}>Status: {r.status} · {dateLabel(r.updatedAt)}</Text>{r.status==="accepted"&&<Text style={s.muted}>Provider acknowledged the request. No appointment time has been arranged.</Text>}
 {canTransition(r.status,r.direction,"accepted")&&<><Button title="Accept request" disabled={busy} onPress={()=>decide(r,"accepted")}/><Button title="Decline request" disabled={busy} onPress={()=>decide(r,"declined")}/></>}
 {canTransition(r.status,r.direction,"cancelled")&&(confirm===r.id?<><Text style={s.body}>Cancel this support request?</Text><Button title="Confirm cancellation" disabled={busy} onPress={()=>decide(r,"cancelled")}/><Button title="Keep request" onPress={()=>setConfirm(null)}/></>:<Button title="Cancel request" disabled={busy} onPress={()=>setConfirm(r.id)}/>)}</View>)}
 <Message text={notice}/>
 </Screen>;
}
