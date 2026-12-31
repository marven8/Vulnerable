import React,{useRef,useState} from "react";
import {Pressable,ScrollView,Text,View,Switch} from "react-native";
import {router} from "expo-router";
import {IdentityModePicker} from "../IdentityModePicker";
import {validateProfileInput,toPublicProfile,type Profile} from "../profile-identity";
import {RESPONSE_LABELS} from "../community-domain";
import {useDemo} from "./context";
import {DEMO_TYPES,demoMemberLabel,isAccountMember,type DemoProfile} from "./domain";
import {Screen,Button,Choice,Disclosure,Field,Message,s} from "./ui";
import {PhotoAvatarEditor} from "./PhotoAvatarEditor";
import {AvatarPortrait,AvatarStudio,OwnProfileAvatar} from "./AvatarStudio";
import {hasLocalPhotoAvatar} from "./local-photo-avatar";
import {profilePortrait,portraitLabel} from "./avatar-domain";
function AvatarMark({avatar,size=58}:{avatar:string;size?:number}){
 return <AvatarPortrait value={profilePortrait(avatar)} size={size}/>;
}
export function DemoProfileScreen({onExit}:{onExit:()=>void}){
 const {state,dispatch,workspace,exit}=useDemo();const [draft,setDraft]=useState(state.profile),[notice,setNotice]=useState("");
 const [noticeAt,setNoticeAt]=useState<"details"|"avatar"|"all">("all");
 const [detailsOpen,setDetailsOpen]=useState(false),[avatarOpen,setAvatarOpen]=useState(false);
 const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null),panelY=useRef({details:0,avatar:0});
 const dirty=JSON.stringify({...draft,shareAvatar:draft.shareAvatar===true})!==JSON.stringify({...state.profile,shareAvatar:state.profile.shareAvatar===true});
 function change(v:Partial<DemoProfile>){setDraft(d=>({...d,...v}));setNotice("");}
 function edit(section:"details"|"avatar"){
  if(section==="details")setDetailsOpen(true);else setAvatarOpen(true);
  requestAnimationFrame(()=>scroll.current?.scrollTo({y:Math.max(0,panelY.current[section]-12),animated:false}));
 }
 function save(detailsOnly=false){
  setNoticeAt(detailsOnly?"details":"all");
  try{
   const candidate=detailsOnly?{...state.profile,username:draft.username,displayName:draft.displayName,bio:draft.bio,interests:draft.interests,topics:draft.topics}:draft;
   const value=validateProfileInput({identityMode:candidate.mode,username:candidate.username||null,displayName:candidate.displayName||null,bio:candidate.bio,interests:candidate.interests.split(","),supportTopics:candidate.topics.split(","),visibility:candidate.visibility});
   const fields={username:value.username??"",displayName:value.displayName??"",bio:value.bio??"",interests:(value.interests??[]).join(", "),topics:(value.supportTopics??[]).join(", ")};
   dispatch({kind:"profile",profile:{...candidate,...fields}});
   setDraft(d=>({...d,...fields}));setNotice("Demo profile saved.");
  }catch(e){setNotice(e instanceof Error?e.message:"Profile not saved.");}
 }
 function fresh(){exit();router.replace("/register?fresh=1" as never);}
 return <Screen title="Your profile" tab scrollRef={scroll}>
 <View style={[s.card,{padding:0,overflow:"hidden"}]} testID="own-profile-header">
  <View style={{height:100,backgroundColor:"#EDE1F1",borderBottomWidth:1,borderBottomColor:"#C3ACD9",overflow:"hidden"}}><View style={{position:"absolute",width:200,height:200,borderRadius:100,backgroundColor:"#C7B8DE",right:-30,top:-88}}/><View style={{position:"absolute",width:145,height:145,borderRadius:72,backgroundColor:"#E9DCEB",left:-36,top:-60}}/></View>
  <View style={{paddingHorizontal:18,paddingBottom:18,gap:8,marginTop:-43}}>
   <View style={{flexDirection:"row",alignItems:"flex-end",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
    <Pressable accessibilityRole="button" accessibilityLabel="Change profile picture" onPress={()=>edit("avatar")} style={{alignItems:"center",gap:5}}>
     <View><OwnProfileAvatar avatar={profilePortrait(draft.avatar)} photoAvatar={draft.photoAvatar} size={86}/><View style={{position:"absolute",right:0,bottom:0,width:28,height:28,borderRadius:14,backgroundColor:"#49326C",borderWidth:2,borderColor:"#FFFFFF",alignItems:"center",justifyContent:"center"}}><Text style={{color:"#FFFFFF",fontWeight:"800",fontSize:15}}>✎</Text></View></View>
     <Text style={s.buttonText}>Change picture</Text>
    </Pressable>
    <Button title="Edit name and profile" onPress={()=>edit("details")}/>
   </View>
   <Text accessibilityRole="header" style={{fontSize:28,fontWeight:"800",color:"#302A35"}}>{draft.displayName.trim()||draft.username.trim()||"Practice member"}</Text>
   {!!draft.username.trim()&&<Text style={{fontSize:15,fontWeight:"600",color:"#605B68"}}>@{draft.username.trim()}</Text>}
   {!!draft.bio.trim()&&<Text style={s.body}>{draft.bio.trim()}</Text>}
   <View style={{flexDirection:"row",flexWrap:"wrap",gap:7}}>
    <View style={{backgroundColor:"#E9E2F4",paddingHorizontal:10,paddingVertical:6,borderRadius:12}}><Text style={{color:"#49326C",fontWeight:"700",fontSize:12}}>{draft.mode==="anonymous"?"Anonymous by default":draft.mode==="pseudonymous"?"Username by default":"Personal profile by default"}</Text></View>
    <View style={{backgroundColor:"#DCE8DF",paddingHorizontal:10,paddingVertical:6,borderRadius:12}}><Text style={{color:"#31634C",fontWeight:"700",fontSize:12}}>{draft.visibility==="private"?"Private profile":draft.visibility==="members"?"Members only":"Public profile"}</Text></View>
   </View>
   <Text style={s.muted}>{dirty?"Unsaved changes · save to keep your edits.":"This is your saved profile. Your posting identity and profile visibility are separate choices."}</Text>
   <Button title="Reset demo session" variant="row" onPress={fresh}/>
   <Text style={s.muted}>Start another fictional profile without deleting saved accounts.</Text>
  </View>
 </View>
 <View onLayout={e=>{panelY.current.details=e.nativeEvent.layout.y;}}><Disclosure title="Edit profile" summary="Name, username, bio and interests" open={detailsOpen} onOpenChange={setDetailsOpen}>
 <Field label="Fictional username" value={draft.username} onChange={username=>change({username})} max={24}/><Field label="Fictional display name" value={draft.displayName} onChange={displayName=>change({displayName})} max={50}/>
 <Field label="Fictional bio" value={draft.bio} onChange={bio=>change({bio})} max={240} multiline/><Field label="Interests (comma separated)" value={draft.interests} onChange={interests=>change({interests})} max={240}/><Field label="Support topics (comma separated)" value={draft.topics} onChange={topics=>change({topics})} max={240}/>
 <Button title="Save name and details" primary onPress={()=>save(true)}/>{noticeAt==="details"&&<Message text={notice}/>}
 </Disclosure></View>
 <View onLayout={e=>{panelY.current.avatar=e.nativeEvent.layout.y;}}><Disclosure title="Choose your avatar" summary={hasLocalPhotoAvatar(draft)?"Private photo avatar":portraitLabel(profilePortrait(draft.avatar))??"Illustrated portrait"} open={avatarOpen} onOpenChange={setAvatarOpen}>
 <PhotoAvatarEditor saved={state.profile.photoAvatar} onSave={photoAvatar=>{dispatch({kind:"profile",profile:{...state.profile,photoAvatar}});change({photoAvatar});}} onRemove={()=>{dispatch({kind:"profile",profile:{...state.profile,photoAvatar:undefined}});change({photoAvatar:undefined});}}/>
 {hasLocalPhotoAvatar(state.profile)&&<Text style={s.muted}>Saving an illustrated character below replaces and removes your private photo avatar. Only illustrated characters may appear in public profile views or identified posts.</Text>}
 <AvatarStudio value={profilePortrait(draft.avatar)} onChange={avatar=>change({avatar})} sharing={draft.shareAvatar===true} onSharing={shareAvatar=>change({shareAvatar})} onSave={()=>{dispatch({kind:"profile",profile:{...state.profile,avatar:draft.avatar,shareAvatar:draft.shareAvatar===true,photoAvatar:undefined}});setDraft(d=>({...d,photoAvatar:undefined}));setNoticeAt("avatar");setNotice("Avatar saved.");}}/>{noticeAt==="avatar"&&<Message text={notice}/>}
 </Disclosure></View>
 <Disclosure title="Privacy and identity" summary={(draft.mode==="anonymous"?"Anonymous":draft.mode==="pseudonymous"?"Username":"Personal profile")+" · "+(draft.visibility==="private"?"Private":draft.visibility==="members"?"Members only":"Public")}><IdentityModePicker value={draft.mode} onChange={mode=>change({mode})}/>{(["private","members","public"] as const).map(visibility=><Choice key={visibility} title={visibility==="private"?"Private profile":visibility==="members"?"Members only":"Public profile"} selected={draft.visibility===visibility} onPress={()=>change({visibility})}/>)}</Disclosure>
 <Button title="Save demo profile" primary onPress={()=>save()}/>{noticeAt==="all"&&<Message text={notice}/>}
 <Text style={s.sub}>Your activity and safety</Text><View style={s.card}><Button title="Preview saved profile" variant="row" onPress={()=>router.push("/profile-preview")}/><Button title="Privacy, safety and notifications" variant="row" onPress={()=>router.push("/community-settings")}/><Button title="Member messages" variant="row" onPress={()=>router.push("/messages")}/><Button title="Professional support" variant="row" onPress={()=>router.push("/providers")}/></View>
 <Text style={s.sub}>Account and help</Text><Disclosure title="Account settings" summary={workspace.accounts.find(a=>a.id===workspace.active)?.email}><Text style={s.body}>This fictional account is saved on this browser. Sign out or switch accounts without losing saved activity. No real password is stored.</Text><Button title="Switch practice account" variant="row" onPress={()=>{exit();router.replace("/sign-in");}}/><Button title="Create another practice account" variant="row" onPress={fresh}/><Button title="Practice password recovery" variant="row" onPress={()=>router.push("/forgot-password")}/></Disclosure>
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


