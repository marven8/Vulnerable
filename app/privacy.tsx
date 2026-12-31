import React from "react";
import { ScrollView, Text, View } from "react-native";
import { colors, spacing } from "../src/theme";

export default function PrivacyScreen() {
  return <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>Privacy Notice</Text>
    <View style={{ backgroundColor: colors.sage, padding: spacing.md, borderRadius: 12 }}><Text style={{ color: colors.dark, fontWeight: "700" }}>Draft for review — not a final privacy policy</Text><Text style={{ color: colors.dark, marginTop: 5 }}>Data practices, retention periods, legal basis, and user rights must be confirmed by the app owner before public launch.</Text></View>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Information used</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Registration uses your email address and authentication credentials through the configured Supabase service. Profile information is separate and may include a chosen display name, username, photo, bio, interests, and support topics.</Text>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Identity choices</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Anonymous or pseudonymous display controls what other users see. They do not guarantee that the service cannot associate activity with an account.</Text>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Journal and sensitive content</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Development builds implement encrypted journal envelopes on native devices. The service receives ciphertext and necessary metadata. Recovery and physical-device behavior must be verified before use with sensitive data; browser journal access remains a preview. Retention and deletion policy still requires review.</Text>
    <Text style={{ color: colors.dark, fontWeight: "700" }}>Before launch</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>The final notice must identify the data controller, contact method, processors, hosting locations, analytics and tracking, sharing, retention/deletion rules, security practices, age eligibility, and how users exercise applicable privacy rights.</Text>
  </ScrollView>;
}
