import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../src/auth-context";
import { ProfileEditor } from "../../src/ProfileEditor";
import { colors, spacing, radius } from "../../src/theme";

export default function ProfileScreen() {
  const {user, loading} = useAuth();
  if (loading) return <View style={{flex: 1, justifyContent: "center"}}><ActivityIndicator color={colors.purple} /></View>;
  if (!user) return <View style={{flex: 1, backgroundColor: colors.background, padding: spacing.xl, justifyContent: "center", gap: spacing.lg}}>
    <Text accessibilityRole="header" style={{color: colors.dark, fontSize: 29, fontWeight: "700"}}>Your profile</Text>
    <Text style={{color: colors.dark, lineHeight: 23}}>Create an account to manage your personal information and privacy settings. Your registration email is never displayed publicly.</Text>
    
    <Pressable accessibilityRole="button" onPress={() => router.push("/register")} style={{padding: spacing.md}}><Text style={{color: colors.dark, fontWeight: "700", textAlign: "center"}}>Create an account</Text></Pressable>
  </View>;
  return <ProfileEditor key={user.id} userId={user.id} />;
}
