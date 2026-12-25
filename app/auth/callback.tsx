import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "../../src/supabase";
import { useAuth } from "../../src/auth-context";
import { colors, spacing } from "../../src/theme";

export default function AuthCallbackScreen() {
  const { code, type } = useLocalSearchParams<{ code?: string; type?: string }>();
  const { setRecoveryMode } = useAuth();
  const handled = useRef(false);
  const [message, setMessage] = useState("Verifying your email…");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (handled.current) return;
    // Wait for Expo Router to hydrate the deep-link query parameters before
    // consuming this callback; otherwise an initial empty render can lose it.
    if (typeof code !== "string" || !code.trim()) {
      setMessage("Waiting for the security code…");
      const timeout = setTimeout(() => {
        setMessage("This link does not contain a verification code. Request a new link and open it on this device.");
        setFailed(true);
      }, 5000);
      return () => clearTimeout(timeout);
    }
    handled.current = true;
    setFailed(false);
    let active = true;

    const completeVerification = async () => {
      if (!supabase) {
        if (active) {
          setMessage("The app is not connected to its authentication service.");
          setFailed(true);
        }
        return;
      }
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!active) return;
      if (error) {
        setMessage("We couldn't verify this link. It may have expired or already been used. Request a new verification email and try again.");
        setFailed(true);
        return;
      }
      if (type === "recovery") setRecoveryMode(true);
      router.replace(type === "recovery" ? "/reset-password" : "/(tabs)");
    };

    void completeVerification().catch(() => {
      if (active) {
        setMessage("We couldn't complete verification. Check your connection and try the link again.");
        setFailed(true);
      }
    });

    return () => { active = false; };
  }, [code, type, setRecoveryMode]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.xl, justifyContent: "center", alignItems: "center", gap: spacing.lg }}>
      {!failed ? <ActivityIndicator color={colors.purple} size="large" /> : null}
      <Text accessibilityRole="header" style={{ color: colors.dark, fontSize: 24, fontWeight: "800", textAlign: "center" }}>
        {failed ? "Verification needs attention" : "Confirming your email"}
      </Text>
      <Text accessibilityRole="alert" style={{ color: colors.muted, fontSize: 16, lineHeight: 24, textAlign: "center" }}>{message}</Text>
      {failed ? (
        <Pressable onPress={() => router.replace("/register")} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center", width: "100%" }}>
          <Text style={{ color: colors.white, fontWeight: "800" }}>Return to registration</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
