import test from "node:test";
import assert from "node:assert/strict";
import { normalizeEmail, validateEmail, validatePassword, validateRegistration, REGISTRATION_POLICY_VERSION, REGISTRATION_REDIRECT_URL } from "../src/registration";
import { createChunkedStorageAdapter } from "../src/chunkedSecureStorage";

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

test("chunks large auth sessions below the SecureStore item limit and restores them", async () => {
  const values = new Map<string, string>();
  const store = {
    async getItemAsync(key: string) { return values.get(key) ?? null; },
    async setItemAsync(key: string, value: string) {
      assert.ok(Buffer.byteLength(value, "utf8") <= 2048, "SecureStore item exceeded 2048 bytes");
      values.set(key, value);
    },
    async deleteItemAsync(key: string) { values.delete(key); }
  };
  const adapter = createChunkedStorageAdapter(store);
  const session = JSON.stringify({ access_token: "a".repeat(4200), refresh_token: "r".repeat(900), user: { display_name: "河".repeat(500) } });

  await adapter.setItem("sb-project-auth-token", session);
  assert.equal(await adapter.getItem("sb-project-auth-token"), session);
  assert.ok([...values.keys()].some((key) => key.includes(".__chunk_") && !key.endsWith(".__chunk_manifest")));
});

test("replaces and removes chunked sessions without leaving old chunks", async () => {
  const values = new Map<string, string>();
  const store = {
    async getItemAsync(key: string) { return values.get(key) ?? null; },
    async setItemAsync(key: string, value: string) {
      assert.ok(Buffer.byteLength(value, "utf8") <= 2048);
      values.set(key, value);
    },
    async deleteItemAsync(key: string) { values.delete(key); }
  };
  const adapter = createChunkedStorageAdapter(store);
  await adapter.setItem("auth-key", "x".repeat(5000));
  const oldChunkKeys = [...values.keys()].filter((key) => key.includes(".__chunk_") && !key.endsWith(".__chunk_manifest"));
  assert.ok(oldChunkKeys.length > 1);

  await adapter.setItem("auth-key", "short replacement");
  assert.equal(await adapter.getItem("auth-key"), "short replacement");
  assert.equal([...values.keys()].filter((key) => key.includes(".__chunk_") && !key.endsWith(".__chunk_manifest")).length, 1);

  await adapter.removeItem("auth-key");
  assert.equal(await adapter.getItem("auth-key"), null);
  assert.equal([...values.keys()].filter((key) => key.includes(".__chunk_") && !key.endsWith(".__chunk_manifest")).length, 0);
});
