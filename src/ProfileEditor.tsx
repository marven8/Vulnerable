import { ProviderLinks } from "./ProviderLinks";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { supabase } from "./supabase";
import { SupabaseProfileRepository } from "./profile-repository";
import { ProfileService } from "./profile-service";
import { pickAndUploadProfilePhoto, removeProfilePhoto } from "./profile-photo";
import type { IdentityMode, Profile, ProfileVisibility } from "./profile-identity";
import { IdentityModePicker } from "./IdentityModePicker";
import { colors, spacing, radius } from "./theme";
import { requireMatchingProfileSession, replacedPhotoPath } from "./profile-screen-safety";

const field = { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 12, color: colors.dark } as const;
const label = { color: colors.dark, fontWeight: "700" as const, marginBottom: 6 };
const service = supabase ? new ProfileService(new SupabaseProfileRepository(supabase)) : null;

/** Mount with key={userId}. No editor state survives an account change. */
export function ProfileEditor({ userId, accountSecurityAction }: { userId: string; accountSecurityAction?: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mode, setMode] = useState<IdentityMode>("anonymous");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [interests, setInterests] = useState("");
  const [supportTopics, setSupportTopics] = useState("");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<ProfileVisibility>("private");
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notice,setNotice] = useState("");
  const mounted = useRef(false);
  const operation = useRef(false);
  const stagedPhotos = useRef(new Set<string>());

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true); setLoadFailed(false);
    void (async () => {
      try {
        if (!supabase || !service) throw new Error("Connection required");
        const {data: auth, error} = await supabase.auth.getUser();
        if (error) throw error;
        requireMatchingProfileSession(userId, auth.user?.id);
        const found = await service.getOwnProfile(userId);
        if (!active) return;
        setProfile(found);
        setMode(found?.identityMode ?? "anonymous");
        setUsername(found?.username ?? "");
        setDisplayName(found?.displayName ?? "");
        setBio(found?.bio ?? "");
        setInterests(found?.interests.join(", ") ?? "");
        setSupportTopics(found?.supportTopics.join(", ") ?? "");
        setPhotoPath(found?.photoUrl ?? null);
        setVisibility(found?.visibility ?? "private");
      } catch {
        if (active) setLoadFailed(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {active = false;};
  }, [userId, reload]);

  const verifySession = async () => {
    if (!supabase) throw new Error("Connection required");
    const {data, error} = await supabase.auth.getUser();
    if (error) throw error;
    return requireMatchingProfileSession(userId, data.user?.id);
  };

  const choosePhoto = async () => {
    if (!supabase || operation.current) return;
    operation.current = true;
    setPhotoBusy(true);setNotice("");
    try {
      await verifySession();
      if (!mounted.current) return;
      const path = await pickAndUploadProfilePhoto(supabase, userId);
      if (path && mounted.current) {
        await verifySession();
        if (!mounted.current) return;
        stagedPhotos.current.add(path);
        setPhotoPath(path);
      }
    } catch { if (mounted.current) setNotice("Photo not added. Check your connection and account, or try a different image."); }
    finally { operation.current = false; if (mounted.current) setPhotoBusy(false); }
  };

  // Stage removal; don't delete the currently saved photo before the row is updated.
  const clearPhoto = () => { if (!operation.current) setPhotoPath(null); };

  const save = async () => {
    if (!supabase || !service || operation.current) return;
    operation.current = true;
    setSaving(true);setNotice("");
    try {
      const owner = await verifySession();
      if (!mounted.current) return;
      const input = {
        identityMode: mode, username: username || null, displayName: displayName || null,
        bio: bio || null, photoUrl: photoPath,
        interests: interests.split(",").map(x => x.trim()).filter(Boolean),
        supportTopics: supportTopics.split(",").map(x => x.trim()).filter(Boolean),
        visibility
      };
      const saved = profile ? await service.updateOwnProfile(owner, input) : await service.createOwnProfile(owner, input);
      if (!mounted.current) return;
      setProfile(saved);
      setPhotoPath(saved.photoUrl);
      const oldPath = replacedPhotoPath(profile?.photoUrl, saved.photoUrl);
      const cleanup = new Set(stagedPhotos.current);
      if (oldPath) cleanup.add(oldPath);
      if (saved.photoUrl) cleanup.delete(saved.photoUrl);
      stagedPhotos.current = cleanup;
      let cleanupFailed = false;
      for (const path of cleanup) {
        try {
          await verifySession();
          if (!mounted.current) return;
          await removeProfilePhoto(supabase, path);
          stagedPhotos.current.delete(path);
        } catch { cleanupFailed = true; }
      }
      if (mounted.current) setNotice(cleanupFailed ? "Profile saved, but some unused private photos could not be cleaned up. You can retry by saving again." : "Profile saved.");
    } catch (e: unknown) {
      if (mounted.current) setNotice("Could not save profile. "+(e instanceof Error ? e.message : "Please try again."));
    } finally { operation.current = false; if (mounted.current) setSaving(false); }
  };

  const signOut = async () => {
    if (!supabase || operation.current) return;
    operation.current = true; setSigningOut(true);
    try {
      await verifySession();
      if (!mounted.current) return;
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      // Successful sign-out deliberately navigates home even if the auth event
      // already unmounted the account-specific editor.
      router.replace("/");
    } catch { if (mounted.current) setNotice("Could not sign out. Please check your connection and try again."); }
    finally { operation.current = false; if (mounted.current) setSigningOut(false); }
  };

  if (loading) return <View style={{flex: 1, justifyContent: "center"}}><ActivityIndicator color={colors.purple} /></View>;
  if (loadFailed) return <View style={{flex: 1, padding: spacing.xl, justifyContent: "center", gap: spacing.md}}>
    <Text style={label}>Could not load your profile</Text>
    <Text style={{color: colors.dark}}>Check your connection before editing personal information.</Text>
    <Pressable accessibilityRole="button" onPress={() => setReload(n => n+1)}><Text style={label}>Try again</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={signOut}><Text style={label}>Sign out</Text></Pressable>
  </View>;
  return <ScrollView style={{backgroundColor: colors.background}} contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
    <Pressable onPress={signOut} disabled={signingOut || saving || photoBusy} accessibilityRole="button" style={{ alignSelf: "flex-end", padding: spacing.sm }}><Text style={{ color: colors.dark, fontWeight: "700" }}>{signingOut ? "Signing out…" : "Sign out"}</Text></Pressable>
    <View style={{backgroundColor: colors.white, borderRadius: radius.large, borderColor: colors.border, borderWidth: 1, padding: spacing.xl, gap: spacing.sm}}>
      <Text accessibilityRole="header" style={{color: colors.dark, fontSize: 29, fontWeight: "700"}}>Your profile</Text>
      <Text style={{ color: colors.dark, lineHeight: 22 }}>Your account, preferences, privacy, and support options. You never need to use your legal name to participate.</Text>
    </View>
    <Text accessibilityRole="header" style={{...label, fontSize: 19}}>Personal information</Text>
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
      <Pressable onPress={choosePhoto} disabled={photoBusy || saving} style={{ padding: spacing.md, borderRadius: 12, backgroundColor: colors.lavender }}>
        <Text style={{ color: colors.dark, fontWeight: "700" }}>{photoBusy ? "Adding photo…" : photoPath ? "Replace profile photo" : "Choose profile photo"}</Text>
      </Pressable>
      {photoPath ? <Pressable accessibilityRole="button" onPress={clearPhoto} disabled={photoBusy || saving}><Text style={{ color: colors.danger }}>Remove current photo</Text></Pressable> : null}
      <Text style={{ color: colors.muted, fontSize: 12 }}>Private storage, JPG/PNG/WebP, maximum 5 MB. Public photo delivery is not connected. Changes take effect when you save.</Text>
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
      {(["public", "members", "private"] as const).map(v => <Pressable key={v} accessibilityRole="radio" accessibilityState={{checked: visibility === v}} aria-checked={visibility === v} onPress={() => setVisibility(v)} style={{ padding: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: visibility === v ? colors.purple : colors.border, backgroundColor: colors.white }}>
        <Text style={{ color: colors.dark, fontWeight: "700" }}>{visibility === v ? "● " : "○ "}{v === "public" ? "Public" : v === "members" ? "Members only" : "Private"}</Text>
      </Pressable>)}
    </View>

    {notice!==""&&<Text accessibilityRole="alert" style={{color:colors.dark}}>{notice}</Text>}
    <Pressable accessibilityRole="button" onPress={save} disabled={saving || photoBusy || signingOut} style={{backgroundColor: colors.purple, borderRadius: 14, padding: 16, alignItems: "center", opacity: saving ? 0.6 : 1}}>
      <Text style={{color: colors.white, fontWeight: "800"}}>{saving ? "Saving…" : profile ? "Save changes" : "Create profile"}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push("/profile-preview")} style={{padding: spacing.md, alignItems: "center"}}><Text style={label}>Preview saved public profile</Text></Pressable>
    <Text accessibilityRole="header" style={{...label, fontSize: 19}}>Privacy and safety</Text>
    <Text style={{color: colors.dark, lineHeight: 20}}>Anonymous means your public post label is Anonymous; the service may still associate activity with your account. Journal entries are not included in your public profile.</Text>
    <Pressable accessibilityRole="link" onPress={() => router.push("/privacy")} style={{padding: spacing.md, backgroundColor: colors.white, borderRadius: radius.medium}}><Text style={label}>Read the privacy notice</Text></Pressable>
    {accountSecurityAction && <Pressable accessibilityRole="button" onPress={accountSecurityAction} style={{padding: spacing.md, backgroundColor: colors.white, borderRadius: radius.medium}}><Text style={label}>Account security — request password reset</Text></Pressable>}
    <ProviderLinks key={userId} actor={userId} />
    <Pressable accessibilityRole="button" onPress={() => router.push("/community-settings" as never)} style={{padding: spacing.md, backgroundColor: colors.white, borderRadius: radius.medium}}><Text style={label}>Blocked members, invitations and notifications</Text></Pressable>

  </ScrollView>;
}
