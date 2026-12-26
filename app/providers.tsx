import React,{useCallback,useRef,useState,useEffect} from "react";
import {ActivityIndicator,Linking,ScrollView,Switch,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {DemoDirectory} from "../src/demo/providers";
import {useAuth} from "../src/auth-context";
import {providers,providersConfigured} from "../src/provider-service";
import {CATEGORY_LABELS,safeContactUrl,type Provider,type ProviderCategory} from "../src/provider-domain";
import {Action,CategoryPicker,Field,providerStyles as s} from "../src/ProviderUI";
import {supportRequests} from "../src/provider-request-service";
import {REQUEST_KINDS,TIME_PREFERENCES,type RequestKind,type TimePreference} from "../src/provider-request-domain";
import {Choice} from "../src/demo/ui";
import {colors} from "../src/theme";
import {usePagedCollection} from "../src/use-paged-collection";
import {CollectionControls} from "../src/CollectionControls";
import type {CollectionCursor} from "../src/collection-pages";
export default function ProviderDirectory(){const {user,loading,demoActive,demoAccountId}=useAuth();if(loading)return <ActivityIndicator color={colors.purple}/>;if(demoActive)return <DemoDirectory key={demoAccountId??"practice"}/>;return <Directory key={user?.id??"guest"} actor={user?.id??null}/>;}
function Directory({actor}:{actor:string|null}){
 const [category,setCategory]=useState<ProviderCategory|null>(null),[query,setQuery]=useState(""),[search,setSearch]=useState(""),[accepting,setAccepting]=useState(false),[saved,setSaved]=useState(false) ,[error,setError]=useState(""),[refresh,setRefresh]=useState(0),[busy,setBusy]=useState(false);
 const [request,setRequest]=useState<string|null>(null),[kind,setKind]=useState<RequestKind>("availability"),[time,setTime]=useState<TimePreference>("flexible");
 const active=useRef(false),lock=useRef(false);useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 const fetchPage=useCallback((cursor:CollectionCursor|null)=>providers.list(actor,category,search,accepting,saved,cursor),[actor,category,search,accepting,saved,refresh]);
 const page=usePagedCollection(fetchPage,providersConfigured),rows=page.items,loading=page.loading,loadError=page.error;
 useFocusEffect(useCallback(()=>{setError("");setRequest(null);},[actor,category,search,accepting,saved,refresh]));
 async function toggle(row:Provider){if(!actor||lock.current)return;lock.current=true;setBusy(true);setError("");try{await providers.save(actor,row.id,!row.saved);if(active.current)setRefresh(n=>n+1);}catch(e){if(active.current)setError(e instanceof Error?e.message:"Try again.");}finally{lock.current=false;if(active.current)setBusy(false);}}
 async function sendRequest(id:string){if(!actor||lock.current)return;lock.current=true;setBusy(true);setError("");try{await supportRequests.create(actor,id,kind,time);if(active.current){setRequest(null);router.push("/support-requests");}}catch(e){if(active.current)setError(e instanceof Error?e.message:"Try again.");}finally{lock.current=false;if(active.current)setBusy(false);}}
 return <ScrollView style={s.screen} contentContainerStyle={s.content}>
 <Text accessibilityRole="header" style={s.heading}>Professional support</Text><Text style={s.body}>Explore independently reviewed providers when you are ready. Categories distinguish licensed professionals from coaches, peer support and other support. This directory is not emergency care or a guarantee of suitability.</Text>
 {actor&&<Action label="Support requests" onPress={()=>router.push("/support-requests")}/>}
 <Action label="Apply to be listed" onPress={()=>router.push("/provider-application" as never)}/>
 <CategoryPicker value={category} onChange={setCategory} all/>
 <Field label="Search by name, focus or location" value={query} onChangeText={setQuery} maxLength={120}/><Action label="Search providers" onPress={()=>{setSearch(query);setRefresh(n=>n+1);}}/>
 <View style={s.row}><Text style={s.label}>Accepting new clients</Text><Switch accessibilityLabel="Accepting new clients" value={accepting} onValueChange={setAccepting}/></View>
 {actor&&<View style={s.row}><Text style={s.label}>Saved providers only</Text><Switch accessibilityLabel="Saved providers only" value={saved} onValueChange={setSaved}/></View>}
 {!providersConfigured?<Text style={s.body}>Preview: connect the secure provider service to see verified listings. No sample profiles are presented as real providers.</Text>:loading?<ActivityIndicator color={colors.purple}/>:loadError?<><Text accessibilityRole="alert" style={s.body}>{loadError}</Text><Action label="Retry provider search" onPress={()=>setRefresh(n=>n+1)}/></>:!rows.length?<Text style={s.body}>No currently verified providers match these filters.</Text>:rows.map(p=><View key={p.id} style={s.card}><Text style={s.label}>{p.displayName}</Text><Text style={s.body}>{CATEGORY_LABELS[p.category]}</Text><Text style={s.body}>{p.focus}</Text><Text style={s.body}>{p.location} · {p.acceptingNew?"Accepting new clients":"Availability not confirmed"}</Text><Text style={s.body}>Review valid until {p.verifiedUntil.slice(0,10)}</Text>{actor&&<Action label={p.saved?"Remove from saved":"Save provider"} disabled={busy} onPress={()=>void toggle(p)}/>} {actor&&p.allowsRequests&&<>{request===p.id?<View style={s.card}><Text style={s.label}>Send a structured support request</Text><Text style={s.body}>No appointment is booked. No personal or clinical information is shared.</Text>{(Object.keys(REQUEST_KINDS) as RequestKind[]).map(k=><Choice key={k} title={REQUEST_KINDS[k]} selected={kind===k} onPress={()=>setKind(k)}/>)}{(Object.keys(TIME_PREFERENCES) as TimePreference[]).map(t=><Choice key={t} title={TIME_PREFERENCES[t]} selected={time===t} onPress={()=>setTime(t)}/>)}<Action label="Send support request" disabled={busy} onPress={()=>void sendRequest(p.id)}/><Action label="Cancel" disabled={busy} onPress={()=>setRequest(null)}/></View>:<Action label="Request support" disabled={busy} onPress={()=>{setKind("availability");setTime("flexible");setRequest(p.id);}}/>}</>} {safeContactUrl(p.contactUrl)&&<><Text style={s.body}>The provider’s external website opens outside The Vulnerable.</Text><Action label="Open provider website" onPress={()=>{const url=safeContactUrl(p.contactUrl);if(url)void Linking.openURL(url).catch(()=>{if(active.current)setError("Could not open provider website.");});}}/></>}</View>)}
 {providersConfigured&&!loading&&!loadError&&<CollectionControls loading={false} error="" pageError={page.pageError} hasMore={!!page.next} loadingMore={page.loadingMore} disabled={busy} retry={page.refresh} more={()=>void page.more()} label="Load more providers"/>}
 {error!==""&&<><Text accessibilityRole="alert" style={s.body}>{error}</Text><Action label="Try again" onPress={()=>setRefresh(n=>n+1)}/></>}
 </ScrollView>;
}
