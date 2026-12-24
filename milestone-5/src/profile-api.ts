import { toPublicProfile, type IdentityMode, type UserProfile } from "./profile-identity";
import type { ProfileService } from "./profile-service";

export interface AuthenticatedRequest {
  /** Populated only by verified server-side authentication middleware. */
  user: { id: string };
}

export interface ProfileUpdateBody {
  identityMode?: IdentityMode;
  username?: string | null;
  displayName?: string | null;
  photoUrl?: string | null;
  bio?: string | null;
  interests?: string[];
  supportTopics?: string[];
  visibility?: UserProfile["visibility"];
}

export interface ProfileApiResponse<T> { status: number; body: T }

export class ProfileApi {
  constructor(private readonly service: ProfileService) {}

  async createMe(request: AuthenticatedRequest, body: ProfileUpdateBody = {}): Promise<ProfileApiResponse<UserProfile>> {\n    const profile = await this.service.createOwnProfile(request.user.id, body as Partial<UserProfile>);\n    return { status: 201, body: profile };\n  }\n\n  async getMe(request: AuthenticatedRequest): Promise<ProfileApiResponse<UserProfile>> {
    return { status: 200, body: await this.service.getOwnProfile(request.user.id) };
  }

  async updateMe(request: AuthenticatedRequest, body: ProfileUpdateBody): Promise<ProfileApiResponse<UserProfile>> {
    // ProfileService validates the merged persisted profile, so partial updates such
    // as changing the identity mode do not incorrectly require resending the username.
    const patch: Partial<UserProfile> = {
      identityMode: body.identityMode,
      username: body.username,
      displayName: body.displayName,
      photoUrl: body.photoUrl,
      bio: body.bio,
      interests: body.interests,
      supportTopics: body.supportTopics,
      visibility: body.visibility,
    };
    return { status: 200, body: await this.service.updateOwnProfile(request.user.id, patch) };
  }

  async previewMe(request: AuthenticatedRequest): Promise<ProfileApiResponse<ReturnType<typeof toPublicProfile>>> {
    const profile = await this.service.getOwnProfile(request.user.id);
    return { status: 200, body: toPublicProfile(profile) };
  }
}

/** Route contract; wire these handlers into the app's authenticated router. */
export const PROFILE_ROUTES = {
  createOwnProfile: { method: "POST", path: "/v1/me/profile", auth: true },\n  getOwnProfile: { method: "GET", path: "/v1/me/profile", auth: true },
  updateOwnProfile: { method: "PATCH", path: "/v1/me/profile", auth: true },
  previewPublicProfile: { method: "GET", path: "/v1/me/profile/preview", auth: true },
} as const;
