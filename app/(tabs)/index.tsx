import {useDemo} from "../../src/demo/context";
import {DemoFeedCard} from "../../src/demo/community";
import {visiblePosts} from "../../src/demo/domain";
import {Button,Disclosure,ink,s as demoStyles} from "../../src/demo/ui";
import {SafeAreaView} from "react-native-safe-area-context";
import { withFocusedWebTab } from "../../src/focused-web-tab";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { HomeShortcuts } from "../../src/HomeShortcuts";
import { GentleCheckIn } from "../../src/GentleCheckIn";
import { HOME_COPY } from "../../src/recovered-screen-content";
import { colors, spacing, radius } from "../../src/theme";
import {supabase} from "../../src/supabase";
import { useAuth } from "../../src/auth-context";

// These decorative marks use React Native primitives rather than an uninstalled
// icon/font package, so the same controls work on native and browser builds.
function HomeIcon({name, size, color}: {name: "notifications" | "person" | "chatbubble" | "book"; size: number; color: string}) {
  const line = {position: "absolute" as const, borderWidth: 1.8, borderColor: color};
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{width:size,height:size,alignItems:"center",justifyContent:"center"}}>
    <View style={{width:24,height:24,transform:[{scale:size/24}]}}>
      {name==="person" && <>
        <View style={[line,{top:2,left:8,width:8,height:8,borderRadius:4}]}/>
        <View style={[line,{top:12,left:4,width:16,height:10,borderTopLeftRadius:8,borderTopRightRadius:8,borderBottomLeftRadius:2,borderBottomRightRadius:2}]}/>
      </>}
      {name==="notifications" && <>
        <View style={[line,{top:3,left:5,width:14,height:15,borderTopLeftRadius:7,borderTopRightRadius:7,borderBottomLeftRadius:2,borderBottomRightRadius:2}]}/>
        <View style={{position:"absolute",top:17,left:3,width:18,height:2,borderRadius:1,backgroundColor:color}}/>
        <View style={{position:"absolute",top:21,left:10,width:4,height:2,borderRadius:1,backgroundColor:color}}/>
      </>}
      {name==="chatbubble" && <>
        <View style={[line,{top:3,left:2,width:20,height:16,borderRadius:7}]}/>
        <View style={{position:"absolute",top:17,left:6,width:6,height:5,borderLeftWidth:1.8,borderBottomWidth:1.8,borderColor:color,transform:[{skewY:"-35deg"}]}}/>
      </>}
      {name==="book" && <>
        <View style={[line,{top:3,left:2,width:10,height:17,borderTopLeftRadius:3,borderBottomLeftRadius:2}]}/>
        <View style={[line,{top:3,left:12,width:10,height:17,borderTopRightRadius:3,borderBottomRightRadius:2}]}/>
      </>}
    </View>
  </View>;
}

function HomeScreen() {
  const { user, loading, demoActive, demoAccountId, exitDemo, enterDemo } = useAuth();
  const {workspace,storageNotice}=useDemo();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  if(demoActive)return <DemoHome greeting={greeting} key={demoAccountId??"practice"} exitDemo={exitDemo}/>;
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <View style={styles.brandRow}><Text style={styles.wordmark}>vulnerable.</Text><View style={styles.brandActions}>{(demoActive||user)&&<Pressable accessibilityRole="button" accessibilityLabel="Open activity" onPress={()=>router.push("/activity")} style={styles.iconButton}><HomeIcon name="notifications" size={23} color={colors.dark}/></Pressable>}<Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={()=>router.push("/(tabs)/profile")} style={styles.avatar}><HomeIcon name="person" size={22} color={colors.dark}/></Pressable></View></View>
    <View style={styles.hero}><Text style={styles.eyebrow}>{greeting}.</Text><Text accessibilityRole="header" style={styles.heading}>Come as you are.</Text><Text style={styles.description}>Whatever today brings, there’s room for you here.</Text></View>
    <View style={[styles.card, {backgroundColor: colors.lavender}]}>
      <Text style={styles.cardTitle}>How’s your heart today?</Text>
      <Text style={styles.description}>A little moment just for you. Private, always optional.</Text>
      {!loading&&(demoActive||user)&&<GentleCheckIn key={demoActive?demoAccountId??"practice":user?.id} demo={demoActive}/>}
    </View>
    <View style={styles.tiles}><Pressable accessibilityRole="button" accessibilityLabel="Let it out" onPress={()=>router.push("/(tabs)/vent")} style={[styles.tile,{backgroundColor:colors.purple}]}><HomeIcon name="chatbubble" size={26} color={colors.white}/><Text style={[styles.cardTitle,{color:colors.white}]}>Let it out</Text><Text style={{color:colors.white,lineHeight:20}}>Your voice matters.</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="My journal" onPress={()=>router.push("/(tabs)/journal")} style={[styles.tile,{backgroundColor:colors.sage}]}><HomeIcon name="book" size={26} color={colors.dark}/><Text style={styles.cardTitle}>My journal</Text><Text style={{color:colors.dark,lineHeight:20}}>Your private space.</Text></Pressable></View>
    <View style={[styles.card, {backgroundColor: colors.white}]}>
      <Text style={styles.cardTitle}>You are not alone</Text>
      <Text style={styles.description}>{demoActive?"Try fictional community conversations and professional support discovery.":user?"Explore conversations and professional support categories when you are ready. You choose how you appear.":HOME_COPY.support}</Text>
      <Text style={styles.description}>You can participate anonymously or using a chosen identity.</Text>
    </View>
    {demoActive && <View style={styles.card}><Text style={styles.cardTitle}>Demo mode</Text><Text style={styles.description}>Use fictional information only. Your saved practice account and activity stay in this browser.</Text><Text style={styles.description}>{workspace.accounts.find(a=>a.id===workspace.active)?.email}</Text>{!!storageNotice&&<Text accessibilityRole="alert" style={styles.description}>{storageNotice}</Text>}<Pressable accessibilityRole="button" onPress={()=>{exitDemo();router.push("/sign-in");}}><Text style={styles.linkText}>Switch practice account</Text></Pressable><Pressable accessibilityRole="button" onPress={()=>{exitDemo();router.push("/register");}}><Text style={styles.linkText}>Create another practice account</Text></Pressable><Pressable accessibilityRole="button" onPress={exitDemo}><Text style={styles.linkText}>Exit demo</Text></Pressable></View>}
    {!loading && !user && !demoActive && <>
    {!supabase&&<Pressable accessibilityRole="button" onPress={enterDemo} style={styles.button}><Text style={styles.buttonText}>Try interactive demo</Text></Pressable>}
    <Pressable accessibilityRole="button" onPress={() => router.push("/register")} style={styles.button}><Text style={styles.buttonText}>Create your account</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push("/sign-in")} style={styles.link}><Text style={styles.linkText}>Already have an account? Sign in</Text></Pressable></>}
    {(demoActive||user)&&<Pressable accessibilityRole="button" onPress={()=>router.push("/messages")} style={styles.button}><Text style={styles.buttonText}>Member messages</Text></Pressable>}
    {(demoActive||user)&&<Pressable accessibilityRole="button" onPress={()=>router.push("/activity")} style={styles.button}><Text style={styles.buttonText}>Activity and notifications</Text></Pressable>}
    <Text accessibilityRole="header" style={styles.sectionTitle}>Your space</Text>
    <HomeShortcuts />
    <View style={styles.reminder}><Text accessibilityRole="header" style={styles.cardTitle}>A reminder</Text><Text style={styles.description}>{HOME_COPY.reminder}</Text></View>
  </ScrollView>;
}
/** A feed-first home for practice accounts. No additional services, analytics or
 * public identity projection: the feed uses the same authorized demo selector. */
function DemoHome({greeting,exitDemo}:{greeting:string;exitDemo:()=>void}){
 const {state,workspace,storageNotice}=useDemo();
 const posts=visiblePosts(state,"self",null,"").slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,2);
 return <SafeAreaView style={demoStyles.screen} edges={["top"]}>
 <ScrollView style={demoStyles.screen} contentContainerStyle={[demoStyles.content,{gap:16}]} keyboardShouldPersistTaps="handled">
  <View style={[styles.brandRow,{flexWrap:"wrap",rowGap:8}]}><Text style={[styles.wordmark,{color:ink,fontSize:28}]}>vulnerable.</Text><View style={styles.brandActions}>
   <Pressable accessibilityRole="button" accessibilityLabel="Activity and notifications" onPress={()=>router.push("/activity")} style={styles.iconButton}><HomeIcon name="notifications" size={23} color={ink}/></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Member messages" onPress={()=>router.push("/messages")} style={styles.iconButton}><HomeIcon name="chatbubble" size={23} color={ink}/></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Manage your profile" onPress={()=>router.push("/(tabs)/profile")} style={styles.avatar}><Text style={{fontSize:23}}>{state.profile.avatar||"♡"}</Text></Pressable>
  </View></View>
  <View style={demoStyles.banner}><Text style={demoStyles.muted}>Demo mode · Use fictional information only. Your activity stays in this browser.</Text>{!!storageNotice&&<Text accessibilityRole="alert" style={demoStyles.error}>{storageNotice}</Text>}</View>
  <View style={{gap:4}}><Text style={[demoStyles.muted,{fontWeight:"600",color:ink}]}>{greeting}{state.profile.displayName.trim()?", "+state.profile.displayName.trim():""}.</Text><Text accessibilityRole="header" style={[demoStyles.heading,{fontSize:34,lineHeight:39}]}>Come as you are.</Text><Text style={demoStyles.body}>Whatever today brings, there’s room for you here.</Text></View>
  <View style={[demoStyles.card,{backgroundColor:"#EEE6F3",borderColor:"#DCCFE8"}]}><Text style={demoStyles.sub}>How’s your heart today?</Text><Text style={demoStyles.muted}>A little moment just for you. Private, always optional.</Text><GentleCheckIn demo/></View>
  <Pressable accessibilityRole="button" accessibilityLabel="Share what is on your mind" onPress={()=>router.push("/(tabs)/vent")} style={({pressed})=>[demoStyles.card,{borderColor:"#C5B2D6",backgroundColor:"#FFFDFB",flexDirection:"row",alignItems:"center",opacity:pressed ? .75 : 1}]}>
   <View style={demoStyles.avatar}><Text style={{color:ink,fontSize:22}}>✎</Text></View><Text style={[demoStyles.body,{flex:1,color:ink,fontWeight:"700"}]}>What's on your mind?</Text><Text style={{color:ink,fontSize:23}}>›</Text>
  </Pressable>
  <View style={demoStyles.titleRow}><Text style={[demoStyles.sub,{flex:1}]}>Your community</Text><Button title="Explore conversations" variant="quiet" onPress={()=>router.push("/(tabs)/explore")}/></View>
  {posts.map(post=><DemoFeedCard key={post.id} post={post}/>)}
  {!posts.length&&<Text style={demoStyles.muted}>There are no visible conversations yet.</Text>}
  <View style={demoStyles.card}><View style={{flexDirection:"row",alignItems:"center",gap:10}}><View style={[demoStyles.avatar,{backgroundColor:"#DCE8DF"}]}><HomeIcon name="book" size={21} color="#31634C"/></View><View style={{flex:1}}><Text style={demoStyles.sub}>Your private space</Text><Text style={demoStyles.muted}>Reflect at your own pace.</Text></View></View><Button title="Open your journal" variant="row" onPress={()=>router.push("/(tabs)/journal")}/><Button title="Explore professional support" variant="row" onPress={()=>router.push("/providers")}/></View>
  
  <Disclosure title="Practice account" summary={workspace.accounts.find(a=>a.id===workspace.active)?.email}><Button title="Switch practice account" variant="row" onPress={()=>{exitDemo();router.push("/sign-in");}}/><Button title="Create another practice account" variant="row" onPress={()=>{exitDemo();router.push("/register");}}/></Disclosure>
  <Button title="Exit demo" variant="quiet" onPress={exitDemo}/>
 </ScrollView>
 </SafeAreaView>;
}
const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.background},
  content: {width:"100%",maxWidth:760,alignSelf:"center",padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.lg},
  hero: {paddingVertical: spacing.md, gap: spacing.sm},
  brandRow: {flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderBottomWidth:1,borderBottomColor:colors.border,paddingBottom:spacing.lg},
  wordmark: {fontSize:30,fontWeight:"800",letterSpacing:-1.5,color:colors.dark},
  brandActions: {flexDirection:"row",alignItems:"center",gap:spacing.sm},
  iconButton: {width:44,height:44,alignItems:"center",justifyContent:"center"},
  avatar: {width:44,height:44,borderRadius:22,backgroundColor:colors.lavender,alignItems:"center",justifyContent:"center"},
  tiles: {flexDirection:"row",gap:spacing.md},
  tile: {flex:1,minWidth:0,borderRadius:radius.large,padding:spacing.lg,gap:spacing.sm,minHeight:140},
  eyebrow: {color: colors.dark, fontSize: 15, fontWeight: "600", letterSpacing: 0},
  accent: {width: 36, height: 3, borderRadius: 2, backgroundColor: colors.purple},
  sectionTitle: {color: colors.dark, fontSize: 20, fontWeight: "700"},
  reminder: {borderLeftWidth: 3, borderLeftColor: colors.purple, padding: spacing.lg, gap: spacing.sm},
  heading: {color: colors.dark, fontSize: 36, fontWeight: "700", lineHeight: 43},
  description: {color: colors.dark, fontSize: 16, lineHeight: 24},
  card: {backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.large, padding: spacing.xl, gap: spacing.md},
  cardTitle: {color: colors.dark, fontSize: 19, fontWeight: "700"},
  button: {backgroundColor: colors.purple, padding: spacing.lg, borderRadius: radius.medium, alignItems: "center", minHeight: 48},
  buttonText: {color: colors.white, fontWeight: "800", fontSize: 16},
  link: {padding: spacing.md, alignItems: "center"},
  linkText: {color: colors.dark, fontWeight: "700"},
});

export default withFocusedWebTab(HomeScreen);
