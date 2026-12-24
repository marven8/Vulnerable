/** Keep the client and the native code-exchange callback on the same flow. */
export const NATIVE_AUTH_OPTIONS = {
  flowType: "pkce",
  persistSession: true,
  autoRefreshToken: true,
  detectSessionInUrl: false,
} as const;
