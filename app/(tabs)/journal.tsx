import React from "react";
import { ScrollView, Text, View } from "react-native";
import { colors, spacing } from "../../src/theme";
const prompts = ["What has been weighing on you lately?", "What do you wish someone understood?", "What is one thing you need today?"];
export default function JournalScreen() {
  return <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Your private journal</Text>
    <Text style={{ color: colors.muted, lineHeight: 22 }}>A space for your thoughts. Journal storage and end-to-end encryption are not implemented in this preview.</Text>
    {prompts.map(prompt => <View key={prompt} style={{ backgroundColor: colors.white, borderRadius: 14, padding: spacing.lg }}><Text style={{ color: colors.dark }}>{prompt}</Text></View>)}
  </ScrollView>;
}
