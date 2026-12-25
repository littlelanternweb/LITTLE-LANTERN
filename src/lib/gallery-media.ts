import crypto from "crypto";
import path from "path";
import { mkdir, unlink, writeFile } from "fs/promises";
import { existsSync } from "fs";
import { isSafeHttpUrl } from "@/lib/security";

export const GALLERY_UPLOAD_DIR = path.join(process.cwd(), "uploads", "gallery");

export interface ParsedVideoInfo {
  provider: "youtube" | "vimeo" | "gdrive" | "direct";
  embedUrl: string | null;
  thumbnailUrl: string | null;
}

export function parseVideoUrl(url: string): ParsedVideoInfo {
  const trimmed = (url || "").trim();

  // YouTube (watch, youtu.be, shorts, embed, live)
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{6,})/i
  );
  if (ytMatch && ytMatch[1]) {
    const id = ytMatch[1];
    return {
      provider: "youtube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`,
      thumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    };
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      provider: "vimeo",
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
      thumbnailUrl: null,
    };
  }

  // Google Drive shared file
  const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (driveMatch && driveMatch[1]) {
    return {
      provider: "gdrive",
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      thumbnailUrl: null,
    };
  }

  return {
    provider: "direct",
    embedUrl: null,
    thumbnailUrl: null,
  };
}

export async function processGalleryImageInput(input: File | string): Promise<string> {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (isSafeHttpUrl(trimmed)) {
      return trimmed;
    }
    if (trimmed.startsWith("data:image/")) {
      const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
      if (!match) throw new Error("Invalid image data URL.");
      const rawBuf = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
      return optimizeImageBuffer(rawBuf);
    }
    throw new Error("Please upload a valid image file or enter a valid http/https image URL.");
  }

  if (input.size === 0) throw new Error("Uploaded image file is empty.");
  const rawBuf = Buffer.from(await input.arrayBuffer());
  return optimizeImageBuffer(rawBuf);
}

async function optimizeImageBuffer(rawBuf: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sharp = require("sharp");
    sharp.concurrency(1);
    const out = await sharp(rawBuf)
      .rotate()
      .flatten({ background: "#ffffff" })
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();
    return `data:image/jpeg;base64,${out.toString("base64")}`;
  } catch (err) {
    console.error("[GALLERY_IMAGE_OPTIMIZE]", err);
    throw new Error("Could not process image file. Try a JPG, PNG, or WebP photo.");
  }
}

export async function saveLocalGalleryVideo(file: File): Promise<string> {
  if (!file || file.size === 0) {
    throw new Error("Uploaded video file is empty.");
  }

  const ext = path.extname(file.name || "").toLowerCase();
  const allowedExts = new Set([".mp4", ".webm", ".mov", ".m4v", ".ogg"]);
  const safeExt = allowedExts.has(ext) ? ext : ".mp4";

  if (!existsSync(GALLERY_UPLOAD_DIR)) {
    await mkdir(GALLERY_UPLOAD_DIR, { recursive: true });
  }

  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
  const fullPath = path.join(GALLERY_UPLOAD_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(fullPath, buffer);

  return `local:${filename}`;
}

export async function deleteLocalGalleryVideo(mediaUrl?: string | null) {
  if (!mediaUrl || !mediaUrl.startsWith("local:")) return;
  const filename = path.basename(mediaUrl.slice("local:".length));
  if (!filename) return;
  const fullPath = path.join(GALLERY_UPLOAD_DIR, filename);
  try {
    if (existsSync(fullPath)) {
      await unlink(fullPath);
    }
  } catch (err) {
    console.error("[GALLERY_DELETE_VIDEO_FILE]", err);
  }
}

export function getVideoMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".webm") return "video/webm";
  if (ext === ".mov") return "video/quicktime";
  if (ext === ".ogg") return "video/ogg";
  return "video/mp4";
}

export function serializeGalleryItem(item: {
  id: string;
  title: string;
  description: string | null;
  type: string;
  category: string;
  mediaUrl: string;
  videoSource: string | null;
  thumbnailUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  const version = crypto.createHash("sha1").update(item.mediaUrl).digest("hex").slice(0, 8);
  const isStoredBlobOrLocal =
    item.mediaUrl.startsWith("data:image/") || item.mediaUrl.startsWith("local:");
  const resolvedMediaUrl = isStoredBlobOrLocal
    ? `/api/gallery/${item.id}/media?v=${version}`
    : item.mediaUrl;

  const videoInfo =
    item.type === "VIDEO" && !item.mediaUrl.startsWith("local:")
      ? parseVideoUrl(item.mediaUrl)
      : { provider: "direct" as const, embedUrl: null, thumbnailUrl: null };

  const customThumb = item.thumbnailUrl;
  let resolvedThumbUrl: string | null = null;
  let rawExternalThumbUrl: string | null = null;
  let hasCustomThumbnail = false;

  if (customThumb && customThumb.startsWith("data:image/")) {
    const thumbVer = crypto.createHash("sha1").update(customThumb).digest("hex").slice(0, 8);
    resolvedThumbUrl = `/api/gallery/${item.id}/media?thumb=1&v=${thumbVer}`;
    hasCustomThumbnail = true;
  } else if (customThumb && isSafeHttpUrl(customThumb)) {
    resolvedThumbUrl = customThumb;
    rawExternalThumbUrl = customThumb;
    hasCustomThumbnail = true;
  } else {
    resolvedThumbUrl = videoInfo.thumbnailUrl;
  }

  return {
    id: item.id,
    title: item.title,
    description: item.description,
    type: item.type,
    category: item.category,
    mediaUrl: resolvedMediaUrl,
    rawExternalUrl: isStoredBlobOrLocal ? null : item.mediaUrl,
    videoSource: item.videoSource,
    thumbnailUrl: resolvedThumbUrl,
    rawExternalThumbnailUrl: rawExternalThumbUrl,
    hasCustomThumbnail,
    embedUrl: videoInfo.embedUrl,
    videoProvider: videoInfo.provider,
    isActive: item.isActive,
    displayOrder: item.displayOrder,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}
