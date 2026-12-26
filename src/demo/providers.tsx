import React,{useState} from "react";
import {Switch,Text,View} from "react-native";
import {router} from "expo-router";
import {CATEGORY_LABELS,PROVIDER_CATEGORIES,type ProviderCategory} from "../provider-domain";
import {REQUEST_KINDS,TIME_PREFERENCES,type RequestKind,type TimePreference} from "../provider-request-domain";
import {useDemo} from "./context";
import {Button,Choice,Field,Message,Screen,s} from "./ui";
const examples=[
 {id:"demo-provider-1",category:"licensed",name:"Fictional therapist example",focus:"Life transitions, grief and relationships",location:"Online (sample)",accepting:true},
 {id:"demo-provider-2",category:"coach",name:"Fictional coach example",focus:"Personal growth and work goals",location:"New York (sample)",accepting:false},
 {id:"demo-provider-3",category:"peer",name:"Fictional peer-support example",focus:"Shared experiences, emotional support",location:"Online (sample)",accepting:true},
 {id:"demo-provider-4",category:"other",name:"Fictional support example",focus:"Family support and practical guidance",location:"Online (sample)",accepting:false}
] satisfies {id:string;category:ProviderCategory;name:string;focus:string;location:string;accepting:boolean}[];
export function DemoDirectory(){
 const {state,dispatch}=useDemo();const [query,setQuery]=useState(""),[category,setCategory]=useState<ProviderCategory|null>(null),[accepting,setAccepting]=useState(false),[saved,setSaved]=useState(false),[detail,setDetail]=useState<string|null>(null);
 const [kind,setKind]=useState<RequestKind>("availability"),[time,setTime]=useState<TimePreference>("flexible");
 const own=state.application&&state.applicationReview?.status==="approved"?{id:"demo-own-provider",name:"Fictional listing: "+state.application.name,category:state.application.category,focus:state.application.focus,location:state.application.location,accepting:state.application.accepting}:null;
 const listings=own?[...examples,...state.peerProviders,own]:[...examples,...state.peerProviders];
 const selected=listings.find(x=>x.id===detail);
 const visible=listings.filter(x=>(!category||category===x.category)&&(!accepting||x.accepting)&&(!saved||state.savedProviders.includes(x.id))&&[x.name,CATEGORY_LABELS[x.category],x.focus,x.location].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 return <Screen title="Demo support directory" warning="All listings are fictional illustrations, not actual professionals, verified credentials, appointments or available services. No contact is sent.">
 {selected?<View style={s.card}><Button title="Back to directory" onPress={()=>setDetail(null)}/><Text style={s.sub}>{selected.name}</Text><Text style={s.body}>{CATEGORY_LABELS[selected.category]}</Text><Text style={s.body}>{selected.focus}</Text><Text style={s.body}>{selected.location} · {selected.accepting?"Sample availability":"Sample unavailable"}</Text><Text style={s.body}>Credential verification: illustrative only, not verified.</Text>{selected.id==="demo-own-provider"&&<Text style={s.body}>Your practice listing was approved by the simulator. You cannot request support from your own listing.</Text>}<Button title={state.savedProviders.includes(selected.id)?"Remove saved example":"Save example"} onPress={()=>dispatch({kind:"saveProvider",id:selected.id})}/>{selected.id!=="demo-own-provider"&&selected.accepting&&!state.inquiries.includes(selected.id)&&<><Text style={s.sub}>Practice request</Text>{(Object.keys(REQUEST_KINDS) as RequestKind[]).map(k=><Choice key={k} title={REQUEST_KINDS[k]} selected={kind===k} onPress={()=>setKind(k)}/>)}{(Object.keys(TIME_PREFERENCES) as TimePreference[]).map(t=><Choice key={t} title={TIME_PREFERENCES[t]} selected={time===t} onPress={()=>setTime(t)}/>)}</>}<Button title="Simulate inquiry" disabled={selected.id==="demo-own-provider"||!selected.accepting||state.inquiries.includes(selected.id)} onPress={()=>dispatch({kind:"inquiry",id:selected.id,requestKind:kind,time})}/>{state.inquiries.includes(selected.id)&&<Text accessibilityRole="alert" style={s.body}>{selected.id.startsWith("demo-provider-account-")?"Practice inquiry recorded for the other saved account.":"Practice inquiry recorded. No message was sent."}</Text>}{state.inquiries.includes(selected.id)&&<Button title="View practice requests" onPress={()=>router.push("/support-requests")}/>}</View>:<>
 <Button title="View practice requests" onPress={()=>router.push("/support-requests")}/>
 <Button title="Practice provider application" onPress={()=>router.push("/provider-application")}/>
 <Field label="Search fictional listings" value={query} onChange={setQuery}/>
 <View style={s.row}>{[null,...PROVIDER_CATEGORIES].map(c=><Choice key={c??"all"} title={c?CATEGORY_LABELS[c]:"All categories"} selected={category===c} onPress={()=>setCategory(c)}/>)}</View>
 <View style={s.row}><Text style={s.body}>Simulated availability</Text><Switch accessibilityLabel="Simulated availability" value={accepting} onValueChange={setAccepting}/></View>
 <View style={s.row}><Text style={s.body}>Saved examples only</Text><Switch accessibilityLabel="Saved examples only" value={saved} onValueChange={setSaved}/></View>
 {visible.length===0&&<Text style={s.body}>No matching examples.</Text>}
 {visible.map(x=><View key={x.id} style={s.card}><Text style={s.sub}>{x.name}</Text><Text style={s.body}>{CATEGORY_LABELS[x.category]} · {x.focus}</Text><Text style={s.muted}>{x.location}</Text><Button title="View fictional provider" onPress={()=>setDetail(x.id)}/><Button title={state.savedProviders.includes(x.id)?"Remove saved example":"Save example"} onPress={()=>dispatch({kind:"saveProvider",id:x.id})}/></View>)}
 </>}
 </Screen>;
}
export function DemoApplication(){
 const {state,dispatch}=useDemo();const [draft,setDraft]=useState(state.application??{name:"",category:"licensed" as ProviderCategory,focus:"",location:"",credential:"",accepting:false}),[notice,setNotice]=useState("");
 return <Screen title="Demo provider application" warning="Practice only. Do not enter real credentials, licenses, identifying documents or patient information. Nothing is sent to a reviewer.">
 {state.applicationReview&&<View style={s.card}><Text style={s.sub}>Practice status: {state.applicationReview.status==="pending"?"pending review":state.applicationReview.status}</Text>{!!state.applicationReview.note&&<Text style={s.body}>Fictional reviewer note: {state.applicationReview.note}</Text>}<Button title="Open practice review queue" onPress={()=>router.navigate("/practice-review")}/>{state.applicationReview.status==="approved"&&<Button title="View practice directory listing" onPress={()=>router.navigate("/providers")}/>}</View>}
 <Field label="Fictional professional name" value={draft.name} onChange={name=>setDraft(d=>({...d,name}))} max={80}/>
 {PROVIDER_CATEGORIES.map(category=><Choice key={category} title={CATEGORY_LABELS[category]} selected={draft.category===category} onPress={()=>setDraft(d=>({...d,category}))}/>)}
 <Field label="Fictional support focus" value={draft.focus} onChange={focus=>setDraft(d=>({...d,focus}))} max={300}/><Field label="Fictional location" value={draft.location} onChange={location=>setDraft(d=>({...d,location}))}/>
 <Field label="Sample credential reference" value={draft.credential} onChange={credential=>setDraft(d=>({...d,credential}))}/>
 <Choice title="Simulate availability" checkbox selected={draft.accepting} onPress={()=>setDraft(d=>({...d,accepting:!d.accepting}))}/>
 <Button title="Submit practice application" primary disabled={state.applicationReview?.status==="suspended"} onPress={()=>{if(![draft.name,draft.focus,draft.location,draft.credential].every(x=>x.trim())){setNotice("Complete all fictional fields.");return;}dispatch({kind:"application",application:draft});setNotice("Practice application recorded. Independent real verification is not connected.");}}/><Message text={notice}/>
 </Screen>;
}

export function DemoSupportRequests(){
 const {state,dispatch}=useDemo();
 return <Screen title="Practice support requests" warning="All provider activity is fictional. No request, contact, appointment or payment is actually sent.">
 <Button title="Return to directory" onPress={()=>router.push("/providers")}/>
 {state.providerInbox.length>0&&<><Text style={s.sub}>Incoming practice provider requests</Text>{state.providerInbox.map(row=><View key={row.member} style={s.card}><Text style={s.buttonText}>{row.label}</Text><Text style={s.body}>{REQUEST_KINDS[row.kind]} · {TIME_PREFERENCES[row.time]} · {row.status}</Text>{row.status==="pending"&&state.applicationReview?.status==="approved"&&<><Button title="Accept account support request" onPress={()=>dispatch({kind:"providerReply",member:row.member,decision:"accepted"})}/><Button title="Decline account support request" onPress={()=>dispatch({kind:"providerReply",member:row.member,decision:"declined"})}/></>}</View>)}</>}{!state.inquiries.length&&<Text style={s.body}>No practice requests yet.</Text>}
 {state.inquiries.map(id=>{const row=state.inquiryDetails[id];if(!row)return null;return <View key={id} style={s.card}><Text style={s.sub}>{[...examples,...state.peerProviders].find(p=>p.id===id)?.name??"Fictional provider"}</Text><Text style={s.body}>{REQUEST_KINDS[row.kind]} · {TIME_PREFERENCES[row.time]}</Text><Text accessibilityRole="alert" style={s.body}>Practice status: {row.status}</Text>{row.status==="pending"&&id.startsWith("demo-provider-account-")&&<Text style={s.muted}>Waiting for the other practice provider account to respond.</Text>}{row.status==="pending"&&!id.startsWith("demo-provider-account-")&&<><Button title="Simulate provider acceptance" onPress={()=>dispatch({kind:"inquiryDecision",id,decision:"accepted"})}/><Button title="Simulate provider decline" onPress={()=>dispatch({kind:"inquiryDecision",id,decision:"declined"})}/></>}{row.status==="accepted"&&<Text style={s.muted}>This is an acknowledgement, not a booked appointment.</Text>}{["pending","accepted"].includes(row.status)&&<Button title="Cancel practice request" onPress={()=>dispatch({kind:"inquiryDecision",id,decision:"cancelled"})}/>}</View>;})}
 </Screen>;
}
