import test from "node:test";
import assert from "node:assert/strict";
import { createPostIdentitySnapshot, Profile, toPublicProfile, validateProfileInput, validateUsername } from "../src/profile-identity";
import { ProfileRepository, ProfileService } from "../src/profile-service";

const base: Profile = {
  userId: "user-1", identityMode: "personal", username: "river_1", displayName: "River",
  photoUrl: "https://cdn.example.test/avatar.jpg", bio: "Here to listen", interests: ["art"],
  supportTopics: ["relationships"], visibility: "public", createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z"
};

test("supports all three identity modes and requires pseudonymous username", () => {
  for (const identityMode of ["anonymous", "pseudonymous", "personal"] as const) {
    const input = validateProfileInput({ identityMode, username: "river_1" });
    assert.equal(input.identityMode, identityMode);
  }
  assert.throws(() => validateProfileInput({ identityMode: "pseudonymous" }), /username is required/i);
});

test("validates and normalizes usernames", () => {
  assert.equal(validateUsername(" River_One "), "river_one");
  assert.throws(() => validateUsername("ab"), /3–24/);
  assert.throws(() => validateUsername("admin"), /reserved/);
});

test("anonymous public profile never leaks personal or pseudonymous fields", () => {
  const result = toPublicProfile({ ...base, identityMode: "anonymous" }, { isMember: true });
  assert.deepEqual(result, { identityMode: "anonymous", username: null, displayName: null, photoUrl: null, bio: null, interests: [], supportTopics: [] });
});

test("visibility is enforced in profile projection", () => {
  assert.equal(toPublicProfile({ ...base, visibility: "private" }, { isMember: true }), null);
  assert.equal(toPublicProfile({ ...base, visibility: "members" }, {}), null);
  assert.equal(toPublicProfile({ ...base, visibility: "members" }, { isMember: true })?.username, null);
  assert.equal(toPublicProfile({ ...base, visibility: "members" }, { userId: "user-1" })?.displayName, "River");
});

test("post identity snapshots do not change when the account profile changes", () => {
  const snapshot = createPostIdentitySnapshot(base, "post-1", "personal", "2026-12-24T10:00:00.000Z");
  const later = { ...base, displayName: "New Name", identityMode: "anonymous" as const };
  assert.equal(snapshot.publicLabel, "River");
  assert.equal(createPostIdentitySnapshot(later, "post-2", "anonymous").publicLabel, "Anonymous");
  assert.equal(snapshot.publicLabel, "River");
});

test("personal post identity works without an optional display name", () => {
  const snapshot = createPostIdentitySnapshot({ ...base, displayName: null }, "post-2", "personal");
  assert.equal(snapshot.publicLabel, "Community member");
});

test("service scopes reads and writes to authenticated subject", async () => {
  const rows = new Map<string, Profile>();
  const repo: ProfileRepository = {
    getByUserId: async id => rows.get(id) ?? null,
    insert: async p => { rows.set(p.userId, p); return p; },
    update: async (id, patch) => { const old = rows.get(id); if (!old) throw new Error("not found"); const next = { ...old, ...patch, updatedAt: "2026-12-24T10:00:00.000Z" } as Profile; rows.set(id, next); return next; },
    savePostIdentity: async () => {}
  };
  const service = new ProfileService(repo, () => new Date("2026-12-24T10:00:00.000Z"));
  await assert.rejects(() => service.getOwnProfile(""), /authentication/i);
  const created = await service.createOwnProfile("user-a", { identityMode: "pseudonymous", username: "user_a" });
  assert.equal(created.userId, "user-a");
  await assert.rejects(() => service.createOwnProfile("user-a", { identityMode: "anonymous" }), /already exists/i);
});

test("profile service rejects arbitrary or another user's photo URLs", async () => {
  const rows = new Map<string, Profile>();
  const repo: ProfileRepository = {
    getByUserId: async id => rows.get(id) ?? null,
    insert: async p => { rows.set(p.userId, p); return p; },
    update: async (id, patch) => { const old = rows.get(id); if (!old) throw new Error("not found"); const next = { ...old, ...patch } as Profile; rows.set(id, next); return next; },
    savePostIdentity: async () => {}
  };
  const service = new ProfileService(repo);
  await assert.rejects(() => service.createOwnProfile("user-a", {
    identityMode: "personal", photoUrl: "https://evil.example/avatar.jpg"
  }), /private profile folder/i);
  await assert.rejects(() => service.createOwnProfile("user-a", {
    identityMode: "personal", photoUrl: "user-b/123.jpg"
  }), /private profile folder/i);
});

test("public projection hides private profiles even from owners and never leaks storage paths", () => {
  assert.equal(toPublicProfile({ ...base, visibility: "private" }, { userId: base.userId }), null);
  const projection = toPublicProfile({ ...base, photoUrl: "user-1/123.jpg" }, {});
  assert.equal(projection?.photoUrl, null);
  assert.equal(Object.prototype.hasOwnProperty.call(projection, "userId"), false);
  assert.equal(JSON.stringify(projection).includes("user-1"), false);
  assert.equal(toPublicProfile({ ...base, visibility: "members" }, { userId: "user-2" })?.displayName, "River");
  assert.equal(createPostIdentitySnapshot(base, "post-3", "personal").publicPhotoUrl, null);
});
