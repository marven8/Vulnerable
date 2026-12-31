/** Reconciled from user-supplied Files 4–8. These strings describe preview-only screens where services remain unavailable. */
export const HOME_COPY = {
  heading: "You don't have to carry it alone.",
  description: "Welcome to a space where you can be heard, supported, and understood without judgment.",
  checkIn: "How are you feeling today? You can take your time. There is no pressure to share anything.",
  support: "Connect with community support when the service is connected. Professional support discovery is not available yet. You choose how you appear.",
  reminder: "You deserve kindness, including from yourself.",
} as const;
export const EXPLORE_TOPICS = ["Life changes", "Relationships", "Family", "Work and goals", "Emotional support", "Personal growth"] as const;
export const JOURNAL_PROMPTS = [
  "What has been weighing on your mind?",
  "What is something you wish someone understood?",
  "What is one thing you did well today?",
  "What is one thing you need today?",
] as const;
export const VENT_MAX_LENGTH = 2000;
export type VentPreviewResult = { title: string; message: string };
export function getVentPreviewResult(body: string): VentPreviewResult {
  if (!body.trim()) return { title: "Write what is on your mind", message: "You can start with just a few words." };
  if (body.length > VENT_MAX_LENGTH) return { title: "Shorten your writing", message: "The preview accepts up to 2,000 characters." };
  return { title: "Not connected yet", message: "Your writing has not been published or saved. Community publishing and audience invitations are not connected in this build." };
}
