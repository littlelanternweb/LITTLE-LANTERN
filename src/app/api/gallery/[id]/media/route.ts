import { NextResponse } from "next/server";
import { createReadStream, existsSync } from "fs";
import { stat } from "fs/promises";
import path from "path";
import { Readable } from "stream";
import { prisma } from "@/lib/db";
import { serveOptimizedBase64Image } from "@/lib/image-cache";
import { GALLERY_UPLOAD_DIR, getVideoMimeType } from "@/lib/gallery-media";
import { isSafeHttpUrl } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  const { id } = await props.params;
  const isThumb = new URL(req.url).searchParams.get("thumb") === "1";

  try {
    const item = await prisma.galleryItem.findUnique({
      where: { id },
      select: { mediaUrl: true, thumbnailUrl: true, type: true },
    });

    if (!item) {
      return new NextResponse(null, { status: 404 });
    }

    if (isThumb) {
      if (!item.thumbnailUrl) return new NextResponse(null, { status: 404 });
      if (item.thumbnailUrl.startsWith("data:image/")) {
        return await serveOptimizedBase64Image(req, `gallery-thumb:${id}`, item.thumbnailUrl, 960);
      }
      if (isSafeHttpUrl(item.thumbnailUrl)) {
        return NextResponse.redirect(new URL(item.thumbnailUrl, req.url));
      }
      return new NextResponse(null, { status: 404 });
    }

    if (!item.mediaUrl) {
      return new NextResponse(null, { status: 404 });
    }

    if (item.mediaUrl.startsWith("data:image/")) {
      return await serveOptimizedBase64Image(req, `gallery:${id}`, item.mediaUrl, 1200);
    }

    if (item.mediaUrl.startsWith("local:")) {
      const filename = path.basename(item.mediaUrl.slice("local:".length));
      const fullPath = path.join(GALLERY_UPLOAD_DIR, filename);
      if (!existsSync(fullPath)) {
        return new NextResponse("Video file not found", { status: 404 });
      }

      const fileStat = await stat(fullPath);
      const totalSize = fileStat.size;
      const mimeType = getVideoMimeType(filename);
      const rangeHeader = req.headers.get("range");

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
        if (match) {
          const start = match[1] ? parseInt(match[1], 10) : 0;
          const end = match[2] ? Math.min(parseInt(match[2], 10), totalSize - 1) : totalSize - 1;
          if (start >= totalSize || start > end) {
            return new NextResponse(null, {
              status: 416,
              headers: { "Content-Range": `bytes */${totalSize}` },
            });
          }

          const chunkSize = end - start + 1;
          const nodeStream = createReadStream(fullPath, { start, end });
          const webStream = Readable.toWeb(nodeStream) as ReadableStream;

          return new NextResponse(webStream, {
            status: 206,
            headers: {
              "Content-Range": `bytes ${start}-${end}/${totalSize}`,
              "Accept-Ranges": "bytes",
              "Content-Length": String(chunkSize),
              "Content-Type": mimeType,
              "Cache-Control": "public, max-age=3600",
            },
          });
        }
      }

      const nodeStream = createReadStream(fullPath);
      const webStream = Readable.toWeb(nodeStream) as ReadableStream;
      return new NextResponse(webStream, {
        status: 200,
        headers: {
          "Accept-Ranges": "bytes",
          "Content-Length": String(totalSize),
          "Content-Type": mimeType,
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (item.mediaUrl.startsWith("http://") || item.mediaUrl.startsWith("https://") || item.mediaUrl.startsWith("/")) {
      return NextResponse.redirect(new URL(item.mediaUrl, req.url));
    }

    return new NextResponse(null, { status: 404 });
  } catch (error) {
    console.error("[GALLERY_MEDIA_GET]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
