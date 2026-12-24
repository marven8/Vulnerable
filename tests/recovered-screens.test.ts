import test from "node:test";
import assert from "node:assert/strict";
import { HOME_COPY, EXPLORE_TOPICS, JOURNAL_PROMPTS, VENT_MAX_LENGTH, getVentPreviewResult } from "../src/recovered-screen-content";
import { requireMatchingProfileSession, replacedPhotoPath } from "../src/profile-screen-safety";

test("restores original screen content without claiming unavailable services", () => {
  assert.equal(HOME_COPY.heading, "You don't have to carry it alone.");
  assert.equal(EXPLORE_TOPICS.length, 6);
  assert.ok(JOURNAL_PROMPTS.includes("What is one thing you did well today?"));
  assert.match(HOME_COPY.support, /when those services become available/);
});
test("vent preview rejects empty and oversized writing, never promises publishing", () => {
  for (const body of ["", "   ", "\n"]) assert.equal(getVentPreviewResult(body).title, "Write what is on your mind");
  assert.equal(getVentPreviewResult("a".repeat(VENT_MAX_LENGTH + 1)).title, "Shorten your writing");
  assert.match(getVentPreviewResult("I need support").message, /not been published or saved/);
});
test("profile editor refuses a mismatched or missing authenticated owner", () => {
  assert.equal(requireMatchingProfileSession("owner-a", "owner-a"), "owner-a");
  assert.throws(() => requireMatchingProfileSession("owner-a", "owner-b"), /account changed/);
  assert.throws(() => requireMatchingProfileSession("owner-a", null), /account changed/);
  assert.throws(() => requireMatchingProfileSession("", ""), /account changed/);
});
test("photo cleanup preserves unchanged photo and removes replaced path only after save", () => {
  assert.equal(replacedPhotoPath("owner/old.jpg", "owner/new.jpg"), "owner/old.jpg");
  assert.equal(replacedPhotoPath("owner/old.jpg", null), "owner/old.jpg");
  assert.equal(replacedPhotoPath("owner/old.jpg", "owner/old.jpg"), null);
  assert.equal(replacedPhotoPath(null, "owner/new.jpg"), null);
});

test("both protected screen routes use the session gate and account-keyed profile editor", async () => {
  const {readFileSync} = await import("node:fs");
  const profile = readFileSync("app/(tabs)/profile.tsx", "utf8");
  const journal = readFileSync("app/(tabs)/journal.tsx", "utf8");
  assert.match(profile, /<ProfileEditor key=\{user\.id\} userId=\{user\.id\}/);
  assert.match(profile, /if \(!user\)/);
  assert.match(journal, /if \(!user\)/);
  const vent = readFileSync("app/(tabs)/vent.tsx", "utf8");
  assert.ok(vent.includes('<VentPreview key={user?.id ?? "guest"}'));
  const app = readFileSync("app/_layout.tsx", "utf8");
  assert.match(app, /<AuthProvider>/);
});
