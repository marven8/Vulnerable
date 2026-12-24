import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile, ProfileInput, PostIdentitySnapshot } from "./profile-identity";
import type { ProfileRepository } from "./profile-service";

type DbProfile = {
  user_id: string; identity_mode: Profile["identityMode"]; username: string | null;
  display_name: string | null; photo_url: string | null; bio: string | null;
  interests: string[]; support_topics: string[]; visibility: Profile["visibility"];
  created_at: string; updated_at: string;
};
const fromDb = (r: DbProfile): Profile => ({
  userId: r.user_id, identityMode: r.identity_mode, username: r.username,
  displayName: r.display_name, photoUrl: r.photo_url, bio: r.bio,
  interests: r.interests ?? [], supportTopics: r.support_topics ?? [],
  visibility: r.visibility, createdAt: r.created_at, updatedAt: r.updated_at
});
const toDb = (p: ProfileInput) => ({
  identity_mode: p.identityMode, username: p.username ?? null,
  display_name: p.displayName ?? null, photo_url: p.photoUrl ?? null,
  bio: p.bio ?? null, interests: p.interests ?? [], support_topics: p.supportTopics ?? [],
  visibility: p.visibility ?? "public"
});

export class SupabaseProfileRepository implements ProfileRepository {
  constructor(private readonly client: SupabaseClient) {}
  async getByUserId(userId: string): Promise<Profile | null> {
    const { data, error } = await this.client.from("profiles").select("*").eq("user_id", userId).maybeSingle();
    if (error) throw error;
    return data ? fromDb(data as DbProfile) : null;
  }
  async insert(profile: Profile): Promise<Profile> {
    const { data, error } = await this.client.from("profiles").insert({
      user_id: profile.userId, ...toDb(profile)
    }).select("*").single();
    if (error) throw error;
    return fromDb(data as DbProfile);
  }
  async update(userId: string, patch: ProfileInput): Promise<Profile> {
    const { data, error } = await this.client.from("profiles").update(toDb(patch)).eq("user_id", userId).select("*").single();
    if (error) throw error;
    return fromDb(data as DbProfile);
  }
  async savePostIdentity(snapshot: PostIdentitySnapshot): Promise<void> {
    const { error } = await this.client.from("post_identity_snapshots").insert({
      post_id: snapshot.postId, author_id: snapshot.authorId, identity_mode: snapshot.mode,
      public_label: snapshot.publicLabel, public_photo_url: snapshot.publicPhotoUrl,
      created_at: snapshot.createdAt
    });
    if (error) throw error;
  }
}
