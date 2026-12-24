import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Null until configured; never embed a service-role key in the mobile app. */
export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: Platform.OS === "web"
        ? { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        : {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false,
            storage: {
              getItem: (key) => SecureStore.getItemAsync(key),
              setItem: (key, value) => SecureStore.setItemAsync(key, value),
              removeItem: (key) => SecureStore.deleteItemAsync(key)
            }
          }
    })
  : null;
