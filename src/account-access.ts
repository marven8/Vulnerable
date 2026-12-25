export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 72;
export const RECOVERY_REDIRECT_URL = "thevulnerable://auth/callback?type=recovery";

export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  if (password.length > PASSWORD_MAX_LENGTH) return `Use no more than ${PASSWORD_MAX_LENGTH} characters.`;
  if (password !== confirmation) return "Passwords do not match.";
  return null;
}

const ALLOWED_RETURN_PATHS = new Set(["/(tabs)", "/(tabs)/profile", "/(tabs)/journal", "/provider-application"]);

export function safeReturnPath(value: unknown): string {
  return typeof value === "string" && ALLOWED_RETURN_PATHS.has(value) ? value : "/(tabs)";
}
