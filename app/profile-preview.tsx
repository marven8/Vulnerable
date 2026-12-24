import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Text, View } from "react-native";
import { supabase } from "../src/supabase";
import type { PublicProfile } from "../src/profile-identity";
import { colors, spacing } from "../src/theme";

export default function ProfilePreviewScreen() {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      if (!supabase) { setLoading(false); return; }
      const { data: auth } = await supabase.auth.getUser();
      if (auth.user) {
        const { data, error } = await supabase.rpc("get_public_profile", { target_user_id: auth.user.id });
        if (error) throw error;
        const projection = data as PublicProfile | null;
        setProfile(projection);
        if (projection?.photoUrl) {
          const { data: signed } = await supabase.storage.from("profile-photos").createSignedUrl(projection.photoUrl, 60);
          setPhotoUrl(signed?.signedUrl ?? null);
        }
      }
      setLoading(false);
    })().catch(() => setLoading(false));
  }, []);
  if (loading) return <ActivityIndicator color={colors.purple} />;
  if (!profile) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>This profile is not visible to the public with its current visibility setting, or it has not been created.</Text></View>;
  return <View style={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.muted, fontSize: 12 }}>THIS IS THE PUBLIC PROFILE PREVIEW</Text>
    {photoUrl ? <Image source={{ uri: photoUrl }} style={{ width: 88, height: 88, borderRadius: 44 }} /> : null}
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>{profile.displayName ?? profile.username ?? "Anonymous"}</Text>
    {profile.bio ? <Text style={{ color: colors.dark, lineHeight: 22 }}>{profile.bio}</Text> : null}
    {profile.interests.length ? <Text style={{ color: colors.muted }}>Interests: {profile.interests.join(", ")}</Text> : null}
    {profile.supportTopics.length ? <Text style={{ color: colors.muted }}>Support topics: {profile.supportTopics.join(", ")}</Text> : null}
    <Text style={{ color: colors.muted }}>Identity: {profile.identityMode}</Text>
    <Text style={{ color: colors.muted }}>Only the information shown here is intended for public display. Account email and journal entries are excluded.</Text>
  </View>;
}
