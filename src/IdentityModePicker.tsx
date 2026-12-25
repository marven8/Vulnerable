import React from "react";
import { Pressable, Text, View } from "react-native";
import type { IdentityMode } from "./profile-identity";
import { colors, spacing } from "./theme";

const choices: { value: IdentityMode; title: string; detail: string }[] = [
  { value: "anonymous", title: "Anonymous", detail: "Your posts show as Anonymous." },
  { value: "pseudonymous", title: "Username", detail: "Use a chosen username, not your legal name." },
  { value: "personal", title: "Personal profile", detail: "Show the display name and photo you choose." }
];
export function IdentityModePicker({ value, onChange, disabled=false }: { value: IdentityMode; onChange: (v: IdentityMode) => void; disabled?:boolean }) {
  return <View style={{ gap: spacing.sm }}>
    {choices.map(choice => <Pressable key={choice.value} accessibilityRole="radio" disabled={disabled} accessibilityState={{ checked: value === choice.value, disabled }} aria-checked={value === choice.value} onPress={() => onChange(choice.value)}
      style={{ padding: spacing.md, borderRadius: 14, borderWidth: 1, borderColor: value === choice.value ? colors.purple : colors.border, backgroundColor: value === choice.value ? colors.lavender : colors.white }}>
      <Text style={{ color: colors.dark, fontWeight: "700" }}>{value === choice.value ? "● " : "○ "}{choice.title}</Text>
      <Text style={{ color: colors.muted, marginTop: 4 }}>{choice.detail}</Text>
    </Pressable>)}
  </View>;
}
