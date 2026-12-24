import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { supabase } from "../../src/supabase";
import { useAuth } from "../../src/auth-context";
import { SupabaseProfileRepository } from "../../src/profile-repository";
import { ProfileService } from "../../src/profile-service";
import { pickAndUploadProfilePhoto, removeProfilePhoto } from "../../src/profile-photo";
import type { IdentityMode, Profile, ProfileVisibility } from "../../src/profile-identity";
import { IdentityModePicker } from "../../src/IdentityModePicker";
import { colors, spacing } from "../../src/theme";

const field = { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 12, color: colors.dark } as const;
const label = { color: colors.dark, fontWeight: "700" as const, marginBottom: 6 };
const service = supabase ? new ProfileService(new SupabaseProfileRepository(supabase)) : null;

export default function ProfileScreen() {
  const { user: authUser, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mode, setMode] = useState<IdentityMode>("anonymous");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [interests, setInterests] = useState("");
  const [supportTopics, setSupportTopics] = useState("");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<ProfileVisibility>("public");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const authUserId = authUser?.id ?? null;

  useEffect(() => {
    if (authLoading) {
      setLoading(true);
      return;
    }

    let active = true;
    const loadProfile = async () => {
      if (!authUserId) {
        setUserId(null);
        setProfile(null);
        setLoading(false);
        return;
      }
      if (!supabase || !service) {
        setUserId(authUserId);
        setLoading(false);
        return;
      }

      setLoading(true);
      setUserId(authUserId);
      // Clear the previous account's profile immediately when the auth identity
      // changes; never leave one user's fields visible while another loads.
      setProfile(null); setMode("anonymous"); setUsername(""); setDisplayName("");
      setBio(""); setInterests(""); setSupportTopics(""); setPhotoPath(null);
      setVisibility("public");
      try {
        const found = await service.getOwnProfile(authUserId);
        if (!active) return;
        if (found) {
          setProfile(found); setMode(found.identityMode); setUsername(found.username ?? "");
          setDisplayName(found.displayName ?? ""); setBio(found.bio ?? "");
          setInterests(found.interests.join(", ")); setSupportTopics(found.supportTopics.join(", "));
          setPhotoPath(found.photoUrl); setVisibility(found.visibility);
        } else {
          setProfile(null); setMode("anonymous"); setUsername(""); setDisplayName("");
          setBio(""); setInterests(""); setSupportTopics(""); setPhotoPath(null);
          setVisibility("public");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadProfile().catch(e => {
      if (active) Alert.alert("Could not load profile", String(e.message ?? e));
    });
    return () => { active = false; };
  }, [authLoading, authUserId]);

  const choosePhoto = async () => {
    if (!supabase || !userId) { Alert.alert("Sign in required", "Sign in before adding a profile photo."); return; }
    setPhotoBusy(true);
    try {
      const path = await pickAndUploadProfilePhoto(supabase, userId);
      if (path) setPhotoPath(path);
    } catch (e: any) { Alert.alert("Photo not added", e.message ?? "Please try another image."); }
    finally { setPhotoBusy(false); }
  };

  const clearPhoto = async () => {
    const previous = photoPath;
    setPhotoPath(null);
    if (supabase && previous && profile) {
      try { await removeProfilePhoto(supabase, previous); }
      catch (e: any) { setPhotoPath(previous); Alert.alert("Could not remove photo", e.message ?? "Please try again."); }
    }
  };

  const save = async () => {
    if (!supabase || !service) { Alert.alert("Setup needed", "Connect a Supabase project and configure the public app URL and anon key to save profiles."); return; }
    setSaving(true);
    try {
      const { data: auth, error } = await supabase.auth.getUser();
      if (error || !auth.user) throw new Error("Sign in before saving your profile.");
      const input = {
        identityMode: mode, username: username || null, displayName: displayName || null,
        bio: bio || null, photoUrl: photoPath,
        interests: interests.split(",").map(x => x.trim()).filter(Boolean),
        supportTopics: supportTopics.split(",").map(x => x.trim()).filter(Boolean),
        visibility
      };
      const saved = profile ? await service.updateOwnProfile(auth.user.id, input) : await service.createOwnProfile(auth.user.id, input);
      setProfile(saved); setUserId(auth.user.id);
      Alert.alert("Profile saved", "Your profile settings have been updated.");
    } catch (e: any) { Alert.alert("Could not save profile", e.message ?? "Please try again."); }
    finally { setSaving(false); }
  };

  if (authLoading) return <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={colors.purple} /></View>;
  if (!authUser) return <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: "center", gap: spacing.lg }}>
    <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Your profile is private</Text>
    <Text style={{ color: colors.muted, lineHeight: 23 }}>Sign in to create or manage your identity, profile details, and privacy settings. Your registration email is never displayed publicly.</Text>
    <Pressable onPress={() => router.push("/sign-in?returnTo=/(tabs)/profile" as never)} style={{ backgroundColor: colors.purple, padding: spacing.lg, borderRadius: 14, alignItems: "center" }}><Text style={{ color: colors.white, fontWeight: "800" }}>Sign in</Text></Pressable>
    <Pressable onPress={() => router.push("/register")}><Text style={{ color: colors.purple, fontWeight: "700", textAlign: "center" }}>Create an account</Text></Pressable>
  </View>;
  if (loading) return <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={colors.purple} /></View>;
  const signOut = async () => {
    if (!supabase || signingOut) return;
    setSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) Alert.alert("Could not sign out", "Please check your connection and try again.");
      else router.replace("/(tabs)" as never);
    } catch {
      Alert.alert("Could not sign out", "Please check your connection and try again.");
    } finally {
      setSigningOut(false);
    }
  };

  return <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
    <Pressable onPress={signOut} disabled={signingOut} accessibilityRole="button" accessibilityState={{ disabled: signingOut, busy: signingOut }} style={{ alignSelf: "flex-end", padding: spacing.sm, opacity: signingOut ? 0.55 : 1 }}><Text style={{ color: colors.purple, fontWeight: "700" }}>{signingOut ? "Signing out…" : "Sign out"}</Text></Pressable>
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.dark, fontSize: 26, fontWeight: "800" }}>Your identity, your choice</Text>
      <Text style={{ color: colors.muted, lineHeight: 22 }}>You never need to use your legal name to participate. Choose how you want to appear.</Text>
    </View>
    {!supabase ? <View style={{ backgroundColor: colors.sage, padding: spacing.md, borderRadius: 12 }}><Text style={{ color: colors.dark }}>Preview mode: connect Supabase to create and save a private profile.</Text></View> : !userId ? <View style={{ backgroundColor: colors.sage, padding: spacing.md, borderRadius: 12 }}><Text style={{ color: colors.dark }}>Sign in to create or edit your profile. Your registration email is never displayed publicly.</Text></View> : null}
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Default identity</Text>
      <IdentityModePicker value={mode} onChange={setMode} />
    </View>
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Username (for username identity)</Text>
      <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" maxLength={24} placeholder="e.g. river_1" style={field} />
      <Text style={{ color: colors.muted, fontSize: 12 }}>3–24 letters, numbers, or underscores. No legal name required.</Text>
    </View>
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Display name (optional)</Text>
      <TextInput value={displayName} onChangeText={setDisplayName} maxLength={50} placeholder="Name you want people to see" style={field} />
    </View>
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Profile photo (optional)</Text>
      <Pressable onPress={choosePhoto} disabled={photoBusy} style={{ padding: spacing.md, borderRadius: 12, backgroundColor: colors.lavender }}>
        <Text style={{ color: colors.dark, fontWeight: "700" }}>{photoBusy ? "Adding photo…" : photoPath ? "Replace profile photo" : "Choose profile photo"}</Text>
      </Pressable>
      {photoPath ? <Pressable onPress={clearPhoto}><Text style={{ color: colors.danger }}>Remove current photo</Text></Pressable> : null}
      <Text style={{ color: colors.muted, fontSize: 12 }}>Private storage, JPG/PNG/WebP, maximum 5 MB. Only a controlled preview URL should be exposed publicly.</Text>
    </View>
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Short bio (optional)</Text>
      <TextInput value={bio} onChangeText={setBio} maxLength={240} multiline placeholder="A little about what matters to you" style={[field, { minHeight: 90, textAlignVertical: "top" }]} />
      <Text style={{ color: colors.muted, fontSize: 12 }}>{bio.length}/240</Text>
    </View>
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Interests (optional, comma separated)</Text>
      <TextInput value={interests} onChangeText={setInterests} placeholder="Art, music, hiking" style={field} />
    </View>
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Support topics (optional, comma separated)</Text>
      <TextInput value={supportTopics} onChangeText={setSupportTopics} placeholder="Relationships, life changes" style={field} />
    </View>
    <View style={{ gap: spacing.sm }}>
      <Text style={label}>Profile visibility</Text>
      {(["public", "members", "private"] as const).map(v => <Pressable key={v} onPress={() => setVisibility(v)} style={{ padding: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: visibility === v ? colors.purple : colors.border, backgroundColor: colors.white }}>
        <Text style={{ color: colors.dark, fontWeight: "700" }}>{visibility === v ? "● " : "○ "}{v === "public" ? "Public" : v === "members" ? "Members only" : "Private"}</Text>
      </Pressable>)}
    </View>
    <Pressable onPress={save} disabled={saving} style={{ backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center", opacity: saving ? 0.6 : 1 }}>
      <Text style={{ color: colors.white, fontWeight: "800" }}>{saving ? "Saving…" : profile ? "Save changes" : "Create profile"}</Text>
    </Pressable>
    <Pressable onPress={() => router.push("/profile-preview")} style={{ padding: 14, alignItems: "center" }}>
      <Text style={{ color: colors.purple, fontWeight: "700" }}>Preview public profile</Text>
    </Pressable>
    <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18 }}>Privacy note: anonymous means your public post label is Anonymous; it does not mean the service can never associate activity with your account. Journal entries are not included in your public profile.</Text>
  </ScrollView>;
}
