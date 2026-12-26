import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Switch,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {DemoSettings} from "../src/demo/profile";
import {useAuth} from "../src/auth-context";
import {usePagedCollection} from "../src/use-paged-collection";
import {CollectionControls} from "../src/CollectionControls";
import type {CollectionCursor} from "../src/collection-pages";
import {community,requireCommunityActor} from "../src/community-service";
import {RESPONSE_TYPES,RESPONSE_LABELS,type Invitation,type CommunityBlock,type Preferences} from "../src/community-domain";
import {colors,spacing,radius} from "../src/theme";

export default function CommunitySettings(){
 const {user,loading,demoActive,demoAccountId}=useAuth();
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(demoActive)return <DemoSettings key={demoAccountId??"practice"}/>;
 if(!user)return <View style={s.content}><Text style={s.label}>Sign in to manage community access and notifications.</Text><Pressable onPress={()=>router.push("/sign-in")}><Text style={s.label}>Sign in</Text></Pressable></View>;
 return <Settings key={user.id} actor={user.id}/>;
}
function Settings({actor}:{actor:string}){
 const [invitations,setInvitations]=useState<Invitation[]>([]),[blocks,setBlocks]=useState<CommunityBlock[]>([]),[mutes,setMutes]=useState<CommunityBlock[]>([]),[notice,setNotice]=useState(""),[unblock,setUnblock]=useState<string|null>(null),[pref,setPref]=useState<Preferences>({support:false,perspective:false,advice:false}),[loading,setLoading]=useState(true),[failure,setFailure]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0);
 const inFlight=useRef(false),mounted=useRef(false);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const fetchNotices=useCallback((cursor:CollectionCursor|null)=>community.notifications(actor,cursor),[actor,refresh]);
 const noticePage=usePagedCollection(fetchNotices),notices=noticePage.items;
 useFocusEffect(useCallback(()=>{let active=true;setLoading(true);setFailure("");void Promise.all([community.invitations(),community.blocks(),community.preferences(),community.mutes(actor)]).then(([i,b,p,m])=>{if(active){setInvitations(i);setBlocks(b);setPref(p);setMutes(m);}}).catch(e=>{if(active)setFailure(e instanceof Error?e.message:"Could not load settings.");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[refresh,actor]));
 const act=async(fn:()=>Promise<unknown>)=>{if(inFlight.current)return;inFlight.current=true;setBusy(true);try{await requireCommunityActor(actor);if(!mounted.current)return;await fn();if(mounted.current)setRefresh(n=>n+1);}catch(e){if(mounted.current)setNotice("Request not completed. "+(e instanceof Error?e.message:"Try again."));}finally{inFlight.current=false;if(mounted.current)setBusy(false);}};
 const button=(name:string,action:()=>void)=><Pressable accessibilityRole="button" disabled={busy} onPress={action} style={s.button}><Text style={s.label}>{name}</Text></Pressable>;
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 if(failure)return <View style={s.content}><Text style={s.body}>{failure}</Text>{button("Try again",()=>setRefresh(n=>n+1))}</View>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content}>
 <Text accessibilityRole="header" style={s.heading}>Limited-audience invitations</Text>
 {invitations.length?invitations.map(i=><View key={i.id} style={s.card}><Text style={s.label}>{i.incoming?"From":"To"}: {i.label}</Text><Text style={s.body}>{i.status}</Text>{i.incoming&&i.status==="pending"&&<>{button("Accept",()=>void act(()=>community.decide(i.id,"accepted")))}{button("Decline",()=>void act(()=>community.decide(i.id,"declined")))}</>}{!i.incoming&&["pending","accepted"].includes(i.status)&&button("Revoke",()=>void act(()=>community.decide(i.id,"revoked")))}{(i.status==="accepted"||!i.incoming)&&button("Open post",()=>router.push({pathname:"/community-post",params:{id:i.postId}} as never))}</View>):<Text style={s.body}>No invitations.</Text>}
 <Text accessibilityRole="header" style={s.heading}>Muted members</Text>
 {mutes.length?mutes.map(m=><View key={m.id} style={s.card}><Text style={s.label}>{m.label}</Text>{button("Unmute",()=>void act(()=>community.unmute(actor,m.id)))}</View>):<Text style={s.body}>No muted members.</Text>}
 <Text accessibilityRole="header" style={s.heading}>Blocked members</Text>
 {blocks.length?blocks.map(b=><View key={b.id} style={s.card}><Text style={s.label}>{b.label}</Text>{button("Unblock",()=>setUnblock(b.id))}{unblock===b.id&&<><Text style={s.body}>Previous limited-audience invitations will not be restored.</Text>{button("Confirm unblock",()=>{setUnblock(null);void act(()=>community.unblock(b.id));})}{button("Cancel",()=>setUnblock(null))}</>}</View>):<Text style={s.body}>No blocked members.</Text>}
 <Text accessibilityRole="header" style={s.heading}>Response notifications</Text>
 <Text style={s.body}>Choose in-app notifications for responses to your posts. Push notifications are not connected. Journal activity never appears here.</Text>
 {RESPONSE_TYPES.map(t=><View key={t} style={s.row}><Text style={s.label}>{RESPONSE_LABELS[t]}</Text><Switch accessibilityLabel={RESPONSE_LABELS[t]} value={pref[t]} onValueChange={v=>setPref(prev=>({...prev,[t]:v}))} disabled={busy}/></View>)}
 {button("Save preferences",()=>void act(()=>community.savePreferences(pref)))}
 {!!notice&&<Text accessibilityRole="alert" style={s.body}>{notice}</Text>}
 <Text accessibilityRole="header" style={s.heading}>Inbox</Text>
 {notices.length?notices.map(n=><View key={n.id} style={s.card}><Text style={s.label}>{RESPONSE_LABELS[n.responseType]} response{n.readAt?"":" · New"}</Text>{button("Open conversation",()=>{void act(()=>community.markRead(n.id));router.push({pathname:"/community-post",params:{id:n.postId}} as never);})}</View>) :!noticePage.loading&&!noticePage.error?<Text style={s.body}>No notifications.</Text>:null}
 <CollectionControls loading={noticePage.loading} error={noticePage.error} pageError={noticePage.pageError} hasMore={!!noticePage.next} loadingMore={noticePage.loadingMore} disabled={busy} retry={noticePage.refresh} more={()=>void noticePage.more()} label="Load older notifications"/>
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,paddingBottom:spacing.xxl,gap:spacing.md},heading:{fontSize:22,fontWeight:"700",color:colors.dark},label:{fontSize:16,fontWeight:"700",color:colors.dark},body:{fontSize:15,lineHeight:23,color:colors.dark},card:{backgroundColor:colors.white,borderColor:colors.border,borderWidth:1,borderRadius:radius.large,padding:spacing.lg,gap:spacing.sm},button:{padding:spacing.md,minHeight:44,backgroundColor:colors.lavender,borderRadius:radius.medium},row:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",backgroundColor:colors.white,padding:spacing.md,borderRadius:radius.medium}});
