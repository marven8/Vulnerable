import React,{useState} from "react";
import {Text,View} from "react-native";
import {router} from "expo-router";
import {useAuth} from "../src/auth-context";
import {useDemo} from "../src/demo/context";
import {Button,Choice,Field,Message,Screen,s} from "../src/demo/ui";
export default function PracticeReview(){const {demoActive}=useAuth();return demoActive?<Practice/>:<Screen title="Practice review" warning="This training screen is only available in fictional demo mode; it does not grant staff access."><Button title="Go home" onPress={()=>router.replace("/")}/></Screen>;}
function Practice(){
 const {state,dispatch}=useDemo();const [filter,setFilter]=useState<"all"|"pending"|"resolved">("pending"),[selected,setSelected]=useState<string|null>(null),[note,setNote]=useState(""),[notice,setNotice]=useState(""),[appNote,setAppNote]=useState("");
 function decide(id:string,decision:"dismissed"|"removed"){if(!note.trim()){setNotice("Add a fictional review reason.");return;}dispatch({kind:"reviewReport",id,decision,note});setSelected(null);setNote("");setNotice("Practice decision recorded locally. No real moderation action occurred.");}
 const visible=state.reports.filter(r=>filter==="all"||(filter==="pending"?r.status==="pending":r.status!=="pending"));
 return <Screen title="Practice moderation queue" warning="This is a fictional review exercise only. No staff permissions, real reports, or community moderation actions are granted.">
 <Text style={s.sub}>Fictional provider application review</Text>
 {state.application&&state.applicationReview?<View style={s.card}><Text style={s.sub}>{state.application.name}</Text><Text style={s.body}>Application status: {state.applicationReview.status}</Text><Text style={s.body}>{state.application.focus} · {state.application.location}</Text><Text style={s.muted}>Sample credential reference: {state.application.credential}. No real verification.</Text>{!!state.applicationReview.note&&<Text style={s.body}>Previous fictional decision: {state.applicationReview.note}</Text>}{["pending","approved","suspended"].includes(state.applicationReview.status)&&<Field label="Fictional provider decision reason" value={appNote} onChange={setAppNote} max={500}/>}
 {["pending","suspended"].includes(state.applicationReview.status)&&<><Button title="Simulate approve application" onPress={()=>{if(!appNote.trim()){setNotice("Add a fictional provider decision reason.");return;}dispatch({kind:"applicationReview",decision:"approved",note:appNote});setAppNote("");setNotice("Fictional provider approval recorded. No real credential was verified.");}}/><Button title="Simulate reject application" onPress={()=>{if(!appNote.trim()){setNotice("Add a fictional provider decision reason.");return;}dispatch({kind:"applicationReview",decision:"rejected",note:appNote});setAppNote("");setNotice("Fictional provider rejection recorded.");}}/></>}
 {state.applicationReview.status==="approved"&&<Button title="Simulate suspend application" onPress={()=>{if(!appNote.trim()){setNotice("Add a fictional provider decision reason.");return;}dispatch({kind:"applicationReview",decision:"suspended",note:appNote});setAppNote("");setNotice("Fictional listing suspended.");}}/>}
 <Button title="Return to practice application" onPress={()=>router.navigate("/provider-application")}/></View>:<View style={s.card}><Text style={s.body}>No practice application submitted yet.</Text><Button title="Open practice provider application" onPress={()=>router.navigate("/provider-application")}/></View>}
 <Text style={s.sub}>Fictional community and message reports</Text>
 <View style={s.row}>{(["all","pending","resolved"] as const).map(f=><Choice title={f} key={f} selected={filter===f} onPress={()=>{setSelected(null);setFilter(f);}}/>)}</View>
 {!visible.length&&<Text style={s.body}>No matching practice reports. Report fictional content in Explore to try this workflow.</Text>}
 {visible.map(r=><View key={r.id} style={s.card}><Text style={s.sub}>{r.reason}</Text><Text style={s.muted}>{r.kind==="message"?"Member message report":"Community report"}</Text><Text style={s.body}>Practice status: {r.status}</Text>{r.note&&<Text style={s.muted}>{r.note}</Text>}{r.status==="pending"&&(selected===r.id?<><Field label="Fictional decision reason" value={note} onChange={setNote} max={500}/><Button title="Simulate dismiss report" onPress={()=>decide(r.id,"dismissed")}/><Button title="Simulate remove content" onPress={()=>decide(r.id,"removed")}/><Button title="Cancel review" onPress={()=>setSelected(null)}/></>:<Button title="Review practice report" onPress={()=>{setNote("");setSelected(r.id);}}/>)}</View>)}
 <Message text={notice}/><Button title="Back to community settings" onPress={()=>router.navigate("/community-settings")}/>
 </Screen>;
}
