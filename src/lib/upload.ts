import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

export async function saveUpload(file: File, folder: "photos" | "transcripts") {
  if (!ALLOWED.has(file.type)) {
    throw new Error("INVALID_FILE_TYPE");
  }
  const max = 5 * 1024 * 1024;
  if (file.size > max) {
    throw new Error("FILE_TOO_LARGE");
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = safeExt(file.name, file.type);
  const name = `${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;

  if (folder === "photos") {
    // public: profile photos
    const dir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes);
    return { url: `/uploads/${folder}/${name}`, fileName: file.name || name };
  }

  // secure: transcripts stored outside public, served only through authorized API
  const dir = path.join(process.cwd(), "storage", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  return { url: `/api/files/${folder}/${name}`, fileName: file.name || name };
}

function safeExt(name: string, type: string) {
  const fromName = path.extname(name || "").toLowerCase();
  if (fromName && fromName.length <= 6) return fromName;
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "application/pdf": ".pdf",
  };
  return map[type] || "";
}
