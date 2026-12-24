import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../../src/auth-context";
import { IdentityModePicker } from "../../src/IdentityModePicker";
import type { IdentityMode } from "../../src/profile-identity";
import { POST_AUDIENCE_OPTIONS, describePostAudience, type PostAudience } from "../../src/post-audience";
import { getVentPreviewResult, VENT_MAX_LENGTH } from "../../src/recovered-screen-content";
import { colors, spacing, radius } from "../../src/theme";

export default function VentScreen() {
  const {user, loading} = useAuth();
  if (loading) return <View style={styles.content}><Text style={styles.description}>Checking your session…</Text></View>;
  return <VentPreview key={user?.id ?? "guest"} />;
}

function VentPreview() {
  const [body, setBody] = useState("");
  const [postIdentity, setPostIdentity] = useState<IdentityMode>("anonymous");
  const [audience, setAudience] = useState<PostAudience>("limited");
  const handleContinue = () => {
    const result = getVentPreviewResult(body);
    Alert.alert(result.title, result.message);
  };
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Text accessibilityRole="header" style={styles.heading}>Let it out.</Text>
    <Text style={styles.description}>Sometimes putting things into words can help. Share only what you feel comfortable sharing.</Text>
    <Text style={styles.notice}>Nothing is sent to anyone in this preview. Writing is not saved.</Text>
    <View style={styles.card}>
      <Text style={styles.label}>What's on your mind?</Text>
      <TextInput accessibilityLabel="Write your thoughts" value={body} onChangeText={setBody} maxLength={VENT_MAX_LENGTH} multiline textAlignVertical="top" placeholder="Start wherever you are..." placeholderTextColor={colors.muted} style={styles.input} />
      <Text style={styles.counter}>{body.length}/{VENT_MAX_LENGTH} characters</Text>
    </View>
    <View style={{gap: spacing.sm}}>
      <Text style={styles.label}>Identity for this post</Text>
      <Text style={styles.description}>Choose independently of your account default.</Text>
      <IdentityModePicker value={postIdentity} onChange={setPostIdentity} />
    </View>
    <View style={{gap: spacing.sm}}>
      <Text style={styles.label}>Intended audience</Text>
      {POST_AUDIENCE_OPTIONS.map(option => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: audience === option.value }} onPress={() => setAudience(option.value)} style={[styles.option, audience === option.value && styles.selected]}>
        <Text style={styles.label}>{option.label}</Text>
      </Pressable>)}
      <Text style={styles.description}>{describePostAudience(audience)}</Text>
    </View>
    <Pressable accessibilityRole="button" onPress={handleContinue} style={styles.button}><Text style={styles.buttonText}>Continue preview</Text></Pressable>
    <Text style={styles.notice}>No post, identity snapshot or audience invitations are stored until secure community publishing is connected.</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.background},
  content: {padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.md},
  heading: {color: colors.dark, fontSize: 29, fontWeight: "700"},
  description: {color: colors.dark, fontSize: 15, lineHeight: 23},
  notice: {color: colors.dark, fontSize: 12, lineHeight: 18},
  card: {backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: radius.large, padding: spacing.lg, gap: spacing.md},
  label: {color: colors.dark, fontSize: 16, fontWeight: "700"},
  input: {minHeight: 190, color: colors.dark, fontSize: 16, lineHeight: 24, padding: spacing.md, backgroundColor: colors.background, borderRadius: radius.medium},
  counter: {color: colors.dark, fontSize: 12, textAlign: "right"},
  option: {padding: spacing.md, borderWidth: 1, borderRadius: radius.medium, borderColor: colors.border, backgroundColor: colors.white},
  selected: {borderColor: colors.purple, backgroundColor: colors.lavender},
  button: {backgroundColor: colors.purple, borderRadius: radius.medium, padding: spacing.lg, alignItems: "center"},
  buttonText: {color: colors.white, fontSize: 16, fontWeight: "700"},
});
