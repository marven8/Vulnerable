import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../src/auth-context";
import { JournalPreview } from "../../src/JournalPreview";
import { colors, spacing } from "../../src/theme";
export default function JournalScreen() {
  const {user, loading} = useAuth();
  if (loading) return <View style={{flex:1, justifyContent:"center"}}><ActivityIndicator color={colors.purple}/></View>;
  if (!user) return <View style={{flex:1, padding:spacing.xl, justifyContent:"center", gap:spacing.lg}}>
    <Text style={{color:colors.dark,fontSize:26,fontWeight:"800"}}>Your journal is private</Text>
    <Text style={{color:colors.dark,lineHeight:23}}>Create an account to open your journal preview. Writing and storage are not connected yet.</Text>
    <Pressable accessibilityRole="button" onPress={() => router.push("/register")}><Text style={{color:colors.dark,fontWeight:"700"}}>Create an account</Text></Pressable>
  </View>;
  return <JournalPreview />;
}
