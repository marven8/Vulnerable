import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { colors, spacing, radius } from "./theme";

const shortcuts = [
  { label: "Explore conversations", path: "/(tabs)/explore" },
  { label: "Share what is on your mind", path: "/(tabs)/vent" },
  { label: "Open your journal", path: "/(tabs)/journal" },
  { label: "Manage your profile", path: "/(tabs)/profile" },
] as const;

export function HomeShortcuts() {
  return <View style={{ gap: spacing.sm }}>
    {shortcuts.map(({label, path}) => <Pressable key={path} accessibilityRole="button" onPress={() => router.push(path)} style={styles.shortcut}>
      <Text style={{color: colors.dark, fontWeight: "700"}}>{label}</Text>
    </Pressable>)}
  </View>;
}
const styles = StyleSheet.create({
  shortcut: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.medium, padding: spacing.lg, minHeight: 44 }
});
