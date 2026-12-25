import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Switch,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useAuth} from "../src/auth-context";
import {useDemo} from "../src/demo/context";
import {demoUnreadMessages} from "../src/demo/domain";
import {Button,Message,Screen,s} from "../src/demo/ui";
import {getActivitySummary,setActivityPreference,type ActivityPreferences,type ActivitySummary} from "../src/activity-service";
export default function Activity(){const {user,loading,demoActive}=useAuth();if(loading)return <ActivityIndicator/>;if(demoActive)return <DemoActivity/>;if(!user)return <Screen title="Activity" warning="Sign in to see your own activity."><Button title="Sign in" onPress={()=>router.push("/sign-in")}/></Screen>;return <Connected key={user.id} actor={user.id}/>;}
type Summary=ActivitySummary;
function Content({prefs,summary,change,busy,demo=false}:{prefs:ActivityPreferences;summary:Summary;change:(kind:keyof ActivityPreferences,value:boolean)=>void;busy:boolean;demo?:boolean}){
 return <>
 <View style={s.card}><Text style={s.sub}>Community responses</Text><Text style={s.body}>{summary.responses} new {demo?"practice ":""}visible response notifications</Text><Button title="Response notifications and invitations" onPress={()=>router.push("/community-settings")}/><Button title="Followed discussions" onPress={()=>router.navigate("/followed-discussions")}/></View>
 <View style={s.card}><Text style={s.sub}>Member messaging</Text><View style={s.row}><Text style={s.body}>Show messaging activity</Text><Switch accessibilityLabel="Show messaging activity" value={prefs.messages} disabled={busy} onValueChange={v=>change("messages",v)}/></View>{prefs.messages&&<Text style={s.body}>{summary.requests} pending incoming requests · {summary.messages} {demo?"unread practice":"unread"} messages</Text>}<Button title="Open message inbox" onPress={()=>router.push("/messages")}/></View>
 <View style={s.card}><Text style={s.sub}>Professional support</Text><View style={s.row}><Text style={s.body}>Show support request activity</Text><Switch accessibilityLabel="Show support request activity" value={prefs.providers} disabled={busy} onValueChange={v=>change("providers",v)}/></View>{prefs.providers&&<Text style={s.body}>{summary.support} active {demo?"practice ":""}support requests (pending or acknowledged)</Text>}<Button title="Open support requests" onPress={()=>router.push("/support-requests")}/></View>
 </>;
}
function Connected({actor}:{actor:string}){
 const [prefs,setPrefs]=useState<ActivityPreferences|null>(null),[summary,setSummary]=useState<Summary|null>(null),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[loading,setLoading]=useState(true);const lock=useRef(false),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useFocusEffect(useCallback(()=>{let active=true;setLoading(true);setSummary(null);setNotice("");void getActivitySummary(actor).then(({preferences,summary})=>{if(active){setPrefs(preferences);setSummary(summary);}}).catch(e=>{if(active){setPrefs(null);setNotice(e instanceof Error?e.message:"Could not load activity.");}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[actor,refresh]));
 async function change(kind:keyof ActivityPreferences,value:boolean){if(lock.current)return;lock.current=true;setBusy(true);setNotice("");try{await setActivityPreference(actor,kind,value);if(mounted.current)setRefresh(n=>n+1);}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"Try again.");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 return <Screen title="Activity" warning="In-app summaries only; no push, SMS or email delivery is enabled. Summaries cover visible activity, not only the currently loaded pages. Journal entries never generate activity or notifications."><Button title="Refresh activity" disabled={busy||loading} onPress={()=>setRefresh(n=>n+1)}/>{loading?<ActivityIndicator/>:prefs&&summary?<Content prefs={prefs} summary={summary} change={(k,v)=>void change(k,v)} busy={busy}/>:null}<Message text={notice}/></Screen>;
}
function DemoActivity(){const {state,dispatch}=useDemo();const threads=state.messageThreads.filter(t=>!state.blocked.includes(t.member));return <Screen title="Demo activity" warning="Fictional, in-session summaries only. No real notifications are sent. Journal activity is excluded."><Content demo prefs={state.activityPrefs} summary={{responses:state.notices.filter(n=>!n.read&&state.posts.some(p=>p.id===n.postId&&p.status==="published")).length,messages:demoUnreadMessages(state),requests:threads.filter(t=>t.incoming&&t.status==="pending").length,support:Object.values(state.inquiryDetails).filter(r=>r.status==="pending"||r.status==="accepted").length}} change={(kind,value)=>dispatch({kind:"activityPref",preference:kind,value})} busy={false}/></Screen>;}
