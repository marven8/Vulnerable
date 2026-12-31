import React,{useCallback,useEffect,useRef,useState} from "react";
import {ActivityIndicator,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useAuth} from "../src/auth-context";
import {useDemo} from "../src/demo/context";
import {demoFollowedDiscussions} from "../src/demo/domain";
import {Button,Screen,Message,s} from "../src/demo/ui";
import {followedDiscussions,type FollowedDiscussion} from "../src/followed-discussions";
function open(id:string){router.navigate({pathname:"/community-post",params:{id}});}
export default function Followed(){const {user,demoActive,loading,demoAccountId}=useAuth();if(loading)return <ActivityIndicator/>;if(demoActive)return <Demo key={demoAccountId??"practice"}/>;if(!user)return <Screen title="Followed discussions" warning="Sign in to see your own followed discussions."><Button title="Sign in" onPress={()=>router.push("/sign-in")}/></Screen>;return <Connected key={user.id} actor={user.id}/>;}
function Connected({actor}:{actor:string}){
 const [rows,setRows]=useState<FollowedDiscussion[]>([]),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0);
 const lock=useRef(false),mounted=useRef(false);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 useFocusEffect(useCallback(()=>{let active=true;setLoading(true);setRows([]);setNotice("");setLoadError("");void followedDiscussions.list(actor).then(r=>{if(active)setRows(r);}).catch(()=>{if(active)setLoadError("Could not load followed discussions. Check your connection and try again.");}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[actor,refresh]));
 async function act(work:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);try{await work();if(mounted.current)setRefresh(n=>n+1);}catch(e){if(mounted.current)setNotice(e instanceof Error?e.message:"Try again.");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 return <Screen title="Followed discussions" warning="Private, opt-in in-app updates from conversations you follow. No email or push alerts are sent. Muted, blocked or inaccessible content is excluded.">
 <Button title="Explore conversations" onPress={()=>router.push("/(tabs)/explore")}/><Button title="Refresh discussions" disabled={loading||busy} onPress={()=>setRefresh(n=>n+1)}/>
 {loading?<ActivityIndicator/>:loadError?<Message text={loadError}/>:!rows.length?<Text style={s.body}>No visible followed discussions.</Text>:rows.map(r=><View style={s.card} key={r.postId}><Text style={s.sub}>{r.title||r.topic||"Conversation"}</Text><Text style={s.body}>{r.unread} new visible responses</Text><Button title="Open discussion" onPress={()=>open(r.postId)}/>{r.through&&<Button title="Mark updates read" disabled={busy} onPress={()=>void act(()=>followedDiscussions.read(actor,r.postId,r.through!))}/>}<Button title="Unfollow discussion" disabled={busy} onPress={()=>void act(()=>followedDiscussions.set(actor,r.postId,false))}/></View>)}<Message text={notice}/>
 </Screen>;
}
function Demo(){const {state,dispatch}=useDemo();const rows=demoFollowedDiscussions(state);return <Screen title="Practice followed discussions" warning="Fictional in-session discussion updates only; no real members are notified."><Button title="Explore conversations" onPress={()=>router.push("/(tabs)/explore")}/>{!rows.length?<Text style={s.body}>No visible followed discussions.</Text>:rows.map(({post,unread})=><View style={s.card} key={post.id}><Text style={s.sub}>{post.title||post.topic||"Conversation"}</Text><Text style={s.body}>{unread} new fictional responses</Text><Button title="Open discussion" onPress={()=>open(post.id)}/>{unread>0&&<Button title="Mark updates read" onPress={()=>dispatch({kind:"readDiscussion",id:post.id})}/>}<Button title="Unfollow discussion" onPress={()=>dispatch({kind:"followDiscussion",id:post.id,follow:false})}/></View>)}</Screen>;}
