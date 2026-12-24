export type IdentityMode = "ANONYMOUS" | "PSEUDONYMOUS" | "PERSONAL";

export interface ProfileVisibility {
  profile: boolean;
  displayName: boolean;
  photo: boolean;
  bio: boolean;
  interests: boolean;
  supportTopics: boolean;
}

export interface UserProfile {
  userId: string;
  identityMode: IdentityMode;
  username: string | null;
  displayName: string | null;
  photoUrl: string | null;
  bio: string | null;
  interests: string[];
  supportTopics: string[];
  visibility: ProfileVisibility;
}

export interface PublicProfile {
  identityMode: IdentityMode;
  displayName: string;
  username?: string;
  photoUrl?: string;
  bio?: string;
  interests?: string[];
  supportTopics?: string[];
}

export interface PostIdentitySnapshot {
  mode: IdentityMode;
  displayName: string;
  username: string | null;
  photoUrl: string | null;
  capturedAt: string;
}

export const DEFAULT_VISIBILITY: ProfileVisibility = {
  profile: false,
  displayName: false,
  photo: false,
  bio: false,
  interests: false,
  supportTopics: false,
};

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,24}$/;
const RESERVED_USERNAMES = new Set(["anonymous", "admin", "moderator", "support", "system"]);

export function validateUsername(username: string): string {
  const normalized = username.trim().replace(/^@/, "").toLowerCase();
  if (!USERNAME_PATTERN.test(normalized)) {
    throw new Error("Username must be 3–24 characters using letters, numbers, or underscores.");
  }
  if (RESERVED_USERNAMES.has(normalized)) throw new Error("That username is reserved.");
  return normalized;
}

export function validateProfileInput(input: Partial<UserProfile>): void {
  if (input.username !== undefined && input.username !== null) validateUsername(input.username);
  if (input.displayName != null && input.displayName.length > 60) throw new Error("Display name is too long.");
  if (input.bio != null && input.bio.length > 240) throw new Error("Biography must be 240 characters or fewer.");
  if (input.interests && input.interests.length > 20) throw new Error("Too many interests.");
  if (input.supportTopics && input.supportTopics.length > 20) throw new Error("Too many support topics.");
  if (input.identityMode === "PSEUDONYMOUS" && !input.username) {
    throw new Error("A username is required for pseudonymous identity.");
  }
}

export function createPostIdentitySnapshot(
  mode: IdentityMode,
  profile: UserProfile,
  now: () => Date = () => new Date(),
): PostIdentitySnapshot {
  if (mode === "ANONYMOUS") {
    return { mode, displayName: "Anonymous", username: null, photoUrl: null, capturedAt: now().toISOString() };
  }
  if (mode === "PSEUDONYMOUS") {
    if (!profile.username) throw new Error("A username is required for pseudonymous identity.");
    return { mode, displayName: profile.username, username: profile.username, photoUrl: null, capturedAt: now().toISOString() };
  }
  return {
    mode,
    displayName: profile.displayName?.trim() || profile.username || "Community member",
    username: null,
    photoUrl: profile.visibility.photo ? profile.photoUrl : null,
    capturedAt: now().toISOString(),
  };
}

/** Produces a strict public projection. Never returns userId, email, or journal data. */
export function toPublicProfile(profile: UserProfile): PublicProfile | null {
  if (!profile.visibility.profile || profile.identityMode === "ANONYMOUS") return null;
  if (profile.identityMode === "PSEUDONYMOUS") {
    return { identityMode: profile.identityMode, displayName: profile.username ?? "Community member", username: profile.username ?? undefined };
  }
  const result: PublicProfile = {
    identityMode: profile.identityMode,
    displayName: profile.visibility.displayName ? (profile.displayName ?? "Community member") : "Community member",
  };
  if (profile.visibility.photo && profile.photoUrl) result.photoUrl = profile.photoUrl;
  if (profile.visibility.bio && profile.bio) result.bio = profile.bio;
  if (profile.visibility.interests && profile.interests.length) result.interests = [...profile.interests];
  if (profile.visibility.supportTopics && profile.supportTopics.length) result.supportTopics = [...profile.supportTopics];
  return result;
}
