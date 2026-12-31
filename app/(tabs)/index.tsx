import React from "react";
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {router} from "expo-router";
import {useAuth} from "../../src/auth-context";
import {useDemo} from "../../src/demo/context";
import {OwnProfileAvatar} from "../../src/demo/AvatarStudio";
import {profilePortrait} from "../../src/demo/avatar-domain";
import {ink,s as demoStyles} from "../../src/demo/ui";
import {withFocusedWebTab} from "../../src/focused-web-tab";
import {GentleCheckIn} from "../../src/GentleCheckIn";
import {colors} from "../../src/theme";
import {supabase} from "../../src/supabase";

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

function WelcomeScreen({enterDemo}:{enterDemo:()=>void}){
 const {workspace}=useDemo();
 return <SafeAreaView style={demoStyles.screen} edges={["top","bottom"]}>
  <ScrollView style={demoStyles.screen} contentContainerStyle={styles.welcomeContent} keyboardShouldPersistTaps="handled">
   <Text style={styles.wordmark}>vulnerable.</Text>
   <View testID="welcome-screen" style={styles.welcomeHero}>
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.orbitOuter}><View style={styles.orbitInner}><Text style={styles.heart}>♡</Text></View></View>
    <Text accessibilityRole="header" style={styles.welcomeTitle}>Come as you are.</Text>
    <Text style={styles.welcomeSubtitle}>A space to be human.</Text><Text style={styles.welcomeSubtitle}>Vent, find community support, or reflect in your journal.</Text>
   </View>
   <View style={styles.welcomeActions}>
    {!supabase&&<Pressable accessibilityRole="button" accessibilityLabel="Enter your space" onPress={enterDemo} style={styles.mainAction}><Text style={styles.mainActionText}>Enter your space</Text><Text style={styles.mainArrow}>›</Text></Pressable>}
    <Pressable accessibilityRole="button" onPress={()=>router.push("/register")} style={[styles.secondaryAction,!!supabase&&styles.mainAction]}><Text style={supabase?styles.mainActionText:styles.secondaryText}>Create your account</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={()=>router.push("/sign-in")} style={styles.secondaryAction}><Text style={styles.secondaryText}>Already have an account? Sign in</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={()=>router.push("/(tabs)/explore")} style={styles.secondaryAction}><Text style={styles.guestText}>Explore conversations</Text></Pressable>
    {!supabase&&<Text style={styles.notice}>{workspace.accounts.length?"Enter your space resumes a saved fictional account on this browser. Choose Create your account to start another profile.":"Interactive demo · Fictional information only."}</Text>}
   </View>
  </ScrollView>
 </SafeAreaView>;
}

function HomeScreen(){
 const {user,loading,demoActive,demoAccountId,enterDemo}=useAuth();
 if(loading)return <View style={[demoStyles.screen,{justifyContent:"center"}]}><ActivityIndicator color={ink}/></View>;
 if(!demoActive&&!user)return <WelcomeScreen enterDemo={enterDemo}/>;
 return <PersonalHome key={demoActive?demoAccountId??"practice":user?.id} demo={demoActive}/>;
}

function PersonalHome({demo}:{demo:boolean}){
 const {state,storageNotice,exit}=useDemo();
 const hour=new Date().getHours();
 const greeting=hour<12?"Good morning":hour<18?"Good afternoon":"Good evening";
 const firstName=demo?state.profile.displayName.trim().split(/\s+/)[0]:"";
 return <SafeAreaView style={demoStyles.screen} edges={["top"]}>
 <ScrollView style={demoStyles.screen} contentContainerStyle={styles.homeContent} keyboardShouldPersistTaps="handled">
  <View style={styles.brandRow}><Text style={styles.wordmark}>vulnerable.</Text><View style={styles.brandActions}>
   <Pressable accessibilityRole="button" accessibilityLabel="Activity and notifications" onPress={()=>router.push("/activity")} style={styles.iconButton}><HomeIcon name="notifications" size={23} color={ink}/></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Member messages" onPress={()=>router.push("/messages")} style={styles.iconButton}><HomeIcon name="chatbubble" size={23} color={ink}/></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Manage your profile" onPress={()=>router.push("/(tabs)/profile")} style={styles.avatar}>{demo?<OwnProfileAvatar avatar={profilePortrait(state.profile.avatar)} photoAvatar={state.profile.photoAvatar} size={44}/>:<HomeIcon name="person" size={22} color={ink}/>}</Pressable>
  </View></View>
  {demo&&<View style={styles.demoNotice}><Text style={styles.notice}>Demo · Fictional information only. Saved in this browser.</Text><Pressable accessibilityRole="button" onPress={()=>{exit();router.replace("/register?fresh=1" as never);}} style={{minHeight:44,justifyContent:"center"}}><Text style={{color:ink,fontWeight:"700",fontSize:14}}>Reset demo session</Text></Pressable>{!!storageNotice&&<Text accessibilityRole="alert" style={demoStyles.error}>{storageNotice}</Text>}</View>}
  <View testID="personal-home" style={styles.greeting}><Text style={styles.greetingText}>{greeting}{firstName?", "+firstName:""}.</Text><Text accessibilityRole="header" style={styles.homeTitle}>Come as you are.</Text></View>
  <View style={styles.checkin}><Text style={demoStyles.sub}>How’s your heart today?</Text><GentleCheckIn demo={demo}/></View>
  <Pressable accessibilityRole="button" accessibilityLabel="Share what is on your mind" onPress={()=>router.push("/(tabs)/vent")} style={styles.mainAction}><HomeIcon name="chatbubble" size={23} color="#FFFFFF"/><Text style={[styles.mainActionText,{flex:1,textAlign:"center"}]}>What's on your mind?</Text><Text style={styles.mainActionText}>›</Text></Pressable>
  <Pressable accessibilityRole="button" accessibilityLabel="Explore conversations" onPress={()=>router.push("/(tabs)/explore")} style={({pressed})=>[styles.communityAction,pressed&&{opacity:.82}]}>
   <View style={{flex:1,gap:6}}><Text style={styles.communityTitle}>Enter the community</Text><Text style={styles.communitySubtitle}>Connect, share and feel heard.</Text></View><Text style={[styles.mainArrow,{color:ink}]}>›</Text>
  </Pressable>
  <View style={styles.tileRow}>
   <Pressable accessibilityRole="button" accessibilityLabel="Open your journal" onPress={()=>router.push("/(tabs)/journal")} style={[styles.tile,{backgroundColor:"#E2EEE6"}]}><HomeIcon name="book" size={24} color="#31634C"/><Text style={styles.tileTitle}>Journal</Text></Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel="Explore professional support" onPress={()=>router.push("/providers")} style={[styles.tile,{backgroundColor:"#F2E4EB"}]}><Text accessible={false} style={{fontSize:25,color:"#89375B"}}>♡</Text><Text style={styles.tileTitle}>Find a professional</Text></Pressable>
  </View>

 </ScrollView>
 </SafeAreaView>;
}

const styles=StyleSheet.create({
 welcomeContent:{flexGrow:1,width:"100%",maxWidth:520,alignSelf:"center",paddingHorizontal:26,paddingVertical:24,gap:24},
 wordmark:{color:ink,fontSize:30,fontWeight:"800",letterSpacing:-1.5},
 welcomeHero:{flexGrow:1,minHeight:270,justifyContent:"center",alignItems:"center",gap:14,paddingVertical:18},
 orbitOuter:{width:126,height:126,borderRadius:63,backgroundColor:"#E9E1F1",alignItems:"center",justifyContent:"center",marginBottom:12},
 orbitInner:{width:94,height:94,borderRadius:47,backgroundColor:"#F5EFF8",alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#D8CBE7"},
 heart:{fontSize:58,color:ink,lineHeight:70},
 welcomeTitle:{fontSize:40,lineHeight:47,fontWeight:"800",letterSpacing:-1.6,color:ink,textAlign:"center"},
 welcomeSubtitle:{fontSize:18,lineHeight:26,color:"#625A69",textAlign:"center"},
 welcomeActions:{gap:9},
 mainAction:{backgroundColor:ink,borderRadius:18,minHeight:58,padding:16,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 mainActionText:{color:"#FFFFFF",fontWeight:"800",fontSize:17},
 mainArrow:{color:"#FFFFFF",fontSize:33,lineHeight:38},
 secondaryAction:{minHeight:45,justifyContent:"center",alignItems:"center",padding:8},
 secondaryText:{color:ink,fontSize:15,fontWeight:"700"},
 guestText:{color:"#625A69",fontSize:14,fontWeight:"600"},
 notice:{fontSize:12,lineHeight:18,color:"#625A69",textAlign:"center"},
 homeContent:{width:"100%",maxWidth:600,alignSelf:"center",paddingHorizontal:20,paddingTop:16,paddingBottom:32,gap:16},
 brandRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:6},
 brandActions:{flexDirection:"row",alignItems:"center",gap:2},
 iconButton:{width:44,height:44,alignItems:"center",justifyContent:"center"},
 avatar:{width:44,height:44,borderRadius:22,backgroundColor:colors.lavender,alignItems:"center",justifyContent:"center"},
 demoNotice:{gap:4,alignItems:"flex-start"},
 greeting:{gap:4,paddingTop:8},
 greetingText:{fontSize:15,fontWeight:"600",color:"#625A69"},
 homeTitle:{fontSize:36,lineHeight:43,letterSpacing:-1.1,fontWeight:"800",color:ink},
 checkin:{backgroundColor:"transparent",paddingVertical:5,gap:10},
 communityAction:{backgroundColor:"#F0E6F5",borderRadius:22,padding:18,minHeight:95,flexDirection:"row",alignItems:"center",gap:12},
 communityTitle:{fontSize:22,lineHeight:27,color:ink,fontWeight:"800",letterSpacing:-.4},
 communitySubtitle:{fontSize:14,lineHeight:20,color:"#625A69"},
 tileRow:{flexDirection:"row",gap:10},
 tile:{flex:1,minWidth:0,minHeight:98,borderRadius:18,padding:14,justifyContent:"space-between",gap:10},
 tileTitle:{fontSize:16,fontWeight:"700",color:colors.dark},
 shareAction:{minHeight:52,flexDirection:"row",alignItems:"center",gap:12,padding:12,borderRadius:16,borderWidth:1,borderColor:"#D8CDD9"},
});
export default withFocusedWebTab(HomeScreen);


