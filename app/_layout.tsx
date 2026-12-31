import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { colors } from "../src/theme";
import { AuthProvider } from "../src/auth-context";
import { useEffect } from "react";
import { Platform } from "react-native";

export default function RootLayout() {
  // Safari's expanding bottom toolbar can make the visual viewport shorter
  // than the layout viewport. Keep the app shell inside the visible area.
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const viewport = window.visualViewport;
    const update = () => {
      // Do not fight the browser's accessibility pinch zoom.
      if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
      const height = viewport?.height ?? window.innerHeight;
      if (Number.isFinite(height) && height > 0)
        document.documentElement.style.setProperty("--vulnerable-viewport-height", Math.floor(height) + "px");
    };
    update();
    viewport?.addEventListener("resize", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      document.documentElement.style.removeProperty("--vulnerable-viewport-height");
    };
  }, []);

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.dark, contentStyle: { backgroundColor: colors.background }, ...(Platform.OS==="web"?{animation:"none" as const}:{}) }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="community-post" options={{ title: "Conversation" }} />
        <Stack.Screen name="providers" options={{ title: "Professional support" }} />
        <Stack.Screen name="provider-application" options={{ title: "Provider application" }} />
        <Stack.Screen name="followed-discussions" options={{ title: "Followed discussions" }} />
        <Stack.Screen name="activity" options={{ title: "Activity" }} />
        <Stack.Screen name="support-requests" options={{ title: "Support requests" }} />
        <Stack.Screen name="messages" options={{ title: "Member messages" }} />
        <Stack.Screen name="demo-help" options={{ title: "Demo help" }} />
        <Stack.Screen name="practice-review" options={{ title: "Practice review" }} />
        <Stack.Screen name="staff-review" options={{ title: "Staff review" }} />
        <Stack.Screen name="community-settings" options={{ title: "Community settings" }} />
        <Stack.Screen name="profile-preview" options={{ title: "Public profile preview", presentation: "modal" }} />
        <Stack.Screen name="register" options={{ title: "Create account" }} />
        <Stack.Screen name="sign-in" options={{ title: "Sign in" }} />
        <Stack.Screen name="forgot-password" options={{ title: "Reset password" }} />
        <Stack.Screen name="reset-password" options={{ title: "Choose new password" }} />
        <Stack.Screen name="terms" options={{ title: "Terms of Service" }} />
        <Stack.Screen name="privacy" options={{ title: "Privacy Notice" }} />
        <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
      </Stack>
    </AuthProvider>
  );
}
