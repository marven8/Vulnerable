import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../src/auth-context";
import { colors, spacing } from "../../src/theme";

const prompts = ["What has been weighing on you lately?", "What do you wish someone understood?", "What is one thing you need today?"];

export default function JournalScreen() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><Text style={{ color: colors.muted }}>Checking your session…</Text></View>;
  if (!user) return <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: "center", gap: spacing.lg }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Your journal is private</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Sign in to access your personal journal space. Your private reflections are not part of your public profile.</Text>
    <Pressable onPress={() => router.push("/sign-in?returnTo=/(tabs)/journal" as never)} style={{ backgroundColor: colors.purple, padding: spacing.lg, borderRadius: 14, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "800" }}>Sign in</Text></Pressable>
    <Pressable onPress={() => router.push("/register")}><Text style={{ color: colors.purple, fontWeight: "700", textAlign: "center" }}>Create an account</Text></Pressable>
  </View>;

  return <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Your private journal</Text>
    <Text style={{ color: colors.muted, lineHeight: 22 }}>A space for your thoughts. Journal storage and end-to-end encryption are not implemented in this preview; don't enter sensitive reflections until those protections are available.</Text>
    {prompts.map(prompt => <View key={prompt} style={{ backgroundColor: colors.white, borderRadius: 14, padding: spacing.lg }}><Text style={{ color: colors.dark }}>{prompt}</Text></View>)}
  </ScrollView>;
}
