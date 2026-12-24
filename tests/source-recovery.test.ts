import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NATIVE_AUTH_OPTIONS } from "../src/auth-options";
import { POST_AUDIENCE_OPTIONS, describePostAudience } from "../src/post-audience";
import { theme, typography } from "../src/theme";

test("retains the original theme and cream startup configuration", () => {
  const config = JSON.parse(readFileSync("app.json", "utf8")).expo;
  assert.equal(config.splash.backgroundColor, theme.colors.background);
  assert.equal(config.scheme, "thevulnerable");
  assert.equal(typography.heading, 27);
  assert.equal(theme.typography, typography);
});

test("retains one router entry, the original five tabs and working shortcut destinations", () => {
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(pkg.main, "expo-router/entry");
  const tabs = readFileSync("app/(tabs)/_layout.tsx", "utf8");
  assert.deepEqual([...tabs.matchAll(/<Tabs.Screen name="([^"]+)"/g)].map(m => m[1]), ["index","explore","vent","journal","profile"]);
  const shortcuts = readFileSync("src/HomeShortcuts.tsx", "utf8");
  for (const tab of ["explore","vent","journal","profile"]) {
    assert.ok(shortcuts.includes('"/(tabs)/' + tab + '"'));
    assert.ok(readFileSync("app/(tabs)/" + tab + ".tsx", "utf8"));
  }
});

test("audience choices preserve separate community and limited previews", () => {
  assert.deepEqual(POST_AUDIENCE_OPTIONS.map(option => option.value), ["community", "limited"]);
  assert.match(describePostAudience("limited"), /explicitly approved/);
  assert.match(describePostAudience("community"), /public visitors/);
});

test("native Supabase registration requests a SHA-256 PKCE challenge and persists its verifier", async () => {
  const storage = new Map<string, string>();
  let signupBody: Record<string, unknown> | undefined;
  const client = createClient("https://example.supabase.co", "fixture-anon-key", {
    auth: { ...NATIVE_AUTH_OPTIONS, autoRefreshToken: false, storage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key, value) => { storage.set(key, value); },
      removeItem: key => { storage.delete(key); },
    }},
    global: { fetch: async (input, init) => {
      if (String(input).includes("/signup")) signupBody = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({user: {id: "fixture", aud: "authenticated"}, session: null}), {status: 200, headers: {"Content-Type": "application/json"}});
    }},
  });
  await client.auth.signUp({email: "fixture@example.com", password: "example-password-123", options: {emailRedirectTo: "thevulnerable://auth/callback"}});
  assert.equal(signupBody?.code_challenge_method, "s256");
  const key = [...storage.keys()].find(k => k.endsWith("-code-verifier"));
  assert.ok(key);
  const verifier = JSON.parse(storage.get(key!)!);
  assert.equal(typeof verifier, "string");
  assert.equal(signupBody?.code_challenge, createHash("sha256").update(verifier).digest("base64url"));
});
