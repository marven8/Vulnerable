import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEmail, validateEmail, validatePassword, validateRegistration, REGISTRATION_POLICY_VERSION, REGISTRATION_REDIRECT_URL } from "../src/registration";

test("normalizes email addresses", () => {
  assert.equal(normalizeEmail("  River@Example.COM "), "river@example.com");
});

test("rejects malformed email addresses", () => {
  for (const email of ["", "plain-address", "missing@domain", "two@@example.com", "has space@example.com"]) {
    assert.ok(validateEmail(email), `expected rejection for ${email}`);
  }
  assert.equal(validateEmail("river@example.com"), null);
});

test("requires a long password without arbitrary character-composition rules", () => {
  assert.match(validatePassword("short") ?? "", /12 characters/);
  assert.equal(validatePassword("correct horse battery staple"), null);
  assert.match(validatePassword("x".repeat(73)) ?? "", /72 characters/);
});

test("requires matching passwords and explicit policy consent", () => {
  const base = { email: "River@Example.com", password: "correct horse battery staple", confirmPassword: "correct horse battery staple", acceptedTerms: true };
  const valid = validateRegistration(base);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.email, "river@example.com");
    assert.equal(valid.value.termsVersion, REGISTRATION_POLICY_VERSION);
  }
  const mismatch = validateRegistration({ ...base, confirmPassword: "different password" });
  assert.equal(mismatch.ok, false);
  if (!mismatch.ok) assert.match(mismatch.errors.confirmPassword ?? "", /do not match/);
  const noConsent = validateRegistration({ ...base, acceptedTerms: false });
  assert.equal(noConsent.ok, false);
  if (!noConsent.ok) assert.ok(noConsent.errors.acceptedTerms);
});

test("uses the registered native deep link for email verification", () => {
  assert.equal(REGISTRATION_REDIRECT_URL, "thevulnerable://auth/callback");
});
