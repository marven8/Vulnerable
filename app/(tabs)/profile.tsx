import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../src/auth-context";
import { ProfileEditor } from "../../src/ProfileEditor";
import { colors, spacing, radius } from "../../src/theme";

export default function ProfileScreen() {
  const {user, loading, demoActive, exitDemo} = useAuth();
  const [name, setName] = useState("");
  const [saved, setSaved] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { if (!demoActive) return; try { if (Platform.OS === "web" && typeof window !== "undefined") { const value = (window.localStorage.getItem("vulnerable.demo.nickname.v1") ?? "").slice(0,50); setName(value); setSaved(value); } } catch { /* Storage unavailable. */ } }, [demoActive]);
  const saveDemo = () => { const value = name.trim(); setSaved(value); try { if (Platform.OS !== "web" || typeof window === "undefined") throw new Error("Unavailable"); window.localStorage.setItem("vulnerable.demo.nickname.v1",value); setNotice("Saved in this browser."); } catch { setNotice("Saved temporarily; browser storage unavailable."); } };
  if (demoActive) return <View style={{flex:1, padding:spacing.xl, gap:spacing.lg, backgroundColor:colors.background}}>
    <Text accessibilityRole="header" style={{fontSize:29,color:colors.dark,fontWeight:"700"}}>Demo profile</Text>
    <Text>Fictional information only. This fictional nickname stays in this browser when storage is available. It is not uploaded.</Text>
    <TextInput accessibilityLabel="Fictional display name" placeholder="Demo nickname" value={name} onChangeText={setName} maxLength={50} style={{padding:12,backgroundColor:colors.white,color:colors.dark}} />
    <Pressable accessibilityRole="button" onPress={saveDemo}><Text style={{color:colors.purple,fontWeight:"700"}}>Save demo profile</Text></Pressable>
    {!!saved && <Text accessibilityRole="alert">Demo nickname: {saved}</Text>}
    {!!notice && <Text accessibilityRole="alert">{notice}</Text>}
    <Pressable accessibilityRole="button" onPress={()=>{setNotice("");setName("");setSaved("");exitDemo();router.replace("/(tabs)");}}><Text style={{color:colors.purple,fontWeight:"700"}}>Exit demo</Text></Pressable>
  </View>;
  if (loading) return <View style={{flex: 1, justifyContent: "center"}}><ActivityIndicator color={colors.purple} /></View>;
  if (!user) return <View style={{flex: 1, backgroundColor: colors.background, padding: spacing.xl, justifyContent: "center", gap: spacing.lg}}>
    <Text accessibilityRole="header" style={{color: colors.dark, fontSize: 29, fontWeight: "700"}}>Your profile</Text>
    <Text style={{color: colors.dark, lineHeight: 23}}>Create an account or sign in to manage your personal information and privacy settings. Your registration email is never displayed publicly.</Text>
    <Pressable accessibilityRole="button" onPress={() => router.push("/sign-in?returnTo=/(tabs)/profile" as never)} style={{backgroundColor: colors.purple, padding: spacing.lg, borderRadius: radius.medium, alignItems: "center"}}><Text style={{color: colors.white, fontWeight: "800"}}>Sign in</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push("/register")} style={{padding: spacing.md}}><Text style={{color: colors.dark, fontWeight: "700", textAlign: "center"}}>Create an account</Text></Pressable>
  </View>;
  return <ProfileEditor key={user.id} userId={user.id} accountSecurityAction={() => router.push("/forgot-password")} />;
}
