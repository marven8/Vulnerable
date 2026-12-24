import { describe, expect, it } from "vitest";
import { toPublicProfile, validateProfileInput, type UserProfile } from "./profile-identity";

const base: UserProfile = {
  userId: "u-1", identityMode: "PERSONAL", username: "river_sky", displayName: "River Sky",
  photoUrl: "https://media.example/avatar.png", bio: "Hello", interests: ["art"], supportTopics: ["grief"],
  visibility: { profile: true, displayName: true, photo: true, bio: true, interests: true, supportTopics: true },
};

describe("profile validation and public projection edge cases", () => {
  it("requires a username for pseudonymous mode", () => {
    expect(() => validateProfileInput({ identityMode: "PSEUDONYMOUS", username: null })).toThrow();
  });
  it("rejects oversized biography and lists", () => {
    expect(() => validateProfileInput({ bio: "x".repeat(241) })).toThrow();
    expect(() => validateProfileInput({ interests: Array(21).fill("topic") })).toThrow();
  });
  it("does not expose profile fields when profile visibility is off", () => {
    expect(toPublicProfile({ ...base, visibility: { ...base.visibility, profile: false } })).toBeNull();
  });
  it("only returns explicitly visible fields", () => {
    const result = toPublicProfile({ ...base, visibility: { ...base.visibility, bio: false, photo: false, interests: false, supportTopics: false } });
    expect(result).not.toHaveProperty("bio");
    expect(result).not.toHaveProperty("photoUrl");
    expect(result).not.toHaveProperty("interests");
    expect(result).not.toHaveProperty("supportTopics");
  });
});
