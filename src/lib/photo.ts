const ALLOWED_IMAGES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BASE64_LENGTH = 1_500_000; // ~1.1 MB of image data

/**
 * Returns a storable data URL for a profile photo.
 * Stored in the database (TEXT) so uploads work on serverless hosts like Vercel
 * where the filesystem is read-only and ephemeral.
 */
export async function resolvePhotoUrl(
  file: File | null,
  dataUrl?: string | null
): Promise<string | null> {
  const raw = (dataUrl || "").trim();
  if (raw) {
    if (!/^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(raw)) {
      throw new Error("INVALID_FILE_TYPE");
    }
    if (raw.length > MAX_BASE64_LENGTH) throw new Error("FILE_TOO_LARGE");
    return raw;
  }

  if (!file || file.size === 0) return null;
  if (!ALLOWED_IMAGES.has(file.type)) throw new Error("INVALID_FILE_TYPE");
  if (file.size > MAX_BASE64_LENGTH * 0.75) throw new Error("FILE_TOO_LARGE");

  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  return `data:${file.type};base64,${base64}`;
}
