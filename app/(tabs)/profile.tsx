import { withFocusedWebTab } from "../../src/focused-web-tab";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import {DemoProfileScreen} from "../../src/demo/profile";
import { useAuth } from "../../src/auth-context";
import { ProfileEditor } from "../../src/ProfileEditor";
import { colors, spacing, radius } from "../../src/theme";

function ProfileScreen() {
  const {user, loading, demoActive, exitDemo,demoAccountId}=useAuth();
  if (demoActive) return <DemoProfileScreen key={demoAccountId??"practice"} onExit={()=>{exitDemo();router.replace("/(tabs)");}}/>;
  if (loading) return <View style={{flex: 1, justifyContent: "center"}}><ActivityIndicator color={colors.purple} /></View>;
  if (!user) return <View style={{flex: 1, backgroundColor: colors.background, padding: spacing.xl, justifyContent: "center", gap: spacing.lg}}>
    <Text accessibilityRole="header" style={{color: colors.dark, fontSize: 29, fontWeight: "700"}}>Your profile</Text>
    <Text style={{color: colors.dark, lineHeight: 23}}>Create an account or sign in to manage your personal information and privacy settings. Your registration email is never displayed publicly.</Text>
    <Pressable accessibilityRole="button" onPress={() => router.push("/sign-in?returnTo=/(tabs)/profile" as never)} style={{backgroundColor: colors.purple, padding: spacing.lg, borderRadius: radius.medium, alignItems: "center"}}><Text style={{color: colors.white, fontWeight: "800"}}>Sign in</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push("/register")} style={{padding: spacing.md}}><Text style={{color: colors.dark, fontWeight: "700", textAlign: "center"}}>Create an account</Text></Pressable>
  </View>;
  return <ProfileEditor key={user.id} userId={user.id} accountSecurityAction={() => router.push("/forgot-password")} />;
}

export default withFocusedWebTab(ProfileScreen);
