import { NextResponse } from "next/server";
import crypto from "crypto";

interface CachedImage {
  buffer: Buffer;
  contentType: string;
  etag: string;
}

const MAX_CACHE_ENTRIES = 100;
const imageCache = new Map<string, CachedImage>();

function setCacheEntry(key: string, value: CachedImage) {
  if (imageCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = imageCache.keys().next().value;
    if (oldestKey) imageCache.delete(oldestKey);
  }
  imageCache.set(key, value);
}

export function invalidateImageCache(keyPrefix: string) {
  for (const key of imageCache.keys()) {
    if (key.startsWith(keyPrefix)) {
      imageCache.delete(key);
    }
  }
}

export async function serveOptimizedBase64Image(
  req: Request,
  cacheKey: string,
  rawDataUrl: string,
  maxWidth: number
): Promise<NextResponse> {
  const accept = req.headers.get("accept") || "";
  const preferWebp = accept.includes("image/webp");
  const contentHash = crypto.createHash("sha1").update(rawDataUrl).digest("hex").slice(0, 10);
  const variantKey = `${cacheKey}:${contentHash}:${preferWebp ? "webp" : "orig"}:${maxWidth}`;
  const hasVersionParam = new URL(req.url).searchParams.has("v");
  const cacheControl = hasVersionParam
    ? "public, max-age=3600, stale-while-revalidate=86400"
    : "public, max-age=0, must-revalidate";

  let entry = imageCache.get(variantKey);

  if (!entry) {
    const match = rawDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
    if (!match) {
      return new NextResponse(null, { status: 404 });
    }

    const originalMime = match[1];
    const inputBuffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
    let outputBuffer: Buffer = inputBuffer;
    let outputMime = originalMime;

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const sharp = require("sharp");
      sharp.concurrency(1);
      const pipeline = sharp(inputBuffer).rotate().resize({
        width: maxWidth,
        withoutEnlargement: true,
      });

      if (preferWebp) {
        outputBuffer = await pipeline.webp({ quality: 82, effort: 4 }).toBuffer();
        outputMime = "image/webp";
      } else if (originalMime === "image/png") {
        outputBuffer = await pipeline.png({ compressionLevel: 9, palette: true }).toBuffer();
        outputMime = "image/png";
      } else {
        outputBuffer = await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();
        outputMime = "image/jpeg";
      }
    } catch {
      // Fall back to original decoded buffer if sharp optimization fails
    }

    const etag = `"${crypto.createHash("sha1").update(outputBuffer).digest("hex").slice(0, 16)}"`;
    entry = { buffer: outputBuffer, contentType: outputMime, etag };
    setCacheEntry(variantKey, entry);
  }

  const ifNoneMatch = req.headers.get("if-none-match");
  if (ifNoneMatch === entry.etag) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: entry.etag,
        "Cache-Control": cacheControl,
        Vary: "Accept",
      },
    });
  }

  return new NextResponse(new Uint8Array(entry.buffer), {
    headers: {
      "Content-Type": entry.contentType,
      "Content-Length": String(entry.buffer.length),
      ETag: entry.etag,
      "Cache-Control": cacheControl,
      Vary: "Accept",
    },
  });
}
