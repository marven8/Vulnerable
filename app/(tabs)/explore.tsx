import React,{useCallback,useState} from "react";
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {useAuth} from "../../src/auth-context";
import {EXPLORE_TOPICS} from "../../src/recovered-screen-content";
import {community,communityConfigured} from "../../src/community-service";
import type {CommunityPost} from "../../src/community-domain";
import {colors,spacing,radius} from "../../src/theme";
export default function ExploreScreen(){
 const {user,loading}=useAuth();
 if(loading)return <ActivityIndicator color={colors.purple}/>;
 return <Feed key={user?.id??"guest"} signedIn={!!user}/>;
}
function Feed({signedIn}:{signedIn:boolean}){
 const {demoActive,demoPosts,addDemoResponse}=useAuth();
 const [drafts,setDrafts]=useState<Record<number,string>>({});
 const [topic,setTopic]=useState<string|null>(null),[posts,setPosts]=useState<CommunityPost[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 useFocusEffect(useCallback(()=>{
  let active=true;setPosts([]);setError("");
  if(!communityConfigured)return;
  setLoading(true);
  void community.feed(topic).then(rows=>{if(active)setPosts(rows);}).catch(e=>{if(active)setError(e.message??"Could not load conversations.");}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[topic,refresh]));
 return <ScrollView style={s.screen} contentContainerStyle={s.content}>
  <Text accessibilityRole="header" style={s.heading}>Explore</Text>
  <Text style={s.body}>Find conversations and perspectives from people who understand that life can be complicated.</Text>
  <Pressable accessibilityRole="button" onPress={()=>router.push("/providers" as never)} style={s.card}><Text style={s.label}>Explore professional support</Text></Pressable>
  {signedIn&&<Pressable accessibilityRole="button" onPress={()=>router.push("/community-settings" as never)} style={s.card}><Text style={s.label}>Invitations, safety and notifications</Text></Pressable>}
  <View style={{flexDirection:"row",flexWrap:"wrap",gap:spacing.sm}}>{[null,...EXPLORE_TOPICS].map(t=><Pressable key={t??"all"} accessibilityRole="radio" accessibilityState={{checked:topic===t}} onPress={()=>setTopic(t)} style={[s.card,topic===t&&{backgroundColor:colors.lavender}]}><Text style={s.body}>{t??"All topics"}</Text></Pressable>)}</View>
  {demoActive?<><Text style={s.body}>Fictional demo feed. Nothing is shared or uploaded.</Text>{demoPosts.filter(p=>!topic||p.topic===topic).map(p=><View key={p.id} style={s.card}><Text style={s.label}>{p.label}</Text><Text style={s.small}>{p.topic??"Conversation"} · {p.audience==="limited"?"Limited audience (simulation)":"Community (simulation)"}</Text><Text style={s.body}>{p.body}</Text>{p.responses.map((r,i)=><Text key={i} style={s.small}>{r}</Text>)}{p.allowed.length>0?<><TextInput accessibilityLabel="Fictional response" placeholder="Practice response" value={drafts[p.id]??""} maxLength={500} onChangeText={v=>setDrafts(prev=>({...prev,[p.id]:v}))}/><Pressable accessibilityRole="button" onPress={()=>{addDemoResponse(p.id,drafts[p.id]??"");setDrafts(prev=>({...prev,[p.id]:""}));}}><Text style={s.label}>Add practice response</Text></Pressable></>:<Text style={s.small}>Responses not requested.</Text>}</View>)}</>:!communityConfigured?<Text style={s.body}>Preview: connect the secure community service to see live member posts.</Text>:loading?<ActivityIndicator color={colors.purple}/>:error?<><Text accessibilityRole="alert" style={s.body}>{error}</Text><Pressable onPress={()=>setRefresh(n=>n+1)}><Text style={s.label}>Try again</Text></Pressable></>:posts.length===0?<Text style={s.body}>No visible conversations yet. Share when you're ready.</Text>:posts.map(post=><Pressable key={post.id} accessibilityRole="button" onPress={()=>router.push({pathname:"/community-post",params:{id:post.id}} as never)} style={s.card}><Text style={s.label}>{post.publicLabel}{post.isMine?" · You":""}</Text><Text style={s.small}>{post.topic??"Conversation"} · {post.audience==="limited"?"Limited audience":"Community"}</Text><Text style={s.body} numberOfLines={5}>{post.body}</Text><Text style={s.small}>{post.responseCount} responses</Text></Pressable>)}
  <Pressable accessibilityRole="button" onPress={()=>router.push("/(tabs)/vent")} style={s.card}><Text style={s.label}>Share what's on your mind</Text></Pressable>
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:colors.background},content:{padding:spacing.xl,gap:spacing.md,paddingBottom:spacing.xxl},heading:{color:colors.dark,fontSize:29,fontWeight:"700"},label:{color:colors.dark,fontWeight:"700",fontSize:16},body:{color:colors.dark,fontSize:15,lineHeight:23},small:{color:colors.dark,fontSize:12,lineHeight:18},card:{backgroundColor:colors.white,borderRadius:radius.medium,borderColor:colors.border,borderWidth:1,padding:spacing.md,gap:spacing.sm}});
