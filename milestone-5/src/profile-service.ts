import {
  createPostIdentitySnapshot,
  DEFAULT_VISIBILITY,
  validateProfileInput,
  type IdentityMode,
  type PostIdentitySnapshot,
  type UserProfile,
} from "./profile-identity";

export interface ProfileRepository {
  findByUserId(userId: string): Promise<UserProfile | null>;
  createForUser(profile: UserProfile): Promise<UserProfile>;
  updateByUserId(userId: string, patch: Partial<UserProfile>): Promise<UserProfile>;
}

export interface PostRepository {
  saveIdentitySnapshot(postId: string, ownerUserId: string, snapshot: PostIdentitySnapshot): Promise<void>;
}

export class ProfileService {
  constructor(private readonly profiles: ProfileRepository, private readonly posts: PostRepository) {}

  async getOwnProfile(authenticatedUserId: string): Promise<UserProfile> {
    const profile = await this.profiles.findByUserId(authenticatedUserId);
    if (!profile) throw new Error("PROFILE_NOT_FOUND");
    return profile;
  }

  async createOwnProfile(authenticatedUserId: string, input: Partial<UserProfile> = {}): Promise<UserProfile> {
    const existing = await this.profiles.findByUserId(authenticatedUserId);
    if (existing) throw new Error("PROFILE_ALREADY_EXISTS");
    const profile: UserProfile = {
      userId: authenticatedUserId,
      identityMode: input.identityMode ?? "ANONYMOUS",
      username: input.username ?? null,
      displayName: input.displayName ?? null,
      photoUrl: input.photoUrl ?? null,
      bio: input.bio ?? null,
      interests: input.interests ?? [],
      supportTopics: input.supportTopics ?? [],
      visibility: input.visibility ?? { ...DEFAULT_VISIBILITY },
    };
    validateProfileInput(profile);
    if (profile.username) profile.username = profile.username.trim().replace(/^@/, "").toLowerCase();
    return this.profiles.createForUser(profile);
  }

  async updateOwnProfile(authenticatedUserId: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    const safePatch = { ...patch };
    delete safePatch.userId;
    const current = await this.getOwnProfile(authenticatedUserId);
    const merged = { ...current, ...safePatch };
    validateProfileInput(merged);
    if (safePatch.username) safePatch.username = safePatch.username.trim().replace(/^@/, "").toLowerCase();
    return this.profiles.updateByUserId(authenticatedUserId, safePatch);
  }

  async capturePostIdentity(
    authenticatedUserId: string,
    postId: string,
    selectedMode: IdentityMode,
  ): Promise<PostIdentitySnapshot> {
    const profile = await this.getOwnProfile(authenticatedUserId);
    const snapshot = createPostIdentitySnapshot(selectedMode, profile);
    await this.posts.saveIdentitySnapshot(postId, authenticatedUserId, snapshot);
    return snapshot;
  }
}
