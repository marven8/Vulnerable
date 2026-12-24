import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { supabase } from "../src/supabase";
import type { PublicProfile } from "../src/profile-identity";
import { colors, spacing } from "../src/theme";

export default function ProfilePreviewScreen() {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const client = supabase;
    if (!client) { setLoading(false); return; }
    void (async () => {
      try {
        const { data: auth, error: authError } = await client.auth.getUser();
        if (authError || !auth.user) throw new Error("Sign-in required");
        const { data, error } = await client.rpc("get_public_profile", { target_user_id: auth.user.id });
        if (error) throw error;
        if (active) setProfile(data as PublicProfile | null);
      } catch {
        if (active) setFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    const {data: listener} = client.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") {
        active = false;
        setProfile(null);
        setLoading(false);
      }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  if (loading) return <ActivityIndicator color={colors.purple} />;
  if (failed) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>Could not load your profile preview. Sign in and check your connection.</Text></View>;
  if (!profile) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>This profile is hidden by its visibility setting, or has not been created.</Text></View>;
  return <View style={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.muted, fontSize: 12 }}>PUBLIC PROFILE PREVIEW</Text>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>{profile.displayName ?? profile.username ?? (profile.identityMode === "personal" ? "Community member" : "Anonymous")}</Text>
    {profile.bio ? <Text style={{ color: colors.dark, lineHeight: 22 }}>{profile.bio}</Text> : null}
    {profile.interests.length ? <Text style={{ color: colors.dark }}>Interests: {profile.interests.join(", ")}</Text> : null}
    {profile.supportTopics.length ? <Text style={{ color: colors.dark }}>Support topics: {profile.supportTopics.join(", ")}</Text> : null}
    <Text style={{ color: colors.dark }}>Identity: {profile.identityMode}</Text>
    <Text style={{ color: colors.dark }}>Account email and journal entries are excluded. Public photo delivery is not connected yet.</Text>
  </View>;
}
