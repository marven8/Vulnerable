import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { supabase } from "../src/supabase";
import { useAuth } from "../src/auth-context";
import { validateNewPassword } from "../src/account-access";
import { colors, spacing } from "../src/theme";
import {useDemo} from "../src/demo/context";
import {DEMO_RESET_PASSWORD} from "../src/demo/domain";
import {Button,Message,Screen,s} from "../src/demo/ui";

export default function ResetPasswordScreen() {
 return supabase?<ConnectedReset/>:<PracticeReset/>;
}
function PracticeReset(){
 const {state,dispatch}=useDemo(),[password,setPassword]=useState(""),[confirmation,setConfirmation]=useState(""),[error,setError]=useState("");
 if(state.practiceReset==="completed")return <Screen title="Practice password updated" warning="Simulation completed. No account password was changed or retained."><Text style={s.body}>The provided practice sign-in details are still valid. Real recovery requires an authenticated email link.</Text><Button title="Back to sign in" onPress={()=>router.replace("/sign-in")} primary/></Screen>;
 if(state.practiceReset!=="opened")return <Screen title="Reset link required" warning="No real email or password is sent in demo mode."><Text style={s.body}>Request a fictional reset link before starting this practice session.</Text><Button title="Request a reset link" onPress={()=>router.replace("/forgot-password")}/></Screen>;
 return <Screen title="Choose a practice password" warning="Fictional practice only. Use the supplied sample password. Never enter a real password.">
 <Text style={s.body}>Practice the same minimum length and confirmation steps as real account recovery.</Text>
 <TextInput accessibilityLabel="New practice password" secureTextEntry autoComplete="off" value={password} onChangeText={setPassword} style={s.input}/>
 <TextInput accessibilityLabel="Confirm practice password" secureTextEntry autoComplete="off" value={confirmation} onChangeText={setConfirmation} style={s.input}/>
 <Button title="Fill sample reset password" onPress={()=>{setPassword(DEMO_RESET_PASSWORD);setConfirmation(DEMO_RESET_PASSWORD);setError("");}}/>
 <Button title="Simulate password update" primary onPress={()=>{const validation=validateNewPassword(password,confirmation);if(validation){setError(validation);return;}if(password!==DEMO_RESET_PASSWORD){setError("Use the supplied fictional sample password.");return;}setPassword("");setConfirmation("");setError("");dispatch({kind:"practiceResetFinish"});}}/>
 <Message text={error}/></Screen>;
}
function ConnectedReset() {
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
