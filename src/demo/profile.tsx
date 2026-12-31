import React,{useState} from "react";
import {Pressable,Text,View,Switch} from "react-native";
import {router} from "expo-router";
import {IdentityModePicker} from "../IdentityModePicker";
import {validateProfileInput,toPublicProfile,type Profile} from "../profile-identity";
import {RESPONSE_LABELS} from "../community-domain";
import {useDemo} from "./context";
import {DEMO_TYPES,demoMemberLabel,isAccountMember,type DemoProfile} from "./domain";
import {Screen,Button,Choice,Disclosure,Field,Message,s} from "./ui";
import {AvatarPortrait,AvatarStudio} from "./AvatarStudio";
import {parsePortrait,portraitLabel} from "./avatar-domain";
// Keep the four original values so existing browser-local profiles remain compatible.
const AVATARS = [
 {avatar:"♡",name:"Warm heart",mood:"Connected",color:"#F4DFE8"},
 {avatar:"☀",name:"Sunshine",mood:"Hopeful",color:"#FAE7B5"},
 {avatar:"✿",name:"Bloom",mood:"Growing",color:"#E5EED8"},
 {avatar:"★",name:"Starlight",mood:"Inspired",color:"#E5DFF5"},
 {avatar:"🐢",name:"Steady turtle",mood:"Taking it slow",color:"#E1ECDD"},
 {avatar:"🦊",name:"Curious fox",mood:"Exploring",color:"#F8DFC9"},
 {avatar:"🐱",name:"Quiet cat",mood:"Reflective",color:"#E3E5F0"},
 {avatar:"🦉",name:"Thoughtful owl",mood:"Observing",color:"#E9E0D3"},
 {avatar:"🐻",name:"Grounded bear",mood:"Seeking comfort",color:"#EADDD4"},
 {avatar:"🦋",name:"Butterfly",mood:"Changing",color:"#E7DEF4"},
 {avatar:"🐼",name:"Gentle panda",mood:"Resting",color:"#E8ECEC"},
 {avatar:"🐬",name:"Playful dolphin",mood:"Lighthearted",color:"#D9EAF4"},
 {avatar:"🐰",name:"Tender rabbit",mood:"Feeling soft",color:"#F5E1E6"},
 {avatar:"🐶",name:"Faithful dog",mood:"Companionable",color:"#F0E3D1"},
 {avatar:"🦁",name:"Brave lion",mood:"Finding courage",color:"#F8E6BD"}
] as const;
function AvatarMark({avatar,size=58}:{avatar:string;size?:number}){
 if(parsePortrait(avatar))return <AvatarPortrait value={avatar} size={size}/>;
 const option=AVATARS.find(a=>a.avatar===avatar)??AVATARS[0];
 return <View accessibilityLabel={option.name+" avatar"} style={{width:size,height:size,borderRadius:size/2,backgroundColor:option.color,alignItems:"center",justifyContent:"center",borderWidth:2,borderColor:"#FFFFFF"}}><Text style={{fontSize:size*.52,color:"#302A35"}}>{option.avatar}</Text></View>;
}
export function DemoProfileScreen({onExit}:{onExit:()=>void}){
 const {state,dispatch,workspace,exit}=useDemo();const [draft,setDraft]=useState(state.profile),[notice,setNotice]=useState("");
 function change(v:Partial<DemoProfile>){setDraft(d=>({...d,...v}));setNotice("");}
 function save(){try{const value=validateProfileInput({identityMode:draft.mode,username:draft.username||null,displayName:draft.displayName||null,bio:draft.bio,interests:draft.interests.split(","),supportTopics:draft.topics.split(","),visibility:draft.visibility});dispatch({kind:"profile",profile:{...draft,username:value.username??"",displayName:value.displayName??"",bio:value.bio??"",interests:(value.interests??[]).join(", "),topics:(value.supportTopics??[]).join(", ")}});setNotice("Demo profile saved.");}catch(e){setNotice(e instanceof Error?e.message:"Profile not saved.");}}
 return <Screen title="Your profile" tab>
 <View style={[s.card,{padding:0,overflow:"hidden"}]} testID="own-profile-header">
  <View style={{height:100,backgroundColor:"#EDE1F1",borderBottomWidth:1,borderBottomColor:"#C3ACD9",overflow:"hidden"}}><View style={{position:"absolute",width:200,height:200,borderRadius:100,backgroundColor:"#C7B8DE",right:-30,top:-88}}/><View style={{position:"absolute",width:145,height:145,borderRadius:72,backgroundColor:"#E9DCEB",left:-36,top:-60}}/></View>
  <View style={{paddingHorizontal:18,paddingBottom:18,gap:8,marginTop:-43}}>
   <AvatarMark avatar={draft.avatar} size={86}/>
   <Text accessibilityRole="header" style={{fontSize:28,fontWeight:"800",color:"#302A35"}}>{draft.displayName.trim()||draft.username.trim()||"Practice member"}</Text>
   {!!draft.username.trim()&&<Text style={{fontSize:15,fontWeight:"600",color:"#605B68"}}>@{draft.username.trim()}</Text>}
   {!!draft.bio.trim()&&<Text style={s.body}>{draft.bio.trim()}</Text>}
   <View style={{flexDirection:"row",flexWrap:"wrap",gap:7}}>
    <View style={{backgroundColor:"#E9E2F4",paddingHorizontal:10,paddingVertical:6,borderRadius:12}}><Text style={{color:"#49326C",fontWeight:"700",fontSize:12}}>{draft.mode==="anonymous"?"Anonymous by default":draft.mode==="pseudonymous"?"Username by default":"Personal profile by default"}</Text></View>
    <View style={{backgroundColor:"#DCE8DF",paddingHorizontal:10,paddingVertical:6,borderRadius:12}}><Text style={{color:"#31634C",fontWeight:"700",fontSize:12}}>{draft.visibility==="private"?"Private profile":draft.visibility==="members"?"Members only":"Public profile"}</Text></View>
   </View>
   <Text style={s.muted}>This is how you see your profile. Your posting identity and profile visibility are separate choices.</Text>
  </View>
 </View>
 <Disclosure title="Edit profile" summary="Name, username, bio and interests">
 <Field label="Fictional username" value={draft.username} onChange={username=>change({username})} max={24}/><Field label="Fictional display name" value={draft.displayName} onChange={displayName=>change({displayName})} max={50}/>
 <Field label="Fictional bio" value={draft.bio} onChange={bio=>change({bio})} max={240} multiline/><Field label="Interests (comma separated)" value={draft.interests} onChange={interests=>change({interests})} max={240}/><Field label="Support topics (comma separated)" value={draft.topics} onChange={topics=>change({topics})} max={240}/>
 </Disclosure>
 <Disclosure title="Choose your avatar" summary={portraitLabel(draft.avatar)??AVATARS.find(a=>a.avatar===draft.avatar)?.name??"Warm heart"}>
 <AvatarStudio value={draft.avatar} onChange={avatar=>change({avatar})} sharing={draft.shareAvatar===true} onSharing={shareAvatar=>change({shareAvatar})} onSave={()=>{dispatch({kind:"profile",profile:{...state.profile,avatar:draft.avatar,shareAvatar:draft.shareAvatar===true}});setNotice("Avatar saved.");}}/>
 <Text style={s.sub}>Symbols and creatures</Text>
 <Text style={s.body}>Prefer a simple symbol or creature? Your previous avatar choices are still available.</Text>
 <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{AVATARS.map(option=>{
  const selected=draft.avatar===option.avatar;
  return <Pressable key={option.avatar} accessibilityRole="radio" accessibilityLabel={option.name} accessibilityState={{checked:selected}} aria-checked={selected} onPress={()=>change({avatar:option.avatar})} style={{flexBasis:"30%",flexGrow:1,minWidth:82,minHeight:112,paddingVertical:9,paddingHorizontal:4,borderRadius:14,borderWidth:selected?2:1,borderColor:selected?"#8064A8":"#E8E0E9",backgroundColor:option.color,alignItems:"center",justifyContent:"center",gap:4}}>
   <Text style={{fontSize:32,color:"#302A35"}}>{option.avatar}</Text><Text style={[s.buttonText,{textAlign:"center",fontSize:13}]}>{option.name}</Text><Text style={[s.body,{textAlign:"center",fontSize:12,lineHeight:15}]}>{option.mood}</Text>{selected&&<Text style={{fontSize:12,fontWeight:"700",color:"#302A35"}}>✓ Selected</Text>}
  </Pressable>
 })}</View></Disclosure>
 <Disclosure title="Privacy and identity" summary={(draft.mode==="anonymous"?"Anonymous":draft.mode==="pseudonymous"?"Username":"Personal profile")+" · "+(draft.visibility==="private"?"Private":draft.visibility==="members"?"Members only":"Public")}><IdentityModePicker value={draft.mode} onChange={mode=>change({mode})}/>{(["private","members","public"] as const).map(visibility=><Choice key={visibility} title={visibility==="private"?"Private profile":visibility==="members"?"Members only":"Public profile"} selected={draft.visibility===visibility} onPress={()=>change({visibility})}/>)}</Disclosure>
 <Button title="Save demo profile" primary onPress={save}/><Message text={notice}/>
 <Text style={s.sub}>Your activity and safety</Text><View style={s.card}><Button title="Preview saved profile" variant="row" onPress={()=>router.push("/profile-preview")}/><Button title="Privacy, safety and notifications" variant="row" onPress={()=>router.push("/community-settings")}/><Button title="Member messages" variant="row" onPress={()=>router.push("/messages")}/><Button title="Professional support" variant="row" onPress={()=>router.push("/providers")}/></View>
 <Text style={s.sub}>Account and help</Text><Disclosure title="Account settings" summary={workspace.accounts.find(a=>a.id===workspace.active)?.email}><Text style={s.body}>This fictional account is saved on this browser. Sign out or switch accounts without losing saved activity. No real password is stored.</Text><Button title="Switch practice account" variant="row" onPress={()=>{exit();router.replace("/sign-in");}}/><Button title="Create another practice account" variant="row" onPress={()=>{exit();router.replace("/register");}}/><Button title="Practice password recovery" variant="row" onPress={()=>router.push("/forgot-password")}/></Disclosure>
 <Disclosure title="Help and support"><Text style={s.body}>Report practice content from a conversation. This is not a monitored or emergency support service. No real help requests are sent.</Text><Button title="Demo help and support" variant="row" onPress={()=>router.push("/demo-help")}/></Disclosure><Button title="Exit demo" variant="quiet" onPress={onExit}/>
 </Screen>;
}
export function DemoProfilePreview(){
 const {state}=useDemo();const [member,setMember]=useState(false),d=state.profile;
 const profile:Profile={userId:"fictional-local",identityMode:d.mode,username:d.username||null,displayName:d.displayName||null,bio:d.bio||null,photoUrl:null,interests:d.interests.split(",").map(x=>x.trim()).filter(Boolean),supportTopics:d.topics.split(",").map(x=>x.trim()).filter(Boolean),visibility:d.visibility,createdAt:"",updatedAt:""};
 const projection=toPublicProfile(profile,{isMember:member});
 return <Screen title="Demo public profile preview"><Choice title="Preview as a fictional member" checkbox selected={member} onPress={()=>setMember(v=>!v)}/>{projection?<View style={s.card}>{projection.identityMode!=="anonymous"&&<AvatarMark avatar={d.avatar}/>}<Text style={s.sub}>{projection.identityMode==="anonymous"?"Anonymous":projection.displayName??projection.username??"Demo member"}</Text>{!!projection.bio&&<Text style={s.body}>{projection.bio}</Text>}<Text style={s.body}>{projection.interests.join(", ")}</Text><Text style={s.body}>{projection.supportTopics.join(", ")}</Text></View>:<Text style={s.body}>This profile is hidden by its visibility setting.</Text>}<Text style={s.muted}>Only projected fictional profile fields appear here. No account email or journal content.</Text></Screen>;
}
export function DemoSettings(){
 const {state,dispatch}=useDemo();
 return <Screen title="Demo community settings">
 <Disclosure title="Limited-audience invitations" summary={state.invites.filter(i=>i.status==="pending").length+" pending"}><Text style={s.body}>Accept or decline a fictional incoming invitation. For sample members, simulate the recipient's decision. For a saved practice account, switch to that account to accept. This never changes real access rights.</Text>
 {state.invites.map(i=><View key={i.id} style={s.card}><Text style={s.buttonText}>{i.incoming?"From":"To"} {demoMemberLabel(state,i.member)} · {i.status}</Text><Text style={s.body}>{state.posts.find(p=>p.id===i.postId&&p.status==="published")?.title||"Removed conversation"}</Text>{i.status==="pending"&&(i.incoming||!isAccountMember(i.member))&&<><Button title={i.incoming?"Accept invitation":"Simulate acceptance"} onPress={()=>dispatch({kind:"decide",id:i.id,status:"accepted"})}/><Button title={i.incoming?"Decline invitation":"Simulate decline"} onPress={()=>dispatch({kind:"decide",id:i.id,status:"declined"})}/></>}{!i.incoming&&i.status==="pending"&&isAccountMember(i.member)&&<Text style={s.muted}>Waiting for the other practice account to respond.</Text>}{!i.incoming&&["pending","accepted"].includes(i.status)&&<Button title="Revoke invitation" onPress={()=>dispatch({kind:"decide",id:i.id,status:"revoked"})}/>}</View>)}
 </Disclosure><Disclosure title="Muted members" summary={state.muted.length+" muted"}>{state.muted.length===0&&<Text style={s.body}>No muted practice members.</Text>}{state.muted.map(member=><View key={member} style={s.card}><Text style={s.body}>{demoMemberLabel(state,member)}</Text><Button title="Unmute member" onPress={()=>dispatch({kind:"safety",member,mode:"mute"})}/></View>)}
 </Disclosure><Disclosure title="Blocked members" summary={state.blocked.length+" blocked"}>{state.blocked.length===0&&<Text style={s.body}>No blocked practice members.</Text>}{state.blocked.map(member=><View key={member} style={s.card}><Text style={s.body}>{demoMemberLabel(state,member)}</Text><Button title="Unblock member" onPress={()=>dispatch({kind:"safety",member,mode:"block"})}/></View>)}
 </Disclosure><Disclosure title="Practice reports" summary={state.reports.length+" recorded locally"}><Text style={s.body}>{state.reports.length} recorded locally. Not submitted to staff.</Text>{state.reports.map(r=><Text key={r.id} style={s.muted}>{r.status} · {r.reason}</Text>)}
 <Button title="Practice moderation review" onPress={()=>router.push("/practice-review")}/>
 </Disclosure><Disclosure title="Response notifications" summary="Choose what you hear about"><Text style={s.body}>These choices affect fictional responses only. Journal writing never generates community notifications.</Text>
 {DEMO_TYPES.map(type=><View key={type} style={s.card}><Text style={s.body}>{RESPONSE_LABELS[type]}</Text><Switch accessibilityLabel={"Notify me about "+RESPONSE_LABELS[type]} value={state.prefs[type]} onValueChange={value=>dispatch({kind:"pref",type,value})}/></View>)}
 </Disclosure><Text style={s.sub}>Demo notification inbox</Text>{state.notices.length===0&&<Text style={s.body}>No practice notifications yet. Publish a post and simulate a member response to see one.</Text>}{state.notices.filter(n=>state.posts.some(p=>p.id===n.postId&&p.status==="published")).map(n=><View style={s.card} key={n.id}><Text style={s.body}>{RESPONSE_LABELS[n.type]} response{n.read?" · Read":" · New"}</Text><Button title="Open notification conversation" onPress={()=>{dispatch({kind:"read",id:n.id});router.push({pathname:"/community-post",params:{id:n.postId}} as never);}}/></View>)}
 </Screen>;
}
