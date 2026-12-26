export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export type UploadCheck =
  | { ok: true; mime: string; extension: string }
  | { ok: false; errorKey: "validation.fileType" | "validation.fileSize" };

export function validateUpload(input: { type: string; size: number }): UploadCheck {
  const extension = ALLOWED_UPLOAD_TYPES[input.type];
  if (!extension) return { ok: false, errorKey: "validation.fileType" };
  if (!Number.isFinite(input.size) || input.size <= 0) {
    return { ok: false, errorKey: "validation.fileSize" };
  }
  if (input.size > MAX_UPLOAD_BYTES) {
    return { ok: false, errorKey: "validation.fileSize" };
  }
  return { ok: true, mime: input.type, extension };
}

/** Keeps a readable base name while stripping path separators and odd characters. */
export function safeUploadName(originalName: string): string {
  const base = originalName.split(/[\\/]/).pop() ?? "document";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 80);
  return cleaned.length > 0 ? cleaned : "document";
}
