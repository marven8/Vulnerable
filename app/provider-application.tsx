import React,{useEffect,useRef,useState} from "react";
import {ActivityIndicator,ScrollView,Switch,Text,View} from "react-native";
import {router} from "expo-router";
import {DemoApplication} from "../src/demo/providers";
import {useAuth} from "../src/auth-context";
import {providers,providersConfigured} from "../src/provider-service";
import {EMPTY_PROVIDER,type ProviderDraft,type Application} from "../src/provider-domain";
import {Action,CategoryPicker,Field,providerStyles as s} from "../src/ProviderUI";
import {colors} from "../src/theme";
export default function ProviderApplication(){const {user,loading,demoActive,demoAccountId}=useAuth();if(loading)return <ActivityIndicator color={colors.purple}/>;if(demoActive)return <DemoApplication key={demoAccountId??"practice"}/>;if(!user)return <View style={s.content}><Text style={s.heading}>Provider application</Text><Text>Sign in to submit or manage your own application.</Text><Action label="Sign in" onPress={()=>router.push("/sign-in?returnTo=/provider-application" as never)}/></View>;return <ApplicationForm key={user.id} actor={user.id}/>;}
function ApplicationForm({actor}:{actor:string}){
 const [draft,setDraft]=useState<ProviderDraft>(EMPTY_PROVIDER),[existing,setExisting]=useState<Application|null>(null),[loading,setLoading]=useState(true),[loadFailed,setLoadFailed]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState(""),[refresh,setRefresh]=useState(0);
 const mounted=useRef(false),lock=useRef(false);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useEffect(()=>{let active=true;setLoading(true);setError("");setLoadFailed(false);void providers.own(actor).then(a=>{if(active){setExisting(a);setDraft(a?{category:a.category,displayName:a.displayName,focus:a.focus,location:a.location,acceptingNew:a.acceptingNew,contactUrl:a.contactUrl??"",credentialReference:a.credentialReference}:EMPTY_PROVIDER);}}).catch(e=>{if(active){setError(e.message);setLoadFailed(true);}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[actor,refresh]);
 function change<K extends keyof ProviderDraft>(key:K,value:ProviderDraft[K]){setDraft(d=>({...d,[key]:value}));}
 async function submit(){if(lock.current)return;lock.current=true;setBusy(true);setError("");setMessage("");try{await providers.submit(actor,draft);if(mounted.current){setMessage("Application submitted for independent review. It is not publicly visible.");setRefresh(n=>n+1);}}catch(e){if(mounted.current)setError(e instanceof Error?e.message:"Could not submit.");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(!providersConfigured)return <View style={s.content}><Text style={s.body}>Connect the development provider service before submitting an application.</Text></View>;
 if(loadFailed)return <View style={s.content}><Text accessibilityRole="alert" style={s.body}>{error}</Text><Action label="Try again" onPress={()=>setRefresh(n=>n+1)}/></View>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
 <Text accessibilityRole="header" style={s.heading}>Provider application</Text><Text style={s.body}>A staff reviewer must independently verify your credentials before your listing appears. Editing an approved listing returns it to review. Your credential reference is private to reviewers and you; do not enter patient information, passwords or identity documents.</Text>
 {existing&&<Text style={s.label}>Status: {existing.status}</Text>}
 {message!==""&&<Text accessibilityRole="alert" style={s.body}>{message}</Text>}
 <CategoryPicker value={draft.category} onChange={v=>{if(v)change("category",v);}}/>
 <Field label="Public professional name" value={draft.displayName} onChangeText={v=>change("displayName",v)} maxLength={80}/>
 <Field label="Support focus" value={draft.focus} onChangeText={v=>change("focus",v)} maxLength={500} multiline/>
 <Field label="General service location or online" value={draft.location} onChangeText={v=>change("location",v)} maxLength={120}/>
 <View style={s.row}><Text style={s.label}>Accepting new clients</Text><Switch accessibilityLabel="Accepting new clients" value={draft.acceptingNew} onValueChange={v=>change("acceptingNew",v)}/></View>
 <Field label="Public HTTPS contact website (optional)" value={draft.contactUrl} onChangeText={v=>change("contactUrl",v)} maxLength={500}/>
 <Field label="Private credential reference" value={draft.credentialReference} onChangeText={v=>change("credentialReference",v)} maxLength={300}/>
 {error!==""&&<Text accessibilityRole="alert" style={s.body}>{error}</Text>}
 <Action label={busy?"Submitting…":"Submit for review"} disabled={busy||existing?.status==="suspended"} onPress={()=>void submit()}/>
 {existing?.status==="suspended"&&<Text style={s.body}>A suspended application requires staff review.</Text>}
 </ScrollView>;
}
