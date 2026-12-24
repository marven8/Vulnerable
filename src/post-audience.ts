/** Preview-only choice. This never authorizes publishing or grants access. */
export type PostAudience = "community" | "limited";
export const POST_AUDIENCE_OPTIONS = [
  { value: "community", label: "Community", description: "Visible to community readers, including public visitors when public browsing is enabled." },
  { value: "limited", label: "Limited audience", description: "Only you and explicitly approved members may see the post. Invitations are not connected yet." },
] as const;
export function describePostAudience(audience: PostAudience): string {
  return POST_AUDIENCE_OPTIONS.find(option => option.value === audience)?.description ?? "Not shared.";
}
