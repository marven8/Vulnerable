import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, spacing, radius } from "./theme";
import { JOURNAL_PROMPTS } from "./recovered-screen-content";

export function JournalPreview() {
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.heading}>Your journal</Text>
    <Text style={styles.description}>A private space for your thoughts, feelings, reflections, and personal growth.</Text>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.cardTitle}>A moment to reflect</Text>
      <Text style={styles.description}>You don't have to have everything figured out. Start with whatever is on your mind.</Text>
    </View>
    <Text accessibilityRole="header" style={styles.cardTitle}>Reflection prompts</Text>
    {JOURNAL_PROMPTS.map(prompt => <View key={prompt} style={styles.prompt}><Text style={styles.description}>{prompt}</Text></View>)}
    <Text style={styles.notice}>Journal entry creation is not enabled in this preview. The planned journal will encrypt entries on your device before upload. Encryption, storage and key recovery have not yet been implemented. Do not enter sensitive reflections here.</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.background},
  content: {padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.md},
  heading: {color: colors.dark, fontSize: 29, fontWeight: "700"},
  description: {color: colors.dark, fontSize: 15, lineHeight: 23},
  card: {backgroundColor: colors.lavender, borderRadius: radius.large, padding: spacing.xl, gap: spacing.sm, marginVertical: spacing.md},
  cardTitle: {color: colors.dark, fontSize: 19, fontWeight: "700"},
  prompt: {backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: radius.medium, padding: spacing.lg},
  notice: {color: colors.dark, fontSize: 12, lineHeight: 18, marginTop: spacing.md},
});
