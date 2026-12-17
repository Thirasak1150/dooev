import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "uploads", "cars");

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
};

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function saveCarImageFile(file: File): Promise<string> {
  const ext = ALLOWED_MIME_TO_EXT[file.type.toLowerCase()];
  if (!ext) {
    throw new Error("รองรับเฉพาะไฟล์รูปภาพ JPG, PNG, WEBP, GIF หรือ SVG เท่านั้น");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB");
  }

  if (!fs.existsSync(UPLOAD_ROOT)) {
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }

  const filename = `car-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const fullPath = path.join(UPLOAD_ROOT, filename);
  const arrayBuffer = await file.arrayBuffer();
  fs.writeFileSync(fullPath, Buffer.from(arrayBuffer));

  return `/api/uploads/${filename}`;
}

export function resolveUploadedCarImage(filename: string): {
  filePath: string;
  contentType: string;
} | null {
  // Prevent path traversal
  const safeName = path.basename(filename);
  if (safeName !== filename || safeName.includes("..")) {
    return null;
  }

  const fullPath = path.join(UPLOAD_ROOT, safeName);
  if (!fs.existsSync(fullPath)) {
    return null;
  }

  const ext = path.extname(safeName).toLowerCase();
  const contentType = EXT_TO_MIME[ext] || "application/octet-stream";
  return { filePath: fullPath, contentType };
}
