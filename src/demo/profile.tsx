import React,{useState} from "react";
import {Text,View,Switch} from "react-native";
import {router} from "expo-router";
import {IdentityModePicker} from "../IdentityModePicker";
import {validateProfileInput,toPublicProfile,type Profile} from "../profile-identity";
import {RESPONSE_LABELS} from "../community-domain";
import {useDemo} from "./context";
import {DEMO_TYPES,demoMemberLabel,isAccountMember,type DemoProfile} from "./domain";
import {Screen,Button,Choice,Field,Message,s} from "./ui";
export function DemoProfileScreen({onExit}:{onExit:()=>void}){
 const {state,dispatch,workspace,exit}=useDemo();const [draft,setDraft]=useState(state.profile),[notice,setNotice]=useState("");
 function change(v:Partial<DemoProfile>){setDraft(d=>({...d,...v}));setNotice("");}
 function save(){try{const value=validateProfileInput({identityMode:draft.mode,username:draft.username||null,displayName:draft.displayName||null,bio:draft.bio,interests:draft.interests.split(","),supportTopics:draft.topics.split(","),visibility:draft.visibility});dispatch({kind:"profile",profile:{...draft,username:value.username??"",displayName:value.displayName??"",bio:value.bio??"",interests:(value.interests??[]).join(", "),topics:(value.supportTopics??[]).join(", ")}});setNotice("Demo profile saved.");}catch(e){setNotice(e instanceof Error?e.message:"Profile not saved.");}}
 return <Screen title="Demo profile">
 <View style={s.card}><Text style={s.sub}>{draft.avatar} Your space</Text><Text style={s.body}>Signed in as {workspace.accounts.find(a=>a.id===workspace.active)?.email}</Text><Text style={s.body}>Personalize your fictional profile. Your real identity is not required.</Text></View>
 <Text style={s.sub}>Personal information</Text><IdentityModePicker value={draft.mode} onChange={mode=>change({mode})}/>
 <Field label="Fictional username" value={draft.username} onChange={username=>change({username})} max={24}/><Field label="Fictional display name" value={draft.displayName} onChange={displayName=>change({displayName})} max={50}/>
 <Text style={s.body}>Fictional avatar (no photo uploads)</Text><View style={s.row}>{["♡","☀","✿","★"].map(avatar=><Choice key={avatar} title={avatar} selected={draft.avatar===avatar} onPress={()=>change({avatar})}/>)}</View>
 <Field label="Fictional bio" value={draft.bio} onChange={bio=>change({bio})} max={240} multiline/><Field label="Interests (comma separated)" value={draft.interests} onChange={interests=>change({interests})} max={240}/><Field label="Support topics (comma separated)" value={draft.topics} onChange={topics=>change({topics})} max={240}/>
 <Text style={s.sub}>Privacy and safety</Text>{(["private","members","public"] as const).map(visibility=><Choice key={visibility} title={visibility==="private"?"Private profile":visibility==="members"?"Members only":"Public profile"} selected={draft.visibility===visibility} onPress={()=>change({visibility})}/>)}
 <Button title="Save demo profile" primary onPress={save}/><Message text={notice}/><Button title="Preview saved profile" onPress={()=>router.push("/profile-preview")}/>
 <Button title="Blocked and muted members, invitations and notifications" onPress={()=>router.push("/community-settings")}/>
 <Button title="Member messages" onPress={()=>router.push("/messages")}/><Button title="Professional support" onPress={()=>router.push("/providers")}/>
 <Text style={s.sub}>Account security</Text><Text style={s.body}>This fictional account is saved on this browser. Sign out or switch accounts without losing saved activity. No real password is stored.</Text>
 <Button title="Switch practice account" onPress={()=>{exit();router.replace("/sign-in");}}/><Button title="Create another practice account" onPress={()=>{exit();router.replace("/register");}}/><Button title="Practice password recovery" onPress={()=>router.push("/forgot-password")}/>
 <Text style={s.sub}>Help and support</Text><Text style={s.body}>Report practice content from a conversation. This is not a monitored or emergency support service. No real help requests are sent.</Text>
 <Button title="Demo help and support" onPress={()=>router.push("/demo-help")}/><Button title="Exit demo" onPress={onExit}/>
 </Screen>;
}
export function DemoProfilePreview(){
 const {state}=useDemo();const [member,setMember]=useState(false),d=state.profile;
 const profile:Profile={userId:"fictional-local",identityMode:d.mode,username:d.username||null,displayName:d.displayName||null,bio:d.bio||null,photoUrl:null,interests:d.interests.split(",").map(x=>x.trim()).filter(Boolean),supportTopics:d.topics.split(",").map(x=>x.trim()).filter(Boolean),visibility:d.visibility,createdAt:"",updatedAt:""};
 const projection=toPublicProfile(profile,{isMember:member});
 return <Screen title="Demo public profile preview"><Choice title="Preview as a fictional member" checkbox selected={member} onPress={()=>setMember(v=>!v)}/>{projection?<View style={s.card}><Text style={s.sub}>{projection.identityMode==="anonymous"?"Anonymous":projection.displayName??projection.username??"Demo member"}</Text>{!!projection.bio&&<Text style={s.body}>{projection.bio}</Text>}<Text style={s.body}>{projection.interests.join(", ")}</Text><Text style={s.body}>{projection.supportTopics.join(", ")}</Text></View>:<Text style={s.body}>This profile is hidden by its visibility setting.</Text>}<Text style={s.muted}>Only projected fictional profile fields appear here. No account email or journal content.</Text></Screen>;
}
export function DemoSettings(){
 const {state,dispatch}=useDemo();
 return <Screen title="Demo community settings">
 <Text style={s.sub}>Limited-audience invitations</Text><Text style={s.body}>Accept or decline a fictional incoming invitation. For sample members, simulate the recipient's decision. For a saved practice account, switch to that account to accept. This never changes real access rights.</Text>
 {state.invites.map(i=><View key={i.id} style={s.card}><Text style={s.buttonText}>{i.incoming?"From":"To"} {demoMemberLabel(state,i.member)} · {i.status}</Text><Text style={s.body}>{state.posts.find(p=>p.id===i.postId&&p.status==="published")?.title||"Removed conversation"}</Text>{i.status==="pending"&&(i.incoming||!isAccountMember(i.member))&&<><Button title={i.incoming?"Accept invitation":"Simulate acceptance"} onPress={()=>dispatch({kind:"decide",id:i.id,status:"accepted"})}/><Button title={i.incoming?"Decline invitation":"Simulate decline"} onPress={()=>dispatch({kind:"decide",id:i.id,status:"declined"})}/></>}{!i.incoming&&i.status==="pending"&&isAccountMember(i.member)&&<Text style={s.muted}>Waiting for the other practice account to respond.</Text>}{!i.incoming&&["pending","accepted"].includes(i.status)&&<Button title="Revoke invitation" onPress={()=>dispatch({kind:"decide",id:i.id,status:"revoked"})}/>}</View>)}
 <Text style={s.sub}>Muted members</Text>{state.muted.length===0&&<Text style={s.body}>No muted practice members.</Text>}{state.muted.map(member=><View key={member} style={s.card}><Text style={s.body}>{demoMemberLabel(state,member)}</Text><Button title="Unmute member" onPress={()=>dispatch({kind:"safety",member,mode:"mute"})}/></View>)}
 <Text style={s.sub}>Blocked members</Text>{state.blocked.length===0&&<Text style={s.body}>No blocked practice members.</Text>}{state.blocked.map(member=><View key={member} style={s.card}><Text style={s.body}>{demoMemberLabel(state,member)}</Text><Button title="Unblock member" onPress={()=>dispatch({kind:"safety",member,mode:"block"})}/></View>)}
 <Text style={s.sub}>Practice reports</Text><Text style={s.body}>{state.reports.length} recorded locally. Not submitted to staff.</Text>{state.reports.map(r=><Text key={r.id} style={s.muted}>{r.status} · {r.reason}</Text>)}
 <Button title="Practice moderation review" onPress={()=>router.push("/practice-review")}/>
 <Text style={s.sub}>Response notifications</Text><Text style={s.body}>These choices affect fictional responses only. Journal writing never generates community notifications.</Text>
 {DEMO_TYPES.map(type=><View key={type} style={s.card}><Text style={s.body}>{RESPONSE_LABELS[type]}</Text><Switch accessibilityLabel={"Notify me about "+RESPONSE_LABELS[type]} value={state.prefs[type]} onValueChange={value=>dispatch({kind:"pref",type,value})}/></View>)}
 <Text style={s.sub}>Demo notification inbox</Text>{state.notices.length===0&&<Text style={s.body}>No practice notifications yet. Publish a post and simulate a member response to see one.</Text>}{state.notices.filter(n=>state.posts.some(p=>p.id===n.postId&&p.status==="published")).map(n=><View style={s.card} key={n.id}><Text style={s.body}>{RESPONSE_LABELS[n.type]} response{n.read?" · Read":" · New"}</Text><Button title="Open notification conversation" onPress={()=>{dispatch({kind:"read",id:n.id});router.push({pathname:"/community-post",params:{id:n.postId}} as never);}}/></View>)}
 </Screen>;
}
