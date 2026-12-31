import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {DEMO_EMAIL,DEMO_PASSWORD,demoCredentialsValid} from "../src/demo/domain";
import { useAuth } from "../src/auth-context";
import {useDemo} from "../src/demo/context";
import { supabase } from "../src/supabase";
import { safeReturnPath } from "../src/account-access";
import { colors, spacing } from "../src/theme";

const input = { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, color: colors.dark, fontSize: 16 } as const;
const link = { color: colors.purple, fontWeight: "700" as const };

export default function SignInScreen() {
  const { enterDemo } = useAuth();
  const {open,workspace,lastEmail,storageNotice}=useDemo();
  const params = useLocalSearchParams<{ returnTo?: string }>();
  const returnTo = safeReturnPath(params.returnTo);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!email.trim() || !password) { setError("Enter your email address and password."); return; }
    if (!supabase) { if(!demoCredentialsValid(email,password)){setError("Use the supplied fictional practice details, not real credentials.");return;} const issue=open(email,"sign-in");if(issue){setError(issue);return;}setPassword("");router.replace(returnTo as never);return; }
    setBusy(true); setError("");
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (authError) setError("We couldn't sign you in with those details. Check your email and password and try again.");
      else router.replace(returnTo as never);
    } catch {
      setError("We couldn't reach the sign-in service. Check your connection and try again.");
    } finally { setBusy(false); }
  };

  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width:"100%", maxWidth:560, alignSelf:"center", padding: spacing.lg, gap: spacing.lg, flexGrow: 1, justifyContent: "center" }}>
      <Pressable onPress={() => router.replace("/(tabs)" as never)}><Text style={link}>← Back to The Vulnerable</Text></Pressable>
      {!supabase && <View style={{ padding: spacing.md, backgroundColor: colors.lavender, borderRadius: 12, gap: 10 }}>
        <Text style={{ color: colors.dark }}>Demo sign-in. Return to a saved fictional account. All accounts use the supplied practice password. No real credentials are checked or stored.</Text>
        <Text style={{color:colors.dark,fontWeight:"700"}}>Practice email: {lastEmail}</Text>
        <Text style={{color:colors.dark,fontWeight:"700"}}>Practice password: {DEMO_PASSWORD}</Text>
        <Text style={{color:colors.dark}}>Select a saved account or fill the suggested details. Do not use your real password.</Text>
        <Pressable accessibilityRole="button" onPress={()=>{setEmail(lastEmail);setPassword(DEMO_PASSWORD);setError("");}}><Text style={{color:colors.white,fontWeight:"800",backgroundColor:colors.purple,padding:14,borderRadius:12,textAlign:"center"}}>Fill practice sign-in details</Text></Pressable>
        {workspace.accounts.length>0&&<View style={{gap:8}}><Text style={{color:colors.dark,fontWeight:"800"}}>Saved practice accounts on this browser</Text>{workspace.accounts.map(account=><Pressable key={account.id} accessibilityRole="button" onPress={()=>{const issue=open(account.email,"sign-in");if(issue){setError(issue);return;}router.replace(returnTo as never);}}><Text style={{color:colors.dark,fontWeight:"700",padding:10,borderRadius:8,backgroundColor:colors.white}}>Use {account.email}</Text></Pressable>)}</View>}
        {!!storageNotice&&<Text accessibilityRole="alert" style={{color:colors.danger}}>{storageNotice}</Text>}
        <Pressable accessibilityRole="button" onPress={() => { enterDemo(); router.replace(returnTo as never); }}><Text style={{ color: colors.dark, fontWeight: "800" }}>Enter demo account</Text></Pressable>
      </View>}
      <View style={{ gap: 7 }}>
        <Text style={{ color: colors.dark, fontSize: 30, fontWeight: "800" }}>Welcome back</Text>
        <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 23 }}>Sign in to continue to your private space.</Text>
      </View>
      <View style={{ gap: 7 }}>
        <Text style={{ color: colors.dark, fontWeight: "700" }}>Email address</Text>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType={supabase?"emailAddress":"none"} autoComplete={supabase?"email":"off"} accessibilityLabel="Email address" placeholder={supabase?"you@example.com":lastEmail} style={input} />
      </View>
      <View style={{ gap: 7 }}>
        <Text style={{ color: colors.dark, fontWeight: "700" }}>Password</Text>
        <TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} textContentType={supabase?"password":"none"} autoComplete={supabase?"current-password":"off"} accessibilityLabel="Password" placeholder={supabase?"Your password":DEMO_PASSWORD} style={input} />
        <Pressable onPress={() => setShowPassword(v => !v)}><Text style={link}>{showPassword ? "Hide password" : "Show password"}</Text></Pressable>
      </View>
      {error ? <View accessibilityRole="alert" style={{ backgroundColor: "#F8E8E8", padding: spacing.md, borderRadius: 12 }}><Text style={{ color: colors.danger }}>{error}</Text></View> : null}
      <Pressable accessibilityRole="button" onPress={submit} disabled={busy} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 17, alignItems: "center", opacity: busy ? 0.65 : 1 }}>
        {busy ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontWeight: "800" }}>Sign in</Text>}
      </Pressable>
      <Pressable onPress={() => router.push("/forgot-password" as never)}><Text style={{ color: colors.purple, textAlign: "center", fontWeight: "700" }}>Forgot your password?</Text></Pressable>
      <Text style={{ color: colors.muted, textAlign: "center" }}>New here? <Text onPress={() => router.push("/register")} style={link}>Create an account</Text></Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}
