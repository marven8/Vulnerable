import React from "react";
import { Tabs } from "expo-router";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../src/theme";
import {useAuth} from "../../src/auth-context";

type TabName="home"|"explore"|"vent"|"journal"|"profile";
const accents:Record<TabName,string>={home:"#49326C",explore:"#1F6864",vent:"#89375B",journal:"#31634C",profile:"#48477E"};

// The icons are built from native primitives so they work on the offline
// web demo and native builds without introducing a font or icon dependency.
function TabMark({name,focused}:{name:TabName;focused:boolean}){
 const accent=accents[name],ink=focused?"#FFFFFF":"#605B68";
 const line={position:"absolute" as const,borderWidth:1.8,borderColor:ink};
 return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{width:48,height:35,alignItems:"center",justifyContent:"center"}}>
  <View testID={focused?"active-tab-"+name:"inactive-tab-"+name} style={{width:40,height:30,borderRadius:11,backgroundColor:focused?accent:"transparent",alignItems:"center",justifyContent:"center"}}>
   <View style={{width:24,height:24}}>
    {name==="home"&&<><View style={[line,{left:5,top:9,width:14,height:12,borderTopWidth:0,borderRadius:2}]}/><View style={[line,{left:5,top:5,width:14,height:14,transform:[{rotate:"45deg"}],borderRightWidth:0,borderBottomWidth:0,borderTopLeftRadius:2}]}/><View style={[line,{left:10,top:14,width:5,height:7,borderBottomWidth:0,borderTopLeftRadius:1,borderTopRightRadius:1}]}/></>}
    {name==="explore"&&<><View style={[line,{left:3,top:3,width:18,height:18,borderRadius:9}]}/><View style={{position:"absolute",left:10,top:6,width:4,height:12,borderRadius:2,backgroundColor:ink,transform:[{rotate:"45deg"}]}}/></>}
    {name==="vent"&&<><View style={[line,{left:2,top:3,width:20,height:15,borderRadius:6}]}/><View style={[line,{left:6,top:16,width:6,height:5,borderTopWidth:0,borderRightWidth:0,transform:[{skewY:"-30deg"}]}]}/>{[7,11,15].map(left=><View key={left} style={{position:"absolute",left,top:9,width:2,height:2,borderRadius:1,backgroundColor:ink}}/>)}</>}
    {name==="journal"&&<><View style={[line,{left:3,top:4,width:18,height:16,borderRadius:2}]}/><View style={{position:"absolute",left:11,top:5,width:2,height:14,backgroundColor:ink}}/><View style={{position:"absolute",left:6,top:9,width:3,height:1.5,backgroundColor:ink}}/><View style={{position:"absolute",left:15,top:9,width:3,height:1.5,backgroundColor:ink}}/></>}
    {name==="profile"&&<><View style={[line,{left:8,top:3,width:8,height:8,borderRadius:4}]}/><View style={[line,{left:4,top:13,width:16,height:8,borderTopLeftRadius:8,borderTopRightRadius:8,borderBottomLeftRadius:2,borderBottomRightRadius:2}]}/></>}
   </View>
  </View>
  {focused&&<View style={{position:"absolute",bottom:-1,width:0,height:0,borderLeftWidth:5,borderRightWidth:5,borderTopWidth:5,borderLeftColor:"transparent",borderRightColor:"transparent",borderTopColor:accent}}/>}
 </View>;
}

export default function TabLayout() {
 const {demoActive,user,loading}=useAuth();
 const welcome=loading||(!demoActive&&!user);
 // Web browser chrome and the iPhone home indicator need breathing room below the labels.
 const {bottom}=useSafeAreaInsets();
 const webBottom=Math.max(16,bottom);
 const webBar=Platform.OS==="web"?{height:66+webBottom,paddingTop:6,paddingBottom:webBottom}:{paddingTop:4};
 return <Tabs screenOptions={{
  headerShown:!demoActive,
  headerStyle:{backgroundColor:colors.background},
  headerTintColor:colors.dark,
  tabBarActiveTintColor:"#49326C",
  tabBarInactiveTintColor:"#605B68",
  tabBarActiveBackgroundColor:"#F0EBF7",
  tabBarStyle:{backgroundColor:colors.white,borderTopColor:"#D6CDDF",borderTopWidth:1,...webBar},
  tabBarLabelStyle:{fontWeight:"700",fontSize:12,lineHeight:16},
  sceneStyle:{backgroundColor:colors.background}
 }}>
  <Tabs.Screen name="index" options={{headerShown:false,...(welcome?{tabBarStyle:{display:"none" as const}}:{}),title:"Home",tabBarIcon:({focused})=><TabMark name="home" focused={focused}/>}}/>
  <Tabs.Screen name="explore" options={{title:"Explore",tabBarIcon:({focused})=><TabMark name="explore" focused={focused}/>}}/>
  <Tabs.Screen name="vent" options={{title:"Vent",tabBarIcon:({focused})=><TabMark name="vent" focused={focused}/>}}/>
  <Tabs.Screen name="journal" options={{title:"Journal",tabBarIcon:({focused})=><TabMark name="journal" focused={focused}/>}}/>
  <Tabs.Screen name="profile" options={{title:"Profile",tabBarIcon:({focused})=><TabMark name="profile" focused={focused}/>}}/>
 </Tabs>;
}

