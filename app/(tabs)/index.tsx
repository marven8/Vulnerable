import React from "react";
import { ScrollView, Text, View } from "react-native";
import { colors, spacing } from "../../src/theme";
export default function HomeScreen() {
  return <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
    <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>You belong here.</Text>
    <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 24 }}>A place to express yourself, find understanding, and access support without pressure.</Text>
    <View style={{ backgroundColor: colors.lavender, padding: spacing.lg, borderRadius: 18 }}><Text style={{ color: colors.dark, fontWeight: "700" }}>Your voice matters.</Text><Text style={{ color: colors.dark, marginTop: 6 }}>Share at your own pace and choose how you appear.</Text></View>
    <View style={{ backgroundColor: colors.sage, padding: spacing.lg, borderRadius: 18 }}><Text style={{ color: colors.dark, fontWeight: "700" }}>You are in control.</Text><Text style={{ color: colors.dark, marginTop: 6 }}>Your identity can be anonymous, a username, or a personal profile.</Text></View>
  </ScrollView>;
}
