import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, "..", "..", "uploads");
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([".csv", ".txt", ".xlsx", ".pdf"]);

export function saveUploadedFile({ filename, mimeType, contentBase64 }) {
  const safeBase = path.basename(String(filename || "bom.csv")).replace(/[^a-zA-Z0-9._-]/g, "_");
  const ext = path.extname(safeBase).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported file type '${ext || "unknown"}'. Allowed: .csv, .xlsx, .pdf, .txt`);
  }

  const buffer = Buffer.from(String(contentBase64 || ""), "base64");
  if (buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (buffer.length > MAX_BYTES) {
    throw new Error("Uploaded file exceeds 5 MB limit.");
  }

  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}`;
  const fullPath = path.join(UPLOADS_DIR, storedName);
  fs.writeFileSync(fullPath, buffer);

  return {
    filename: safeBase,
    mimeType: mimeType || "application/octet-stream",
    sizeBytes: buffer.length,
    storagePath: storedName,
    textPreview: ext === ".csv" || ext === ".txt" ? buffer.toString("utf8") : "",
  };
}
