import { Tabs } from "expo-router";
import { colors } from "../../src/theme";

export default function TabLayout() {
  return <Tabs screenOptions={{
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.dark,
    tabBarActiveTintColor: colors.purple,
    tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border },
    sceneStyle: { backgroundColor: colors.background }
  }}>
    <Tabs.Screen name="index" options={{ title: "Home" }} />
    <Tabs.Screen name="explore" options={{ title: "Explore" }} />
    <Tabs.Screen name="vent" options={{ title: "Vent" }} />
    <Tabs.Screen name="journal" options={{ title: "Journal" }} />
    <Tabs.Screen name="profile" options={{ title: "Profile" }} />
  </Tabs>;
}
