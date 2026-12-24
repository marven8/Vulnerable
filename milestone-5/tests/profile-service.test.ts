import { describe, expect, it } from "vitest";
import { ProfileService, type PostRepository, type ProfileRepository } from "../src/profile-service";
import type { PostIdentitySnapshot, UserProfile } from "../src/profile-identity";

class MemoryProfiles implements ProfileRepository {
  data = new Map<string, UserProfile>();
  async findByUserId(id: string) { return this.data.get(id) ?? null; }
  async createForUser(profile: UserProfile) {
    if (this.data.has(profile.userId)) throw new Error("PROFILE_ALREADY_EXISTS");
    this.data.set(profile.userId, profile); return profile;
  }
  async updateByUserId(id: string, patch: Partial<UserProfile>) {
    const current = this.data.get(id);
    if (!current) throw new Error("PROFILE_NOT_FOUND");
    const updated = { ...current, ...patch, userId: id };
    this.data.set(id, updated); return updated;
  }
}
class MemoryPosts implements PostRepository {
  snapshots = new Map<string, PostIdentitySnapshot>();
  async saveIdentitySnapshot(id: string, _owner: string, snapshot: PostIdentitySnapshot) {
    if (this.snapshots.has(id)) throw new Error("SNAPSHOT_ALREADY_EXISTS");
    this.snapshots.set(id, snapshot);
  }
}

describe("ProfileService", () => {
  it("creates a default anonymous profile without requiring legal identity", async () => {
    const profiles = new MemoryProfiles();
    const service = new ProfileService(profiles, new MemoryPosts());
    const result = await service.createOwnProfile("user-a");
    expect(result.identityMode).toBe("ANONYMOUS");
    expect(result.username).toBeNull();
  });

  it("prevents duplicate profile creation", async () => {
    const profiles = new MemoryProfiles();
    const service = new ProfileService(profiles, new MemoryPosts());
    await service.createOwnProfile("user-a");
    await expect(service.createOwnProfile("user-a")).rejects.toThrow("PROFILE_ALREADY_EXISTS");
  });

  it("scopes updates to the authenticated account and ignores supplied userId", async () => {
    const profiles = new MemoryProfiles();
    const service = new ProfileService(profiles, new MemoryPosts());
    await service.createOwnProfile("user-a");
    await service.createOwnProfile("user-b");
    await service.updateOwnProfile("user-a", { userId: "user-b", bio: "Private note" });
    expect((await service.getOwnProfile("user-a")).bio).toBe("Private note");
    expect((await service.getOwnProfile("user-b")).bio).toBeNull();
  });

  it("keeps the old post identity after the account default changes", async () => {
    const profiles = new MemoryProfiles();
    const posts = new MemoryPosts();
    const service = new ProfileService(profiles, posts);
    await service.createOwnProfile("user-a", { identityMode: "PERSONAL", displayName: "River" });
    await service.capturePostIdentity("user-a", "post-1", "PERSONAL");
    await service.updateOwnProfile("user-a", { identityMode: "ANONYMOUS", displayName: "Changed" });
    await service.capturePostIdentity("user-a", "post-2", "ANONYMOUS");
    expect(posts.snapshots.get("post-1")?.displayName).toBe("River");
    expect(posts.snapshots.get("post-2")?.displayName).toBe("Anonymous");
  });

  it("rejects pseudonymous post identity when no username exists", async () => {
    const profiles = new MemoryProfiles();
    const service = new ProfileService(profiles, new MemoryPosts());
    await service.createOwnProfile("user-a");
    await expect(service.capturePostIdentity("user-a", "post-1", "PSEUDONYMOUS")).rejects.toThrow();
  });
});
