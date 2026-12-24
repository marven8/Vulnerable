import { createPostIdentitySnapshot, Profile, ProfileInput, PostIdentitySnapshot, validateProfileInput } from "./profile-identity";

export interface ProfileRepository {
  getByUserId(userId: string): Promise<Profile | null>;
  insert(profile: Profile): Promise<Profile>;
  update(userId: string, patch: ProfileInput): Promise<Profile>;
  savePostIdentity(snapshot: PostIdentitySnapshot): Promise<void>;
}

/** The caller must supply the authenticated subject from a verified session, never a client-supplied owner ID. */
export class ProfileService {
  constructor(private readonly repository: ProfileRepository, private readonly clock: () => Date = () => new Date()) {}

  async getOwnProfile(authenticatedUserId: string): Promise<Profile | null> {
    this.requireUser(authenticatedUserId);
    return this.repository.getByUserId(authenticatedUserId);
  }

  async createOwnProfile(authenticatedUserId: string, input: ProfileInput): Promise<Profile> {
    this.requireUser(authenticatedUserId);
    if (await this.repository.getByUserId(authenticatedUserId)) throw new Error("Profile already exists.");
    const clean = validateProfileInput(input);
    this.assertOwnedPhotoPath(authenticatedUserId, clean.photoUrl);
    const now = this.clock().toISOString();
    return this.repository.insert({
      userId: authenticatedUserId, identityMode: clean.identityMode,
      username: clean.username ?? null, displayName: clean.displayName ?? null,
      photoUrl: clean.photoUrl ?? null, bio: clean.bio ?? null,
      interests: clean.interests ?? [], supportTopics: clean.supportTopics ?? [],
      visibility: clean.visibility ?? "public", createdAt: now, updatedAt: now
    });
  }

  async updateOwnProfile(authenticatedUserId: string, input: ProfileInput): Promise<Profile> {
    this.requireUser(authenticatedUserId);
    const clean = validateProfileInput(input);
    this.assertOwnedPhotoPath(authenticatedUserId, clean.photoUrl);
    return this.repository.update(authenticatedUserId, clean);
  }

  async snapshotPostIdentity(authenticatedUserId: string, postId: string, selectedMode: "anonymous" | "pseudonymous" | "personal"): Promise<PostIdentitySnapshot> {
    this.requireUser(authenticatedUserId);
    if (!postId || !postId.trim()) throw new Error("A post ID is required.");
    const profile = await this.repository.getByUserId(authenticatedUserId);
    if (!profile) throw new Error("Create a profile before selecting a post identity.");
    const snapshot = createPostIdentitySnapshot(profile, postId, selectedMode, this.clock().toISOString());
    await this.repository.savePostIdentity(snapshot);
    return snapshot;
  }

  private assertOwnedPhotoPath(userId: string, path: string | null | undefined): void {
    if (path == null) return;
    const escaped = userId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`^${escaped}/[0-9]+\\.(?:jpg|png|webp)$`).test(path)) {
      throw new Error("Profile photos must use an image uploaded to your own private profile folder.");
    }
  }

  private requireUser(userId: string): void {
    if (!userId || !userId.trim()) throw new Error("Authentication required.");
  }
}
