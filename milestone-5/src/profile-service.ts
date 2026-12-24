import {
  createPostIdentitySnapshot,
  validateProfileInput,
  type IdentityMode,
  type PostIdentitySnapshot,
  type UserProfile,
} from "./profile-identity";

export interface ProfileRepository {
  findByUserId(userId: string): Promise<UserProfile | null>;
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

  async updateOwnProfile(authenticatedUserId: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    // The caller cannot choose which account is updated; identity comes from the auth session.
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
