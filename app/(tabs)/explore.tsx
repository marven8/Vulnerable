import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, spacing, radius, typography } from "../../src/theme";

const topics = ["Life changes", "Relationships", "Family", "Work and goals", "Emotional support", "Personal growth"];

export default function ExploreScreen() {
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.heading}>Explore</Text>
    <Text style={styles.description}>Find conversations and perspectives from people who understand that life can be complicated.</Text>
    <Text accessibilityRole="header" style={styles.sectionTitle}>Explore topics</Text>
    {topics.map(topic => <View key={topic} style={styles.topic}>
      <Text style={styles.topicText}>{topic}</Text>
    </View>)}
    <Text style={styles.notice}>Community posts will appear here when the secure community service is connected. This preview does not contain live member posts.</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.md },
  heading: { color: colors.dark, fontSize: typography.heading, fontWeight: "700" },
  description: { color: colors.dark, fontSize: typography.body, lineHeight: 23 },
  sectionTitle: { color: colors.dark, fontSize: typography.subtitle, fontWeight: "700", marginTop: spacing.lg },
  topic: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: radius.medium, padding: spacing.lg },
  topicText: { color: colors.dark, fontSize: typography.body, fontWeight: "600" },
  notice: { color: colors.dark, fontSize: typography.small, lineHeight: 18, marginTop: spacing.lg },
});
