export const REGISTRATION_POLICY_VERSION = "2026-12-24-draft-1";
export const REGISTRATION_REDIRECT_URL = "thevulnerable://auth/callback";

export type RegistrationInput = {
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
};

export type ValidRegistration = {
  email: string;
  password: string;
  termsVersion: string;
};

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (!email) return "Enter your email address.";
  if (email.length > 254) return "Email address is too long.";
  // Practical client-side check; Supabase remains the authority for deliverability.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "Enter a valid email address.";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return "Create a password.";
  if (value.length < 12) return "Use at least 12 characters.";
  if (value.length > 72) return "Use no more than 72 characters.";
  return null;
}

export function validateRegistration(input: RegistrationInput):
  | { ok: true; value: ValidRegistration }
  | { ok: false; errors: Partial<Record<"email" | "password" | "confirmPassword" | "acceptedTerms", string>> } {
  const errors: Partial<Record<"email" | "password" | "confirmPassword" | "acceptedTerms", string>> = {};
  const emailError = validateEmail(input.email);
  const passwordError = validatePassword(input.password);
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (input.confirmPassword !== input.password) errors.confirmPassword = "Passwords do not match.";
  if (!input.acceptedTerms) errors.acceptedTerms = "Please accept the Terms and acknowledge the Privacy Notice.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      email: normalizeEmail(input.email),
      password: input.password,
      termsVersion: REGISTRATION_POLICY_VERSION
    }
  };
}
