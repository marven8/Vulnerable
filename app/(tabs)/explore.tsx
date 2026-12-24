import React from "react";
import { ScrollView, Text, View } from "react-native";
import { colors, spacing } from "../../src/theme";
const topics = ["Life changes", "Relationships", "Family", "Work and goals", "Emotional support", "Personal growth"];
export default function ExploreScreen() {
  return <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Explore</Text>
    <Text style={{ color: colors.muted }}>Find conversations by topic. Community publishing and feeds will connect in the community milestone.</Text>
    {topics.map(topic => <View key={topic} style={{ backgroundColor: colors.white, padding: spacing.lg, borderRadius: 14, borderWidth: 1, borderColor: colors.border }}><Text style={{ color: colors.dark, fontWeight: "700" }}>{topic}</Text></View>)}
  </ScrollView>;
}
