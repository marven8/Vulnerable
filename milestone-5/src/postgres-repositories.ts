import type { PostIdentitySnapshot, UserProfile } from "./profile-identity";
import type { PostRepository, ProfileRepository } from "./profile-service";

/** Minimal adapter compatible with pg PoolClient, Prisma raw-query wrappers, or a test double. */
export interface SqlExecutor {
  query<T = Record<string, unknown>>(sql: string, parameters?: unknown[]): Promise<{ rows: T[]; rowCount?: number | null }>;
}

type ProfileRow = {
  user_id: string; identity_mode: UserProfile["identityMode"]; username: string | null;
  display_name: string | null; photo_url: string | null; bio: string | null;
  interests: string[]; support_topics: string[];
  profile_visible: boolean; display_name_visible: boolean; photo_visible: boolean;
  bio_visible: boolean; interests_visible: boolean; support_topics_visible: boolean;
};

function fromRow(row: ProfileRow): UserProfile {
  return {
    userId: row.user_id, identityMode: row.identity_mode, username: row.username,
    displayName: row.display_name, photoUrl: row.photo_url, bio: row.bio,
    interests: row.interests ?? [], supportTopics: row.support_topics ?? [],
    visibility: {
      profile: row.profile_visible, displayName: row.display_name_visible,
      photo: row.photo_visible, bio: row.bio_visible,
      interests: row.interests_visible, supportTopics: row.support_topics_visible,
    },
  };
}

const COLUMNS: Record<string, string> = {
  identityMode: "identity_mode", username: "username", displayName: "display_name",
  photoUrl: "photo_url", bio: "bio", interests: "interests", supportTopics: "support_topics",
};

export class PostgresProfileRepository implements ProfileRepository {
  constructor(private readonly db: SqlExecutor) {}

  async findByUserId(userId: string): Promise<UserProfile | null> {
    const result = await this.db.query<ProfileRow>(
      "SELECT * FROM user_profiles WHERE user_id = $1 LIMIT 1", [userId],
    );
    return result.rows[0] ? fromRow(result.rows[0]) : null;
  }

  async createForUser(profile: UserProfile): Promise<UserProfile> {
    const v = profile.visibility;
    const result = await this.db.query<ProfileRow>(
      `INSERT INTO user_profiles (
        user_id, identity_mode, username, display_name, photo_url, bio, interests, support_topics,
        profile_visible, display_name_visible, photo_visible, bio_visible, interests_visible, support_topics_visible
      ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12,$13,$14)
      RETURNING *`,
      [profile.userId, profile.identityMode, profile.username, profile.displayName, profile.photoUrl,
       profile.bio, JSON.stringify(profile.interests), JSON.stringify(profile.supportTopics),
       v.profile, v.displayName, v.photo, v.bio, v.interests, v.supportTopics],
    );
    if (!result.rows[0]) throw new Error("PROFILE_CREATE_FAILED");
    return fromRow(result.rows[0]);
  }

  async updateByUserId(userId: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    const sets: string[] = [];
    const values: unknown[] = [userId];
    const add = (column: string, value: unknown, cast = "") => {
      values.push(value);
      sets.push(`${column} = $${values.length}${cast}`);
    };
    for (const [key, column] of Object.entries(COLUMNS)) {
      const value = (patch as Record<string, unknown>)[key];
      if (value !== undefined) add(column, key === "interests" || key === "supportTopics" ? JSON.stringify(value) : value,
        key === "interests" || key === "supportTopics" ? "::jsonb" : "");
    }
    if (patch.visibility) {
      const v = patch.visibility;
      add("profile_visible", v.profile); add("display_name_visible", v.displayName);
      add("photo_visible", v.photo); add("bio_visible", v.bio);
      add("interests_visible", v.interests); add("support_topics_visible", v.supportTopics);
    }
    if (!sets.length) return this.requireProfile(userId);
    sets.push("updated_at = now()");
    const result = await this.db.query<ProfileRow>(
      `UPDATE user_profiles SET ${sets.join(", ")} WHERE user_id = $1 RETURNING *`, values,
    );
    if (!result.rows[0]) throw new Error("PROFILE_NOT_FOUND");
    return fromRow(result.rows[0]);
  }

  private async requireProfile(userId: string): Promise<UserProfile> {
    const profile = await this.findByUserId(userId);
    if (!profile) throw new Error("PROFILE_NOT_FOUND");
    return profile;
  }
}

export class PostgresPostRepository implements PostRepository {
  constructor(private readonly db: SqlExecutor) {}

  async saveIdentitySnapshot(postId: string, ownerUserId: string, snapshot: PostIdentitySnapshot): Promise<void> {
    await this.db.query(
      `INSERT INTO post_identity_snapshots
        (post_id, owner_user_id, identity_mode, display_name, username, photo_url, captured_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [postId, ownerUserId, snapshot.mode, snapshot.displayName, snapshot.username,
       snapshot.photoUrl, snapshot.capturedAt],
    );
  }
}

/**
 * Before using these adapters, run each request in a DB transaction and set
 * SET LOCAL app.user_id = '<verified auth subject>'. The migration enforces RLS.
 * For post creation, insert the post and its identity snapshot in the SAME transaction.
 */
