import * as ImagePicker from "expo-image-picker";
import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "profile-photos";
const MAX_BYTES = 5 * 1024 * 1024;

/** Stores images under the authenticated user's private folder. EXIF is disabled at selection time. */
export async function pickAndUploadProfilePhoto(client: SupabaseClient, userId: string): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error("Photo library permission is required to choose a profile photo.");
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.82,
    exif: false
  });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  if (asset.fileSize && asset.fileSize > MAX_BYTES) throw new Error("Choose an image smaller than 5 MB.");
  const response = await fetch(asset.uri);
  const blob = await response.blob();
  if (blob.size > MAX_BYTES) throw new Error("Choose an image smaller than 5 MB.");
  const type = asset.mimeType ?? blob.type;
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) throw new Error("Choose a JPG, PNG, or WebP image.");
  const extension = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${Date.now()}.${extension}`;
  const { error } = await client.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false });
  if (error) throw error;
  return path;
}

export async function removeProfilePhoto(client: SupabaseClient, path: string | null): Promise<void> {
  if (!path) return;
  const { error } = await client.storage.from(BUCKET).remove([path]);
  if (error) throw error;
}
