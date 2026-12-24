import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Text, View } from "react-native";
import { supabase } from "../src/supabase";
import { SupabaseProfileRepository } from "../src/profile-repository";
import { ProfileService } from "../src/profile-service";
import { toPublicProfile } from "../src/profile-identity";
import type { Profile } from "../src/profile-identity";
import { colors, spacing } from "../src/theme";

export default function ProfilePreviewScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      if (!supabase) { setLoading(false); return; }
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const found = await new ProfileService(new SupabaseProfileRepository(supabase)).getOwnProfile(data.user.id);
        setProfile(found);
        if (found?.photoUrl && found.identityMode === "personal" && found.visibility !== "private") {
          const { data: signed } = await supabase.storage.from("profile-photos").createSignedUrl(found.photoUrl, 60);
          setPhotoUrl(signed?.signedUrl ?? null);
        }
      }
      setLoading(false);
    })().catch(() => setLoading(false));
  }, []);
  if (loading) return <ActivityIndicator color={colors.purple} />;
  if (!profile) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>Create a profile and sign in to preview it.</Text></View>;
  const visible = toPublicProfile(profile, {});
  if (!visible) return <View style={{ padding: spacing.lg }}><Text style={{ color: colors.dark }}>This profile is not visible to the public with its current visibility setting.</Text></View>;
  return <View style={{ padding: spacing.lg, gap: spacing.md }}>
    <Text style={{ color: colors.muted, fontSize: 12 }}>THIS IS THE PUBLIC PROFILE PREVIEW</Text>
    {photoUrl ? <Image source={{ uri: photoUrl }} style={{ width: 88, height: 88, borderRadius: 44 }} /> : null}
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>{visible.displayName ?? visible.username ?? "Anonymous"}</Text>
    {visible.bio ? <Text style={{ color: colors.dark, lineHeight: 22 }}>{visible.bio}</Text> : null}
    {visible.interests.length ? <Text style={{ color: colors.muted }}>Interests: {visible.interests.join(", ")}</Text> : null}
    {visible.supportTopics.length ? <Text style={{ color: colors.muted }}>Support topics: {visible.supportTopics.join(", ")}</Text> : null}
    <Text style={{ color: colors.muted }}>Identity: {visible.identityMode}</Text>
    <Text style={{ color: colors.muted }}>Only the information shown here is intended for public display. Account email and journal entries are excluded.</Text>
  </View>;
}
