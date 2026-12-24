export type IdentityMode = "anonymous" | "pseudonymous" | "personal";
export type ProfileVisibility = "public" | "members" | "private";

export interface Profile {
  userId: string;
  identityMode: IdentityMode;
  username: string | null;
  displayName: string | null;
  photoUrl: string | null;
  bio: string | null;
  interests: string[];
  supportTopics: string[];
  visibility: ProfileVisibility;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileInput {
  identityMode: IdentityMode;
  username?: string | null;
  displayName?: string | null;
  photoUrl?: string | null;
  bio?: string | null;
  interests?: string[];
  supportTopics?: string[];
  visibility?: ProfileVisibility;
}

export interface PublicProfile {
  identityMode: IdentityMode;
  username: string | null;
  displayName: string | null;
  photoUrl: string | null;
  bio: string | null;
  interests: string[];
  supportTopics: string[];
}

export interface PostIdentitySnapshot {
  postId: string;
  authorId: string;
  mode: IdentityMode;
  publicLabel: string;
  publicPhotoUrl: string | null;
  createdAt: string;
}

const RESERVED_USERNAMES = new Set(["anonymous", "admin", "moderator", "support", "system", "thevulnerable"]);

export function validateUsername(value: string): string {
  const username = value.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    throw new Error("Username must be 3–24 characters using letters, numbers, or underscores.");
  }
  if (RESERVED_USERNAMES.has(username)) throw new Error("That username is reserved.");
  return username;
}

function cleanOptional(value: string | null | undefined, max: number, label: string): string | null {
  if (value == null) return null;
  const cleaned = value.trim();
  if (cleaned.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return cleaned || null;
}

export function validateProfileInput(input: ProfileInput): ProfileInput {
  if (!["anonymous", "pseudonymous", "personal"].includes(input.identityMode)) {
    throw new Error("Choose a valid identity mode.");
  }
  const username = input.username ? validateUsername(input.username) : null;
  if (input.identityMode === "pseudonymous" && !username) {
    throw new Error("A username is required for pseudonymous identity.");
  }
  const visibility = input.visibility ?? "public";
  if (!["public", "members", "private"].includes(visibility)) throw new Error("Invalid profile visibility.");
  const interests = (input.interests ?? []).map(x => x.trim()).filter(Boolean);
  const supportTopics = (input.supportTopics ?? []).map(x => x.trim()).filter(Boolean);
  if (interests.some(x => x.length > 40) || interests.length > 12) throw new Error("Use up to 12 interests, each 40 characters or fewer.");
  if (supportTopics.some(x => x.length > 40) || supportTopics.length > 12) throw new Error("Use up to 12 support topics, each 40 characters or fewer.");
  return {
    identityMode: input.identityMode,
    username,
    displayName: cleanOptional(input.displayName, 50, "Display name"),
    photoUrl: cleanOptional(input.photoUrl, 2048, "Photo URL"),
    bio: cleanOptional(input.bio, 240, "Bio"),
    interests,
    supportTopics,
    visibility
  };
}

/** Project only explicitly public fields. Never serialize account email, legal name, or internal user ID. */
export function toPublicProfile(profile: Profile, viewer: { userId?: string; isMember?: boolean }): PublicProfile | null {
  // Public preview is never an owner-only read. Match the database RPC.
  if (profile.visibility === "private") return null;
  if (profile.visibility === "members" && !viewer.userId && !viewer.isMember) return null;
  if (profile.identityMode === "anonymous") {
    return { identityMode: "anonymous", username: null, displayName: null, photoUrl: null, bio: null, interests: [], supportTopics: [] };
  }
  return {
    identityMode: profile.identityMode,
    username: profile.identityMode === "pseudonymous" ? profile.username : null,
    displayName: profile.identityMode === "personal" ? profile.displayName : null,
    // Private storage paths contain the account ID. Public delivery is disabled until a trusted endpoint exists.
    photoUrl: null,
    bio: profile.bio,
    interests: [...profile.interests],
    supportTopics: [...profile.supportTopics]
  };
}

/** Snapshot the identity selected for one post. Later profile edits cannot rewrite this value. */
export function createPostIdentitySnapshot(profile: Profile, postId: string, selectedMode: IdentityMode, now = new Date().toISOString()): PostIdentitySnapshot {
  if (!["anonymous", "pseudonymous", "personal"].includes(selectedMode)) throw new Error("Choose a valid identity mode.");
  let publicLabel = "Anonymous";
  const publicPhotoUrl: string | null = null;
  if (selectedMode === "pseudonymous") {
    if (!profile.username) throw new Error("Set a username before posting pseudonymously.");
    publicLabel = profile.username;
  }
  if (selectedMode === "personal") {
    // Display name is optional; never force a legal name just to use personal mode.
    publicLabel = profile.displayName?.trim() || "Community member";
  }
  return { postId, authorId: profile.userId, mode: selectedMode, publicLabel, publicPhotoUrl, createdAt: now };
}
