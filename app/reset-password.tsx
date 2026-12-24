import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { supabase } from "../src/supabase";
import { useAuth } from "../src/auth-context";
import { validateNewPassword } from "../src/account-access";
import { colors, spacing } from "../src/theme";

export default function ResetPasswordScreen() {
  const { recoveryMode, setRecoveryMode } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  const submit = async () => {
    if (!recoveryMode) {
      setError("This password-reset session is not active. Request a new reset link.");
      return;
    }
    const validation = validateNewPassword(password, confirmation);
    if (validation) { setError(validation); return; }
    if (!supabase) { setError("Password update is unavailable until the app is connected to its Supabase project."); return; }
    setBusy(true); setError("");
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { setError("This reset link is no longer active. Request a new password-reset email."); return; }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) setError("We couldn't update your password. Request a new reset link and try again.");
      else {
        setRecoveryMode(false);
        setComplete(true);
      }
    } catch {
      setError("We couldn't reach the password service. Check your connection and try again.");
    } finally { setBusy(false); }
  };

  if (!recoveryMode && !complete) {
    return <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: "center", gap: spacing.lg }}>
      <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>Reset link required</Text>
      <Text style={{ color: colors.muted, lineHeight: 23 }}>Open a valid password-reset link from your email to start a secure reset session.</Text>
      <Pressable onPress={() => router.replace("/forgot-password" as never)} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center" }}>
        <Text style={{ color: colors.white, fontWeight: "800" }}>Request a reset link</Text>
      </Pressable>
    </View>;
  }

  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: spacing.lg, gap: spacing.lg }}>
      {complete ? <>
        <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>Password updated</Text>
        <Text style={{ color: colors.muted, lineHeight: 23 }}>Your password has been changed. You can continue securely.</Text>
        <Pressable onPress={() => router.replace("/(tabs)" as never)} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "800" }}>Continue</Text></Pressable>
      </> : <>
        <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>Choose a new password</Text>
        <Text style={{ color: colors.muted, lineHeight: 23 }}>Use at least 12 characters and enter it twice.</Text>
        <TextInput value={password} onChangeText={setPassword} secureTextEntry textContentType="newPassword" autoComplete="new-password" placeholder="New password" style={{ backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, color: colors.dark }} />
        <TextInput value={confirmation} onChangeText={setConfirmation} secureTextEntry textContentType="newPassword" autoComplete="new-password" placeholder="Confirm new password" style={{ backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, color: colors.dark }} />
        {error ? <View accessibilityRole="alert" style={{ backgroundColor: "#F8E8E8", padding: spacing.md, borderRadius: 12 }}><Text style={{ color: colors.danger }}>{error}</Text></View> : null}
        <Pressable onPress={submit} disabled={busy} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center", opacity: busy ? 0.65 : 1 }}>
          {busy ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontWeight: "800" }}>Update password</Text>}
        </Pressable>
      </>}
    </ScrollView>
  </KeyboardAvoidingView>;
}
