import test from "node:test";
import assert from "node:assert/strict";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, RECOVERY_REDIRECT_URL, safeReturnPath, validateNewPassword } from "../src/account-access";

test("enforces the password policy on password reset", () => {
  assert.equal(PASSWORD_MIN_LENGTH, 12);
  assert.equal(PASSWORD_MAX_LENGTH, 72);
  assert.match(validateNewPassword("short", "short") ?? "", /12 characters/);
  assert.match(validateNewPassword("a".repeat(73), "a".repeat(73)) ?? "", /72 characters/);
  assert.match(validateNewPassword("long enough password", "different password") ?? "", /do not match/);
  assert.equal(validateNewPassword("correct horse battery staple", "correct horse battery staple"), null);
});

test("password recovery uses the native callback with an explicit recovery type", () => {
  assert.equal(RECOVERY_REDIRECT_URL, "thevulnerable://auth/callback?type=recovery");
});

test("post-auth redirects are restricted to known local destinations", () => {
  assert.equal(safeReturnPath("/(tabs)"), "/(tabs)");
  assert.equal(safeReturnPath("/(tabs)/profile"), "/(tabs)/profile");
  assert.equal(safeReturnPath("/(tabs)/journal"), "/(tabs)/journal");
  assert.equal(safeReturnPath("https://attacker.example"), "/(tabs)");
  assert.equal(safeReturnPath("//attacker.example"), "/(tabs)");
  assert.equal(safeReturnPath("/admin"), "/(tabs)");
  assert.equal(safeReturnPath(undefined), "/(tabs)");
});
