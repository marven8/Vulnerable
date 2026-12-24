import { describe, expect, it } from "vitest";
import {
  createPostIdentitySnapshot,
  toPublicProfile,
  validateUsername,
  type UserProfile,
} from "../src/profile-identity";

const profile: UserProfile = {
  userId: "private-user-id",
  identityMode: "PERSONAL",
  username: "river_sky",
  displayName: "River Sky",
  photoUrl: "https://cdn.example.test/avatar.png",
  bio: "A short introduction",
  interests: ["art"],
  supportTopics: ["grief"],
  visibility: {
    profile: true, displayName: true, photo: true, bio: true, interests: false, supportTopics: false,
  },
};

describe("Milestone 5 identity rules", () => {
  it("normalizes valid usernames and rejects reserved or malformed names", () => {
    expect(validateUsername(" @River_Sky ")).toBe("river_sky");
    expect(() => validateUsername("ab")).toThrow();
    expect(() => validateUsername("admin")).toThrow();
  });

  it("creates an anonymous snapshot without account identifiers or media", () => {
    const snapshot = createPostIdentitySnapshot("ANONYMOUS", profile, () => new Date("2026-01-01T00:00:00.000Z"));
    expect(snapshot).toEqual({
      mode: "ANONYMOUS", displayName: "Anonymous", username: null, photoUrl: null,
      capturedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(JSON.stringify(snapshot)).not.toContain(profile.userId);
  });

  it("uses the selected pseudonym even when account default is personal", () => {
    expect(createPostIdentitySnapshot("PSEUDONYMOUS", profile).displayName).toBe("river_sky");
  });

  it("honors field-level public visibility and never emits private account identifiers", () => {
    const result = toPublicProfile(profile);
    expect(result?.displayName).toBe("River Sky");
    expect(result?.photoUrl).toBe(profile.photoUrl);
    expect(result).not.toHaveProperty("userId");
    expect(result).not.toHaveProperty("email");
    expect(result).not.toHaveProperty("supportTopics");
  });

  it("does not expose a profile configured as anonymous or hidden", () => {
    expect(toPublicProfile({ ...profile, identityMode: "ANONYMOUS" })).toBeNull();
    expect(toPublicProfile({ ...profile, visibility: { ...profile.visibility, profile: false } })).toBeNull();
  });

  it("snapshots remain unchanged when account profile changes later", () => {
    const historical = createPostIdentitySnapshot("PERSONAL", profile);
    const changed = { ...profile, displayName: "New Name", identityMode: "ANONYMOUS" as const };
    expect(historical.displayName).toBe("River Sky");
    expect(createPostIdentitySnapshot("ANONYMOUS", changed).displayName).toBe("Anonymous");
    expect(historical.displayName).not.toBe("Anonymous");
  });
});
