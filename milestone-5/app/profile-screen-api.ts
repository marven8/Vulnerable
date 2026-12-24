import type { PublicProfile, UserProfile } from "../src/profile-identity";
import type { ProfileScreenApi } from "./ProfileIdentityScreen";

export class HttpProfileScreenApi implements ProfileScreenApi {
  constructor(
    private readonly baseUrl: string,
    private readonly getAccessToken: () => Promise<string | null>,
  ) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = await this.getAccessToken();
    if (!token) throw new Error("Please sign in to manage your profile.");
    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...init.headers,
      },
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const message = payload && typeof payload.message === "string" ? payload.message : "Profile request failed.";
      throw new Error(message);
    }
    return payload as T;
  }

  async getProfile(): Promise<UserProfile> {
    try {
      return await this.request<UserProfile>("/v1/me/profile");
    } catch (error) {
      if (!(error instanceof Error) || !error.message.toLowerCase().includes("profile_not_found") || error.message.toLowerCase().includes("profile not found")) throw error;
      return this.request<UserProfile>("/v1/me/profile", {
        method: "POST", body: JSON.stringify({ identityMode: "ANONYMOUS" }),
      });
    }
  }

  updateProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
    return this.request<UserProfile>("/v1/me/profile", { method: "PATCH", body: JSON.stringify(patch) });
  }

  previewProfile(): Promise<PublicProfile | null> {
    return this.request<PublicProfile | null>("/v1/me/profile/preview");
  }
}
