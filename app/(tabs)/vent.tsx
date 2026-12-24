import React, { useState } from "react";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { colors, spacing } from "../../src/theme";
export default function VentScreen() {
  const [body, setBody] = useState("");
  return <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Let it out</Text>
    <Text style={{ color: colors.muted }}>Write what is on your mind. Nothing is published in this build yet.</Text>
    <TextInput value={body} onChangeText={setBody} maxLength={2000} multiline placeholder="Start wherever you are…" style={{ minHeight: 180, padding: spacing.md, backgroundColor: colors.white, borderRadius: 14, borderColor: colors.border, borderWidth: 1, textAlignVertical: "top", color: colors.dark }} />
    <Text style={{ color: colors.muted, textAlign: "right" }}>{body.length}/2000</Text>
    <Pressable onPress={() => Alert.alert("Not connected yet", "Your writing stays on this screen. Community publishing will be integrated separately.")} style={{ padding: spacing.md, borderRadius: 14, backgroundColor: colors.purple, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "700" }}>Continue</Text></Pressable>
  </ScrollView>;
}
