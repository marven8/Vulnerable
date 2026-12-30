import React,{useCallback,useEffect,useState} from "react";
import {AppState,Pressable,StyleSheet,Text,View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {colors,spacing,radius} from "./theme";
const options=["Steady","Hopeful","Sad","Frustrated","A little overwhelmed","Unsure","Something else"] as const;
type Feeling=typeof options[number];

/** A temporary, optional check-in. No session persistence, analytics,
 * diagnosis, automatic sharing or backend request. */
export function GentleCheckIn({demo}:{demo:boolean}){
 const [feeling,setFeeling]=useState<Feeling|null>(null);
 useFocusEffect(useCallback(()=>()=>setFeeling(null),[]));
 useEffect(()=>{const sub=AppState.addEventListener("change",state=>{if(state!=="active")setFeeling(null);});return()=>sub.remove();},[]);
 return <View style={s.group}>
  <Text style={s.small}>{demo?"Choose a fictional feeling to try this interaction.":"If you want, choose what feels closest right now."} Your selection is not saved, shared or sent anywhere.</Text>
  <View style={s.choices}>{options.map(option=><Pressable key={option} accessibilityRole="radio" accessibilityLabel={option} accessibilityState={{checked:feeling===option}} aria-checked={feeling===option} onPress={()=>setFeeling(option)} style={[s.choice,feeling===option&&s.selected]}><Text style={s.label}>{feeling===option?"✓ ":""}{option}</Text></Pressable>)}</View>
  {feeling!==null&&<View style={s.group}>
   <Text accessibilityLiveRegion="polite" style={s.label}>Check-in selected: {feeling}</Text>
   <Text style={s.small}>Take the next step only if you want to.</Text>
   <Pressable accessibilityRole="button" style={s.action} onPress={()=>{setFeeling(null);router.push("/(tabs)/journal");}}><Text style={s.label}>Reflect in your journal</Text></Pressable>
   <Pressable accessibilityRole="button" style={s.action} onPress={()=>{setFeeling(null);router.push("/providers");}}><Text style={s.label}>Browse support options</Text></Pressable>
   <Pressable accessibilityRole="button" style={s.action} onPress={()=>setFeeling(null)}><Text style={s.label}>Clear check-in</Text></Pressable>
  </View>}
 </View>;
}
const s=StyleSheet.create({
 group:{gap:spacing.sm},choices:{flexDirection:"row",flexWrap:"wrap",gap:spacing.sm},
 small:{color:colors.dark,fontSize:14,lineHeight:20},label:{color:colors.dark,fontSize:14,fontWeight:"600"},
 choice:{backgroundColor:colors.white,borderColor:colors.border,borderWidth:1,borderRadius:radius.medium,padding:spacing.md,minHeight:44,justifyContent:"center"},
 selected:{borderColor:colors.purple,borderWidth:2},action:{backgroundColor:colors.white,borderRadius:radius.medium,minHeight:44,padding:spacing.md,justifyContent:"center"}
});
