import React, { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { supabase } from "../src/supabase";
import { SupabaseProfileRepository } from "../src/profile-repository";
import { ProfileService } from "../src/profile-service";
import { toPublicProfile } from "../src/profile-identity";
import type { Profile } from "../src/profile-identity";
import { colors, spacing } from "../src/theme";

export default function ProfilePreviewScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      if (!supabase) { setLoading(false); return; }
      const { data } = await supabase.auth.getUser();
      if (data.user) setProfile(await new ProfileService(new SupabaseProfileRepository(supabase)).getOwnProfile(data.user.id));
      setLoading(false);
    })().catch(() => setLoading(false));
  }, []);
  if (loading) return <ActivityIndicator color={colors.purple} />;
  if (!profile) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>Create a profile and sign in to preview it.</Text></View>;
  const visible = toPublicProfile(profile, {});
  if (!visible) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>This profile is private and is not visible to other members.</Text></View>;
  return <View style={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.muted, fontSize: 12 }}>THIS IS THE PUBLIC PROFILE PREVIEW</Text>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>{visible.displayName ?? visible.username ?? "Anonymous"}</Text>
    {visible.bio ? <Text style={{ color: colors.dark, lineHeight: 22 }}>{visible.bio}</Text> : null}
    <Text style={{ color: colors.muted }}>Identity: {visible.identityMode}</Text>
    <Text style={{ color: colors.muted }}>Only the information shown here is intended for public display. Account email and journal entries are excluded.</Text>
  </View>;
}
