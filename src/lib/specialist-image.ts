import crypto from "crypto";
import { prisma } from "@/lib/db";

/**
 * Computes deterministic cache-busted image URLs for specialists using
 * MD5 of `imageUrl` inside PostgreSQL so large base64 strings never cross the wire.
 */
export async function getSpecialistImageVersionMap(
  specialistId?: string
): Promise<Map<string, string>> {
  const result = new Map<string, string>();

  try {
    const rows = specialistId
      ? await prisma.$queryRaw<{ id: string; img_hash: string }[]>`
          SELECT id, LEFT(MD5("imageUrl"), 10) AS img_hash
          FROM "Specialist"
          WHERE id = ${specialistId}
            AND "imageUrl" IS NOT NULL
            AND BTRIM("imageUrl") <> ''
        `
      : await prisma.$queryRaw<{ id: string; img_hash: string }[]>`
          SELECT id, LEFT(MD5("imageUrl"), 10) AS img_hash
          FROM "Specialist"
          WHERE "imageUrl" IS NOT NULL
            AND BTRIM("imageUrl") <> ''
        `;

    for (const row of rows) {
      result.set(row.id, `/api/specialists/${row.id}/image?v=${row.img_hash}`);
    }
    return result;
  } catch {
    const fallback = await prisma.specialist.findMany({
      where: {
        ...(specialistId ? { id: specialistId } : {}),
        imageUrl: { not: null },
      },
      select: { id: true },
    });
    for (const item of fallback) {
      result.set(item.id, `/api/specialists/${item.id}/image`);
    }
    return result;
  }
}

export async function getSpecialistImageUrl(id: string): Promise<string | null> {
  const map = await getSpecialistImageVersionMap(id);
  return map.get(id) ?? null;
}

/**
 * Normalizes and optimizes an uploaded File or data URL string into a compact JPEG data URL
 * (max 720px, white background for transparent PNG/WebP).
 *
 * Returns:
 * - `string` -> normalized `data:image/jpeg;base64,...` or external `http(s)://`/`/uploads/...` URL
 * - `null` -> image should be cleared (`""` or explicit null)
 * - `undefined` -> no change (existing `/api/specialists/...` path)
 */
export async function processSpecialistImage(
  input: File | string | null | undefined
): Promise<string | null | undefined> {
  if (input === undefined) return undefined;
  if (input === null) return null;

  let rawBuffer: Buffer | null = null;

  if (typeof input !== "string") {
    if (input.size === 0) return undefined;
    rawBuffer = Buffer.from(await input.arrayBuffer());
  } else {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("/api/specialists/")) return undefined;

    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/uploads/")) {
      return trimmed;
    }

    const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
    if (!match) {
      throw new Error("Invalid image format. Please upload a valid image file.");
    }
    rawBuffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
  }

  if (!rawBuffer || rawBuffer.length === 0) {
    throw new Error("Uploaded image file is empty.");
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sharp = require("sharp");
    sharp.concurrency(1);
    const optimized = await sharp(rawBuffer)
      .rotate()
      .flatten({ background: "#ffffff" })
      .resize({ width: 720, height: 720, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();

    return `data:image/jpeg;base64,${optimized.toString("base64")}`;
  } catch (err) {
    if (typeof input === "string" && input.startsWith("data:image/")) {
      return input;
    }
    console.error("[PROCESS_SPECIALIST_IMAGE]", err);
    throw new Error("Could not process image file. Please try a JPG or PNG photo.");
  }
}

export function hashImageString(data: string): string {
  return crypto.createHash("sha1").update(data).digest("hex").slice(0, 10);
}
