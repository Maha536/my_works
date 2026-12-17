import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

const folderToPublicPrefix: Record<string, string> = {
  events: "/events/uploads",
  people: "/people/uploads",
  nearby: "/nearby/uploads",
  panchayat: "/panchayat/uploads",
  winners: "/winners/uploads",
};

export async function saveAdminImageUpload(
  file: File,
  folder: "events" | "people" | "nearby" | "panchayat" | "winners",
): Promise<{ imageUrl: string } | { error: string }> {
  if (!ALLOWED.has(file.type)) {
    return { error: "Use JPEG, PNG, or WebP" };
  }
  if (file.size > MAX_BYTES) {
    return { error: "Max file size 3 MB" };
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
  const dir = path.join(process.cwd(), "public", folder, "uploads");
  await mkdir(dir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, name), buffer);

  const prefix = folderToPublicPrefix[folder];
  return { imageUrl: `${prefix}/${name}` };
}