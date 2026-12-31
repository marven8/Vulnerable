import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { supabase } from "../src/supabase";
import {DemoProfilePreview} from "../src/demo/profile";
import { useAuth } from "../src/auth-context";
import type { PublicProfile } from "../src/profile-identity";
import { colors, spacing } from "../src/theme";

export default function ProfilePreviewScreen() {
  const { user, loading: authLoading, demoActive ,demoAccountId}=useAuth();
  const userId = user?.id;
  const [preview, setPreview] = useState<{ userId: string; profile: PublicProfile | null; failed: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    setPreview(null);
    const client = supabase;
    if (!client || !userId) return;
    void (async () => {
      try {
        const { data, error } = await client.auth.getUser();
        if (error || data.user?.id !== userId) throw new Error("Account changed");
        const { data: projection, error: projectionError } = await client.rpc("get_public_profile", { target_user_id: userId });
        if (projectionError) throw projectionError;
        if (active) setPreview({ userId, profile: projection as PublicProfile | null, failed: false });
      } catch {
        if (active) setPreview({ userId, profile: null, failed: true });
      }
    })();
    return () => { active = false; };
  }, [userId]);
  if(demoActive)return <DemoProfilePreview key={demoAccountId??"practice"}/>;
  if (authLoading || (supabase && userId && preview?.userId !== userId)) return <ActivityIndicator color={colors.purple} />;
  if (!userId || !supabase) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>Sign in to preview your public profile.</Text></View>;
  if (preview?.failed) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>Could not load your preview. Check your connection and reopen this screen.</Text></View>;
  const profile = preview?.profile;
  if (!profile) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>This profile is hidden by its visibility setting, or has not been created.</Text></View>;
  return <View style={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.muted, fontSize: 12 }}>PUBLIC PROFILE PREVIEW</Text>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>{profile.displayName ?? profile.username ?? (profile.identityMode === "personal" ? "Community member" : "Anonymous")}</Text>
    {profile.bio ? <Text style={{ color: colors.dark, lineHeight: 22 }}>{profile.bio}</Text> : null}
    {profile.interests.length ? <Text style={{ color: colors.muted }}>Interests: {profile.interests.join(", ")}</Text> : null}
    {profile.supportTopics.length ? <Text style={{ color: colors.muted }}>Support topics: {profile.supportTopics.join(", ")}</Text> : null}
    <Text style={{ color: colors.muted }}>Identity: {profile.identityMode}</Text>
    {profile.identityMode === "personal" ? <Text style={{ color: colors.muted }}>Public photo delivery is not enabled yet. Uploaded photos remain private.</Text> : null}
    <Text style={{ color: colors.muted }}>Only the information shown here is intended for members permitted by your visibility setting. Account email and journal entries are excluded.</Text>
  </View>;
}
