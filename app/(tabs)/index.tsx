import { withFocusedWebTab } from "../../src/focused-web-tab";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { HomeShortcuts } from "../../src/HomeShortcuts";
import { GentleCheckIn } from "../../src/GentleCheckIn";
import { HOME_COPY } from "../../src/recovered-screen-content";
import { colors, spacing, radius } from "../../src/theme";
import {supabase} from "../../src/supabase";
import { useAuth } from "../../src/auth-context";

function HomeScreen() {
  const { user, loading, demoActive, exitDemo, enterDemo } = useAuth();
  return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.heading}>{HOME_COPY.heading}</Text>
    <Text style={styles.description}>{HOME_COPY.description}</Text>
    <View style={[styles.card, {backgroundColor: colors.lavender}]}>
      <Text style={styles.cardTitle}>A gentle check-in</Text>
      <Text style={styles.description}>{HOME_COPY.checkIn}</Text>
      {!loading&&(demoActive||user)&&<GentleCheckIn key={demoActive?"practice":user?.id} demo={demoActive}/>}
    </View>
    <View style={[styles.card, {backgroundColor: colors.sage}]}>
      <Text style={styles.cardTitle}>You are not alone</Text>
      <Text style={styles.description}>{demoActive?"Try fictional community conversations and professional support discovery.":user?"Explore conversations and professional support categories when you are ready. You choose how you appear.":HOME_COPY.support}</Text>
      <Text style={styles.description}>You can participate anonymously or using a chosen identity.</Text>
    </View>
    {demoActive && <View style={styles.card}><Text style={styles.cardTitle}>Demo mode</Text><Text style={styles.description}>Use fictional information only. No live account is connected. Demo content resets on exit or reload.</Text><Pressable accessibilityRole="button" onPress={exitDemo}><Text style={styles.linkText}>Exit demo</Text></Pressable></View>}
    {!loading && !user && !demoActive && <>
    {!supabase&&<Pressable accessibilityRole="button" onPress={enterDemo} style={styles.button}><Text style={styles.buttonText}>Try interactive demo</Text></Pressable>}
    <Pressable accessibilityRole="button" onPress={() => router.push("/register")} style={styles.button}><Text style={styles.buttonText}>Create your account</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={() => router.push("/sign-in")} style={styles.link}><Text style={styles.linkText}>Already have an account? Sign in</Text></Pressable></>}
    {(demoActive||user)&&<Pressable accessibilityRole="button" onPress={()=>router.push("/messages")} style={styles.button}><Text style={styles.buttonText}>Member messages</Text></Pressable>}
    {(demoActive||user)&&<Pressable accessibilityRole="button" onPress={()=>router.push("/activity")} style={styles.button}><Text style={styles.buttonText}>Activity and notifications</Text></Pressable>}
    <HomeShortcuts />
    <Text accessibilityRole="header" style={styles.cardTitle}>A reminder</Text>
    <Text style={styles.description}>{HOME_COPY.reminder}</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.background},
  content: {width:"100%",maxWidth:760,alignSelf:"center",padding: spacing.xl, paddingBottom: spacing.xxl, gap: spacing.lg},
  heading: {color: colors.dark, fontSize: 29, fontWeight: "700", lineHeight: 36},
  description: {color: colors.dark, fontSize: 16, lineHeight: 24},
  card: {borderRadius: radius.large, padding: spacing.xl, gap: spacing.sm},
  cardTitle: {color: colors.dark, fontSize: 19, fontWeight: "700"},
  button: {backgroundColor: colors.purple, padding: spacing.lg, borderRadius: radius.medium, alignItems: "center"},
  buttonText: {color: colors.white, fontWeight: "800", fontSize: 16},
  link: {padding: spacing.md, alignItems: "center"},
  linkText: {color: colors.dark, fontWeight: "700"},
});

export default withFocusedWebTab(HomeScreen);
