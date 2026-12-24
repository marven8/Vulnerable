import React,{useCallback,useState} from "react";
import {View} from "react-native";
import {router,useFocusEffect} from "expo-router";
import {providers,providersConfigured} from "./provider-service";
import {Action} from "./ProviderUI";
import {spacing} from "./theme";
export function ProviderLinks({actor}:{actor:string}){
 const [staff,setStaff]=useState(false);
 useFocusEffect(useCallback(()=>{let current=true;setStaff(false);if(providersConfigured)void providers.capabilities(actor).then(c=>{if(current)setStaff(c.moderator||c.providerReviewer);}).catch(()=>{});return()=>{current=false;};},[actor]));
 return <View style={{gap:spacing.sm}}><Action label="Explore professional support" onPress={()=>router.push("/providers" as never)}/><Action label="Manage provider application" onPress={()=>router.push("/provider-application" as never)}/>{staff&&<Action label="Staff review" onPress={()=>router.push("/staff-review" as never)}/>}</View>;
}
