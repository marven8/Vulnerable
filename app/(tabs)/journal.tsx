import React from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../src/auth-context";
import { colors, spacing } from "../../src/theme";

import { JournalPreview } from "../../src/JournalPreview";

export default function JournalScreen() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><Text style={{ color: colors.muted }}>Checking your session…</Text></View>;
  if (!user) return <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: "center", gap: spacing.lg }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Your journal is private</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Sign in to access your personal journal space. Your private reflections are not part of your public profile.</Text>
    <Pressable onPress={() => router.push("/sign-in?returnTo=/(tabs)/journal" as never)} style={{ backgroundColor: colors.purple, padding: spacing.lg, borderRadius: 14, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "800" }}>Sign in</Text></Pressable>
    <Pressable onPress={() => router.push("/register")}><Text style={{ color: colors.purple, fontWeight: "700", textAlign: "center" }}>Create an account</Text></Pressable>
  </View>;

  return <JournalPreview />;
}
