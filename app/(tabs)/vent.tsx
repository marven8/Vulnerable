import React, { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { IdentityModePicker } from "../../src/IdentityModePicker";
import type { IdentityMode } from "../../src/profile-identity";
import { colors, spacing } from "../../src/theme";
export default function VentScreen() {
  const [body, setBody] = useState("");
  const [postIdentity, setPostIdentity] = useState<IdentityMode>("anonymous");
  return <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Let it out</Text>
    <Text style={{ color: colors.muted }}>Write what is on your mind. Choose the identity for this post independently of your account default.</Text>
    <TextInput value={body} onChangeText={setBody} maxLength={2000} multiline placeholder="Start wherever you are…" style={{ minHeight: 180, padding: spacing.md, backgroundColor: colors.white, borderRadius: 14, borderColor: colors.border, borderWidth: 1, textAlignVertical: "top", color: colors.dark }} />
    <Text style={{ color: colors.muted, textAlign: "right" }}>{body.length}/2000</Text>
    <View style={{ gap: spacing.sm }}>
      <Text style={{ color: colors.dark, fontWeight: "700" }}>Identity for this post</Text>
      <IdentityModePicker value={postIdentity} onChange={setPostIdentity} />
    </View>
    <View style={{ backgroundColor: colors.sage, padding: spacing.md, borderRadius: 12 }}>
      <Text style={{ color: colors.dark }}>This preview does not publish or save your post. The selected identity will be saved as a historical snapshot when community publishing is connected.</Text>
    </View>
    <Pressable onPress={() => Alert.alert("Not connected yet", "Your writing stays on this screen. Community publishing is not connected in this build.")} style={{ padding: spacing.md, borderRadius: 14, backgroundColor: colors.purple, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "700" }}>Continue</Text></Pressable>
  </ScrollView>;
}
