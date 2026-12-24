import React, { useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, ScrollView, Switch, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import type { IdentityMode, PublicProfile, UserProfile } from "../src/profile-identity";

export interface ProfileScreenApi {
  getProfile(): Promise<UserProfile>;
  updateProfile(patch: Partial<UserProfile>): Promise<UserProfile>;
  previewProfile(): Promise<PublicProfile | null>;
}

const palette = {
  background: "#F7F3EE", purple: "#8064A8", dark: "#302A35",
  muted: "#77717B", white: "#FFFFFF", border: "#E8E0E9",
};

const modes: { value: IdentityMode; title: string; detail: string }[] = [
  { value: "ANONYMOUS", title: "Anonymous", detail: "Your posts display as Anonymous. Your public profile is hidden." },
  { value: "PSEUDONYMOUS", title: "Username", detail: "Use a chosen username. You do not need to provide a legal name." },
  { value: "PERSONAL", title: "Personal profile", detail: "Optionally show your display name, photo, and profile details." },
];

type Props = { api: ProfileScreenApi };

export default function ProfileIdentityScreen({ api }: Props) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [bio, setBio] = useState("");
  const [interests, setInterests] = useState("");
  const [supportTopics, setSupportTopics] = useState("");
  const [mode, setMode] = useState<IdentityMode>("ANONYMOUS");
  const [preview, setPreview] = useState<PublicProfile | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.getProfile().then(value => {
      if (!active) return;
      setProfile(value);
      setUsername(value.username ?? "");
      setDisplayName(value.displayName ?? "");
      setPhotoUrl(value.photoUrl ?? "");
      setBio(value.bio ?? "");
      setInterests(value.interests.join(", "));
      setSupportTopics(value.supportTopics.join(", "));
      setMode(value.identityMode);
    }).catch(() => Alert.alert("Couldn't load profile", "Please try again."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api]);

  const save = async () => {
    if (!profile || saving) return;
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        identityMode: mode,
        username: username.trim().replace(/^@/, "").toLowerCase() || null,
        displayName: displayName.trim() || null,
        photoUrl: photoUrl.trim() || null,
        bio: bio.trim() || null,
        interests: interests.split(",").map(s => s.trim()).filter(Boolean),
        supportTopics: supportTopics.split(",").map(s => s.trim()).filter(Boolean),
        visibility: profile.visibility,
      });
      setProfile(updated);
      Alert.alert("Saved", "Your profile settings have been updated.");
    } catch (error) {
      Alert.alert("Couldn't save", error instanceof Error ? error.message : "Please check your information and try again.");
    } finally { setSaving(false); }
  };

  const showPreview = async () => {
    try { setPreview(await api.previewProfile()); }
    catch { Alert.alert("Preview unavailable", "Please try again."); }
  };

  if (loading) return <View style={{ flex: 1, justifyContent: "center", backgroundColor: palette.background }}><ActivityIndicator color={palette.purple} /></View>;

  const visibility = profile?.visibility;
  const toggleVisibility = (key: keyof UserProfile["visibility"], value: boolean) => {
    if (!profile) return;
    setProfile({ ...profile, visibility: { ...profile.visibility, [key]: value } });
  };
  const field = (label: string, value: string, setter: (v: string) => void, placeholder: string, multiline = false) => (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ color: palette.dark, fontWeight: "600", marginBottom: 6 }}>{label}</Text>
      <TextInput value={value} onChangeText={setter} placeholder={placeholder} placeholderTextColor={palette.muted}
        multiline={multiline} maxLength={multiline ? 240 : undefined}
        style={{ backgroundColor: palette.white, borderColor: palette.border, borderWidth: 1, borderRadius: 12, padding: 12, color: palette.dark, minHeight: multiline ? 84 : 46, textAlignVertical: multiline ? "top" : "center" }} />
    </View>
  );
  const visibilityRow = (label: string, key: keyof UserProfile["visibility"]) => (
    <View key={key} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10 }}>
      <Text style={{ color: palette.dark, flex: 1 }}>{label}</Text>
      <Switch value={!!visibility?.[key]} onValueChange={value => toggleVisibility(key, value)} trackColor={{ true: palette.purple }} />
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ fontSize: 28, fontWeight: "700", color: palette.dark, marginBottom: 8 }}>Your profile & identity</Text>
      <Text style={{ color: palette.muted, lineHeight: 21, marginBottom: 20 }}>Choose how you appear to the community. You can use the app without sharing your legal name.</Text>

      <Text style={{ fontSize: 18, fontWeight: "700", color: palette.dark, marginBottom: 10 }}>Default identity</Text>
      {modes.map(item => (
        <TouchableOpacity key={item.value} onPress={() => setMode(item.value)}
          accessibilityRole="radio" accessibilityState={{ checked: mode === item.value }}
          style={{ backgroundColor: palette.white, borderWidth: mode === item.value ? 2 : 1, borderColor: mode === item.value ? palette.purple : palette.border, borderRadius: 14, padding: 14, marginBottom: 9 }}>
          <Text style={{ color: palette.dark, fontWeight: "700" }}>{mode === item.value ? "● " : "○ "}{item.title}</Text>
          <Text style={{ color: palette.muted, marginTop: 4, lineHeight: 19 }}>{item.detail}</Text>
        </TouchableOpacity>
      ))}

      {mode !== "ANONYMOUS" && field("Username", username, setUsername, "Choose a username")}
      {mode === "PERSONAL" && <>
        {field("Display name (optional)", displayName, setDisplayName, "Name shown on your profile")}
        {field("Profile photo URL", photoUrl, setPhotoUrl, "Photo URL from approved media storage")}
        {field("Short bio", bio, setBio, "Up to 240 characters", true)}
        {field("Interests", interests, setInterests, "Separate interests with commas")}
        {field("Support topics", supportTopics, setSupportTopics, "Separate topics with commas")}
      </>}

      <Text style={{ fontSize: 18, fontWeight: "700", color: palette.dark, marginTop: 10, marginBottom: 4 }}>Public visibility</Text>
      <Text style={{ color: palette.muted, marginBottom: 8 }}>These settings control the public profile projection. Anonymous mode never publishes a profile.</Text>
      {visibilityRow("Show my profile", "profile")}
      {visibilityRow("Show display name", "displayName")}
      {visibilityRow("Show photo", "photo")}
      {visibilityRow("Show bio", "bio")}
      {visibilityRow("Show interests", "interests")}
      {visibilityRow("Show support topics", "supportTopics")}

      <TouchableOpacity onPress={showPreview} style={{ borderColor: palette.purple, borderWidth: 1, borderRadius: 12, padding: 14, alignItems: "center", marginTop: 16 }}>
        <Text style={{ color: palette.purple, fontWeight: "700" }}>Preview public profile</Text>
      </TouchableOpacity>
      {preview !== undefined && <View style={{ backgroundColor: palette.white, borderRadius: 14, padding: 16, marginTop: 12 }}>
        <Text style={{ color: palette.dark, fontWeight: "700", fontSize: 18 }}>What others can see</Text>
        {preview ? <>
          <Text style={{ color: palette.dark, marginTop: 8 }}>{preview.displayName}</Text>
          {preview.username ? <Text style={{ color: palette.muted }}>@{preview.username}</Text> : null}
          {preview.bio ? <Text style={{ color: palette.dark, marginTop: 8 }}>{preview.bio}</Text> : null}
          {preview.interests?.length ? <Text style={{ color: palette.muted, marginTop: 8 }}>Interests: {preview.interests.join(", ")}</Text> : null}
          {preview.supportTopics?.length ? <Text style={{ color: palette.muted, marginTop: 8 }}>Support topics: {preview.supportTopics.join(", ")}</Text> : null}
        </> : <Text style={{ color: palette.muted, marginTop: 8 }}>Your profile is not publicly visible.</Text>}
      </View>}

      <Text style={{ color: palette.muted, fontSize: 12, lineHeight: 18, marginTop: 18 }}>Your registration email and private journal are never part of your public profile. Anonymous presentation does not mean content is technically untraceable to authorized safety systems.</Text>
      <TouchableOpacity disabled={saving || !profile} onPress={save} style={{ backgroundColor: palette.purple, borderRadius: 12, padding: 16, alignItems: "center", marginTop: 18, opacity: saving ? 0.6 : 1 }}>
        {saving ? <ActivityIndicator color={palette.white} /> : <Text style={{ color: palette.white, fontWeight: "700" }}>Save profile settings</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}
