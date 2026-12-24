import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "../../src/supabase";
import { colors, spacing } from "../../src/theme";

export default function AuthCallbackScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const handled = useRef(false);
  const [message, setMessage] = useState("Verifying your email…");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (handled.current) return;

    // Expo Router can briefly render a deep-link route before query params
    // are hydrated. Do not permanently consume the callback until a code
    // is actually present, so the subsequent params update can be handled.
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
      router.replace("/(tabs)");
    };

    void completeVerification().catch(() => {
      if (active) {
        setMessage("We couldn't complete verification. Check your connection and try the link again.");
        setFailed(true);
      }
    });

    return () => { active = false; };
  }, [code]);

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
