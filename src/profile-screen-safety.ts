/** Prevent an editor populated by one account from writing on behalf of another. */
export function requireMatchingProfileSession(expectedUserId: string, actualUserId: string | null | undefined): string {
  if (!expectedUserId || expectedUserId !== actualUserId) throw new Error("Your account changed. Open your profile again before saving.");
  return expectedUserId;
}
/** Delete a previous photo only after the new profile row has been saved. */
export function replacedPhotoPath(previous: string | null | undefined, saved: string | null | undefined): string | null {
  return previous && previous !== saved ? previous : null;
}
