/** Milestone 2 domain rules. Server policies must enforce the same access decisions
 * when posts and encrypted journal persistence are integrated. Never use this
 * helper as a substitute for database authorization. */
export type ContentAccess =
  | { kind: "community"; authorId: string }
  | { kind: "limited"; authorId: string; approvedAudienceIds: readonly string[] }
  | { kind: "draft" | "private_journal"; authorId: string };

export function canViewContent(content: ContentAccess, viewerId: string | null): boolean {
  if (!content.authorId) return false;
  if (viewerId && viewerId === content.authorId) return true;
  switch (content.kind) {
    case "community": return true;
    case "limited": return !!viewerId && content.approvedAudienceIds.includes(viewerId);
    case "draft":
    case "private_journal": return false;
    default: return false;
  }
}
