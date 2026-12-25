import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import {DEMO_EMAIL,demoEmailValid} from "../src/demo/domain";
import {useDemo} from "../src/demo/context";
import {Button,Field,Message,Screen} from "../src/demo/ui";
import { supabase } from "../src/supabase";
import { currentAuthRedirect } from "../src/auth-redirect";
import { colors, spacing } from "../src/theme";

export default function ForgotPasswordScreen() {
  const {state,dispatch}=useDemo();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!email.trim()) { setError("Enter the email address associated with your account."); return; }
    if (!supabase) { setError("Password recovery is unavailable until the app is connected to its Supabase project."); return; }
    setBusy(true); setError("");
    try {
      const { error: requestError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: currentAuthRedirect(Platform.OS,true) });
      if (requestError) setError("We couldn't request a reset email right now. Check your connection and try again.");
      else setSent(true);
    } catch {
      setError("We couldn't reach the password recovery service. Try again.");
    } finally { setBusy(false); }
  };

  if(!supabase)return <Screen title="Practice password recovery" warning="Demo only. No real email, reset link or password change is sent.">
    <Field label="Fictional email" value={email} onChange={setEmail} max={254}/>
    <Button title="Fill practice email" onPress={()=>setEmail(DEMO_EMAIL)}/>
    <Button title="Simulate reset request" onPress={()=>{if(!demoEmailValid(email)){setSent(false);setError("Use a fictional @example.test address.");return;}dispatch({kind:"practiceResetRequest",email});setError("");setSent(true);}} primary/>
    <Message text={sent?"Practice reset requested. No email was sent; the demo uses the supplied practice password.":error}/>
    {sent&&state.practiceReset==="requested"&&<Button title="Open simulated reset link" onPress={()=>{dispatch({kind:"practiceResetOpen"});router.push("/reset-password");}}/>}
    <Button title="Back to sign in" onPress={()=>router.replace("/sign-in")}/>
  </Screen>;
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: spacing.lg, gap: spacing.lg }}>
      <Pressable onPress={() => router.back()}><Text style={{ color: colors.purple, fontWeight: "700" }}>← Back</Text></Pressable>
      <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>Reset your password</Text>
      {sent ? <>
        <Text style={{ color: colors.muted, lineHeight: 23 }}>If an account matches that address, a password-reset link will be sent. Open it on this device to return to The Vulnerable and choose a new password.</Text>
        <Pressable onPress={() => router.replace("/sign-in" as never)} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "800" }}>Back to sign in</Text></Pressable>
      </> : <>
        <Text style={{ color: colors.muted, lineHeight: 23 }}>Enter your account email. We'll send a secure link if the address is eligible.</Text>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" placeholder="you@example.com" style={{ backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, color: colors.dark }} />
        {error ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text> : null}
        <Pressable onPress={submit} disabled={busy} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center", opacity: busy ? 0.65 : 1 }}>
          {busy ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontWeight: "800" }}>Send reset link</Text>}
        </Pressable>
      </>}
    </ScrollView>
  </KeyboardAvoidingView>;
}
