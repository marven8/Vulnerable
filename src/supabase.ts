import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Null until configured; never embed a service-role key in the mobile app. */
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
