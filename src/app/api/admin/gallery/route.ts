import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import {
  parseVideoUrl,
  processGalleryImageInput,
  saveLocalGalleryVideo,
  serializeGalleryItem,
} from "@/lib/gallery-media";
import { isSafeHttpUrl } from "@/lib/security";

function isAuthorized(session: any, perm: string) {
  const role = (session?.user as any)?.role;
  return Boolean(
    session?.user &&
      (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, perm))
  );
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session, PERMISSIONS.GALLERY_VIEW)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const items = await prisma.galleryItem.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json(items.map(serializeGalleryItem));
  } catch (error) {
    console.error("[ADMIN_GALLERY_GET]", error);
    return NextResponse.json({ error: "Failed to load gallery" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session, PERMISSIONS.GALLERY_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";
    let title = "";
    let description: string | null = null;
    let type = "IMAGE";
    let category = "Centre";
    let videoSource: string | null = null;
    let isActive = true;
    let displayOrder = 0;
    let rawMediaUrl = "";
    let file: File | null = null;
    let rawThumbUrl = "";
    let thumbnailFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      title = String(fd.get("title") || "").trim();
      const descVal = String(fd.get("description") || "").trim();
      description = descVal || null;
      type = String(fd.get("type") || "IMAGE").toUpperCase() === "VIDEO" ? "VIDEO" : "IMAGE";
      category = String(fd.get("category") || "Centre").trim() || "Centre";
      videoSource = fd.get("videoSource") ? String(fd.get("videoSource")) : null;
      isActive = fd.get("isActive") !== "false";
      displayOrder = parseInt(String(fd.get("displayOrder") || "0"), 10) || 0;
      rawMediaUrl = String(fd.get("mediaUrl") || "").trim();
      rawThumbUrl = String(fd.get("thumbnailUrl") || "").trim();
      const fileEntry = fd.get("file");
      if (fileEntry instanceof File && fileEntry.size > 0) {
        file = fileEntry;
      }
      const thumbEntry = fd.get("thumbnailFile");
      if (thumbEntry instanceof File && thumbEntry.size > 0) {
        thumbnailFile = thumbEntry;
      }
    } else {
      const body = await req.json();
      title = String(body.title || "").trim();
      description = body.description ? String(body.description).trim() : null;
      type = String(body.type || "IMAGE").toUpperCase() === "VIDEO" ? "VIDEO" : "IMAGE";
      category = String(body.category || "Centre").trim() || "Centre";
      videoSource = body.videoSource ? String(body.videoSource) : null;
      isActive = body.isActive ?? true;
      displayOrder = parseInt(String(body.displayOrder || "0"), 10) || 0;
      rawMediaUrl = String(body.mediaUrl || "").trim();
      rawThumbUrl = String(body.thumbnailUrl || "").trim();
    }

    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }

    let finalMediaUrl = "";
    let thumbnailUrl: string | null = null;

    if (type === "VIDEO") {
      if (file) {
        finalMediaUrl = await saveLocalGalleryVideo(file);
        videoSource = "LOCAL";
      } else if (rawMediaUrl) {
        if (!isSafeHttpUrl(rawMediaUrl)) {
          return NextResponse.json({ error: "Please enter a valid http/https video URL." }, { status: 400 });
        }
        finalMediaUrl = rawMediaUrl;
        videoSource = "URL";
        thumbnailUrl = parseVideoUrl(rawMediaUrl).thumbnailUrl;
      } else {
        return NextResponse.json(
          { error: "Please enter a video URL or upload a video file from your device." },
          { status: 400 }
        );
      }

      if (thumbnailFile) {
        thumbnailUrl = await processGalleryImageInput(thumbnailFile);
      } else if (rawThumbUrl) {
        thumbnailUrl = await processGalleryImageInput(rawThumbUrl);
      }
    } else {
      if (file) {
        finalMediaUrl = await processGalleryImageInput(file);
      } else if (rawMediaUrl) {
        finalMediaUrl = await processGalleryImageInput(rawMediaUrl);
      } else {
        return NextResponse.json(
          { error: "Please select an image file or enter an image URL." },
          { status: 400 }
        );
      }
    }

    const created = await prisma.galleryItem.create({
      data: {
        title,
        description,
        type,
        category,
        mediaUrl: finalMediaUrl,
        videoSource,
        thumbnailUrl,
        isActive,
        displayOrder,
      },
    });

    revalidatePath("/gallery");
    revalidatePath("/admin/gallery");

    return NextResponse.json(serializeGalleryItem(created), { status: 201 });
  } catch (error: any) {
    console.error("[ADMIN_GALLERY_POST]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to add gallery item" },
      { status: 500 }
    );
  }
}
