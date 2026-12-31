import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {DEMO_EMAIL,DEMO_PASSWORD,demoCredentialsValid} from "../src/demo/domain";
import { useAuth } from "../src/auth-context";
import {useDemo} from "../src/demo/context";
import { supabase } from "../src/supabase";
import { colors, spacing } from "../src/theme";
import { REGISTRATION_POLICY_VERSION, validateRegistration } from "../src/registration";

import { currentAuthRedirect } from "../src/auth-redirect";

const inputStyle = { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 14, color: colors.dark, fontSize: 16 } as const;
const labelStyle = { color: colors.dark, fontWeight: "700" as const, marginBottom: 7 };
const linkStyle = { color: colors.purple, fontWeight: "700" as const, textDecorationLine: "underline" as const };

export default function RegisterScreen() {
  const { enterDemo } = useAuth();
  const {open,nextEmail,storageNotice,ready,exit}=useDemo();
  const params=useLocalSearchParams<{fresh?:string}>();
  const fresh=!supabase&&params.fresh==="1";
  const [freshReady,setFreshReady]=useState(false);
  useEffect(()=>{
    if(fresh&&ready&&!freshReady){exit();setFreshReady(true);}
    if(!fresh&&freshReady)setFreshReady(false);
  },[fresh,ready,exit,freshReady]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [complete, setComplete] = useState(false);

  const submit = async () => {
    if (submittingRef.current) return;
    const result = validateRegistration({ email, password, confirmPassword, acceptedTerms });
    if (!result.ok) { setErrors(result.errors as Record<string, string>); return; }
    setErrors({});
    if (!supabase) {
      if (!demoCredentialsValid(email,password)) { setErrors({form:"For practice, use a fictional @example.test email and the supplied practice password. No real credentials."}); return; }
      const issue=open(email,"register");if(issue){setErrors({form:issue});return;}
      setPassword("");setConfirmPassword("");router.replace("/(tabs)");return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: result.value.email,
        password: result.value.password,
        options: {
          emailRedirectTo: currentAuthRedirect(Platform.OS),
          data: {
            terms_accepted: true,
            terms_version: result.value.termsVersion,
            terms_accepted_at: new Date().toISOString(),
            privacy_notice_acknowledged: true,
            privacy_notice_version: result.value.termsVersion
          }
        }
      });
      if (error) {
        const message = error.message.toLowerCase();
        if (message.includes("rate") || message.includes("too many")) {
          setErrors({ form: "Too many attempts. Please wait a little while and try again." });
        } else if (message.includes("password")) {
          setErrors({ password: "The password was not accepted. Choose a different password that meets the requirements." });
        } else {
          // Avoid confirming whether an email address is already registered.
          setErrors({ form: "We couldn't complete registration with those details. Check your email address and try again, or sign in if you already have an account." });
        }
        return;
      }
      if (data.session) {
        router.replace("/(tabs)");
      } else {
        setComplete(true);
      }
    } catch {
      setErrors({ form: "We couldn't reach the registration service. Check your connection and try again." });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // A shareable fresh-start link drops only the active session, after storage
  // hydration. It does not delete accounts or reopen the remembered account.
  if(fresh&&!freshReady)return <View style={{flex:1,justifyContent:"center",backgroundColor:colors.background}}><ActivityIndicator color={colors.purple}/></View>;
  if (complete) return <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.xl, justifyContent: "center", gap: spacing.lg }}>
    <Text style={{ color: colors.dark, fontSize: 28, fontWeight: "800" }}>Check your email</Text>
    <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 24 }}>If registration was accepted, a verification link will be sent to {email.trim().toLowerCase()}. Open that link on this device and in the same browser or app that requested it. It should bring you back to The Vulnerable to finish verifying your email.</Text>
    <Pressable onPress={() => router.replace("/")} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "800" }}>Return to The Vulnerable</Text></Pressable>
  </View>;

  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ width:"100%", maxWidth:560, alignSelf:"center", padding: spacing.lg, gap: spacing.lg }}>
      <Pressable onPress={() => fresh?router.replace("/(tabs)"):router.back()}><Text style={{ color: colors.purple, fontWeight: "700" }}>← Back</Text></Pressable>
      {!supabase && <View style={{ padding: spacing.md, backgroundColor: colors.lavender, borderRadius: 12, gap: 10 }}>
        <Text style={{ color: colors.dark }}>{fresh?"Start a fresh demo profile. Your previous session is signed out, and any saved fictional accounts remain on this browser.":"Create a fictional account saved on this browser. Use the supplied practice details, never real credentials."}</Text>
        <Text style={{color:colors.dark,fontWeight:"700"}}>Suggested new email: {nextEmail}</Text>
        <Text style={{color:colors.dark,fontWeight:"700"}}>Practice password: {DEMO_PASSWORD}</Text>
        <Text style={{color:colors.dark}}>You can sign out and return to any saved practice account.</Text>
        <Pressable accessibilityRole="button" onPress={()=>{setEmail(nextEmail);setPassword(DEMO_PASSWORD);setConfirmPassword(DEMO_PASSWORD);setErrors({});}}><Text style={{color:colors.white,fontWeight:"800",backgroundColor:colors.purple,padding:14,borderRadius:12,textAlign:"center"}}>Fill practice account details</Text></Pressable>
        {!!storageNotice&&<Text accessibilityRole="alert" style={{color:colors.danger}}>{storageNotice}</Text>}
        {!fresh&&<Pressable accessibilityRole="button" onPress={() => { enterDemo(); router.replace("/(tabs)"); }}><Text style={{ color: colors.dark, fontWeight: "800" }}>Skip to interactive demo</Text></Pressable>}
      </View>}
      <View style={{ gap: 7 }}>
        <Text style={{ color: colors.dark, fontSize: 30, fontWeight: "800" }}>Create your account</Text>
        <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 23 }}>Start with an email address. You can choose how you appear to the community later.</Text>
      </View>
      <View style={{ gap: 7 }}>
        <Text style={labelStyle}>Email address</Text>
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType={supabase?"emailAddress":"none"} autoComplete={supabase?"email":"off"} accessibilityLabel="Email address" placeholder={supabase?"you@example.com":nextEmail} style={inputStyle} />
        {errors.email ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{errors.email}</Text> : null}
      </View>
      <View style={{ gap: 7 }}>
        <Text style={labelStyle}>Password</Text>
        <TextInput value={password} onChangeText={setPassword} secureTextEntry={!showPassword} textContentType={supabase?"newPassword":"none"} autoComplete={supabase?"new-password":"off"} accessibilityLabel="Password" placeholder={supabase?"At least 12 characters":DEMO_PASSWORD} style={inputStyle} />
        <Text style={{ color: colors.muted, fontSize: 12 }}>Use at least 12 characters. A longer passphrase is a good choice.</Text>
        {errors.password ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{errors.password}</Text> : null}
      </View>
      <View style={{ gap: 7 }}>
        <Text style={labelStyle}>Confirm password</Text>
        <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showPassword} textContentType={supabase?"newPassword":"none"} autoComplete={supabase?"new-password":"off"} accessibilityLabel="Confirm password" placeholder={supabase?"Enter your password again":DEMO_PASSWORD} style={inputStyle} />
        {errors.confirmPassword ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{errors.confirmPassword}</Text> : null}
        <Pressable onPress={() => setShowPassword(v => !v)} accessibilityRole="button"><Text style={linkStyle}>{showPassword ? "Hide passwords" : "Show passwords"}</Text></Pressable>
      </View>
      <Pressable onPress={() => setAcceptedTerms(v => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: acceptedTerms }} aria-checked={acceptedTerms} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, padding: spacing.md, backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: acceptedTerms ? colors.purple : colors.border }}>
        <Text style={{ color: colors.purple, fontSize: 20, fontWeight: "800" }}>{acceptedTerms ? "☑" : "□"}</Text>
        <Text style={{ color: colors.dark, flex: 1, lineHeight: 22 }}>I agree to the Terms of Service and acknowledge the Privacy Notice.</Text>
      </Pressable>
      <View style={{flexDirection: "row", flexWrap: "wrap", gap: spacing.lg}}>
        <Pressable accessibilityRole="link" onPress={() => router.push("/terms")}><Text style={linkStyle}>Read Terms of Service</Text></Pressable>
        <Pressable accessibilityRole="link" onPress={() => router.push("/privacy")}><Text style={linkStyle}>Read Privacy Notice</Text></Pressable>
      </View>
      {errors.acceptedTerms ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{errors.acceptedTerms}</Text> : null}
      {errors.form ? <View accessibilityRole="alert" style={{ backgroundColor: "#F8E8E8", padding: spacing.md, borderRadius: 12 }}><Text style={{ color: colors.danger, lineHeight: 21 }}>{errors.form}</Text></View> : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Submit registration" onPress={submit} disabled={submitting} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 17, alignItems: "center", opacity: submitting ? 0.65 : 1 }}>
        {submitting ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontWeight: "800", fontSize: 16 }}>Create account</Text>}
      </Pressable>
      <Text style={{ color: colors.muted, textAlign: "center" }}>Already have an account? <Text style={linkStyle} onPress={() => router.push("/sign-in" as never)}>Sign in</Text></Text>
      <Text style={{ color: colors.muted, fontSize: 11, lineHeight: 17 }}>Policy text version: {REGISTRATION_POLICY_VERSION}. These policy pages are implementation drafts and require owner/legal review before public launch.</Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}

