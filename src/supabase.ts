import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { createChunkedStorageAdapter } from "./chunkedSecureStorage";
import { NATIVE_AUTH_OPTIONS } from "./auth-options";
import { installNativePkceCrypto } from "./native-pkce-crypto";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Null until configured; never embed a service-role key in the mobile app. */
if (Platform.OS !== "web" && url && anonKey) installNativePkceCrypto();
export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: Platform.OS === "web"
        ? { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        : {
            ...NATIVE_AUTH_OPTIONS,
            storage: createChunkedStorageAdapter(SecureStore)
          }
    })
  : null;
