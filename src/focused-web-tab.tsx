import React from "react";
import { Platform, View } from "react-native";
import { useIsFocused } from "expo-router";

/** Expo Router's web tab fallback may retain inactive scenes beneath the
 * active scene. Keep their state mounted but remove their controls and
 * content from layout, interaction and the accessibility tree. */
export function withFocusedWebTab(Screen:React.ComponentType){
 return function FocusedWebTab(){
  const focused=useIsFocused();
  if(Platform.OS!=="web")return <Screen/>;
  return <View style={{flex:1,display:focused?"flex":"none"}} accessibilityElementsHidden={!focused} importantForAccessibility={focused?"auto":"no-hide-descendants"} pointerEvents={focused?"auto":"none"}><Screen/></View>;
 };
}
