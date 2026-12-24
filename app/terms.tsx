import React from "react";
import { ScrollView, Text, View } from "react-native";
import { colors, spacing } from "../src/theme";

export default function TermsScreen() {
  return <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>Terms of Service</Text>
    <View style={{ backgroundColor: colors.sage, padding: spacing.md, borderRadius: 12 }}><Text style={{ color: colors.dark, fontWeight: "700" }}>Draft for review — not final legal terms</Text><Text style={{ color: colors.dark, marginTop: 5 }}>The app owner must review and approve these terms with qualified legal counsel before public launch.</Text></View>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Using the service</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>The Vulnerable is intended to provide a supportive community and access to resources. You are responsible for the content you submit and for keeping your account credentials secure.</Text>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Respect and safety</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Do not threaten, harass, impersonate, expose another person's private information, or use the service to exploit or endanger others. Anonymous display settings do not make activity technically untraceable.</Text>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Not emergency or professional care</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>The service is not an emergency response service and does not replace medical, mental-health, legal, or other professional care.</Text>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Account and content</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Account suspension, content moderation, retention, deletion, dispute resolution, liability, and governing-law terms must be defined in the final reviewed policy before launch.</Text>
  </ScrollView>;
}
