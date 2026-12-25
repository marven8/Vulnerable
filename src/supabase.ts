import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { createChunkedStorageAdapter } from "./chunkedSecureStorage";
import { NATIVE_AUTH_OPTIONS } from "./auth-options";
import { installNativePkceCrypto } from "./native-pkce-crypto";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
// The public demonstration build must never talk to a real backend, even if its hosting project has credentials.
const demoOnly = process.env.EXPO_PUBLIC_DEMO_ONLY === "1";

/** Null until configured; never embed a service-role key in the mobile app. */
if (!demoOnly && Platform.OS !== "web" && url && anonKey) installNativePkceCrypto();
export const supabase = !demoOnly && url && anonKey
  ? createClient(url, anonKey, {
      auth: Platform.OS === "web"
        ? { ...NATIVE_AUTH_OPTIONS }
        : {
            ...NATIVE_AUTH_OPTIONS,
            storage: createChunkedStorageAdapter(SecureStore)
          }
    })
  : null;
