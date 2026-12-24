import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { invalidateImageCache } from "@/lib/image-cache";
import {
  deleteLocalGalleryVideo,
  parseVideoUrl,
  processGalleryImageInput,
  saveLocalGalleryVideo,
  serializeGalleryItem,
} from "@/lib/gallery-media";

function isAuthorized(session: any) {
  const role = (session?.user as any)?.role;
  return Boolean(
    session?.user &&
      (role === "SUPER_ADMIN" ||
        role === "ADMIN" ||
        hasPermission(role, PERMISSIONS.GALLERY_MANAGE))
  );
}

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await props.params;
    const existing = await prisma.galleryItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Gallery item not found" }, { status: 404 });
    }

    const contentType = req.headers.get("content-type") || "";
    const updateData: any = {};
    let file: File | null = null;
    let rawMediaUrl: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      if (fd.has("title")) updateData.title = String(fd.get("title") || "").trim();
      if (fd.has("description")) {
        const d = String(fd.get("description") || "").trim();
        updateData.description = d || null;
      }
      if (fd.has("type")) {
        updateData.type = String(fd.get("type") || "IMAGE").toUpperCase() === "VIDEO" ? "VIDEO" : "IMAGE";
      }
      if (fd.has("category")) updateData.category = String(fd.get("category") || "Centre").trim();
      if (fd.has("isActive")) updateData.isActive = fd.get("isActive") !== "false";
      if (fd.has("displayOrder")) updateData.displayOrder = parseInt(String(fd.get("displayOrder") || "0"), 10) || 0;
      if (fd.has("mediaUrl")) rawMediaUrl = String(fd.get("mediaUrl") || "").trim();
      const fileEntry = fd.get("file");
      if (fileEntry instanceof File && fileEntry.size > 0) {
        file = fileEntry;
      }
    } else {
      const body = await req.json();
      if (body.title !== undefined) updateData.title = String(body.title).trim();
      if (body.description !== undefined) {
        updateData.description = body.description ? String(body.description).trim() : null;
      }
      if (body.type !== undefined) {
        updateData.type = String(body.type).toUpperCase() === "VIDEO" ? "VIDEO" : "IMAGE";
      }
      if (body.category !== undefined) updateData.category = String(body.category).trim();
      if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
      if (body.displayOrder !== undefined) updateData.displayOrder = parseInt(String(body.displayOrder), 10) || 0;
      if (body.mediaUrl !== undefined) rawMediaUrl = String(body.mediaUrl || "").trim();
    }

    const nextType = updateData.type || existing.type;

    if (file) {
      if (nextType === "VIDEO") {
        const savedPath = await saveLocalGalleryVideo(file);
        await deleteLocalGalleryVideo(existing.mediaUrl);
        updateData.mediaUrl = savedPath;
        updateData.videoSource = "LOCAL";
        updateData.thumbnailUrl = null;
      } else {
        await deleteLocalGalleryVideo(existing.mediaUrl);
        updateData.mediaUrl = await processGalleryImageInput(file);
        updateData.videoSource = null;
        updateData.thumbnailUrl = null;
      }
    } else if (rawMediaUrl && !rawMediaUrl.startsWith("/api/gallery/")) {
      if (nextType === "VIDEO") {
        await deleteLocalGalleryVideo(existing.mediaUrl);
        updateData.mediaUrl = rawMediaUrl;
        updateData.videoSource = "URL";
        updateData.thumbnailUrl = parseVideoUrl(rawMediaUrl).thumbnailUrl;
      } else {
        await deleteLocalGalleryVideo(existing.mediaUrl);
        updateData.mediaUrl = await processGalleryImageInput(rawMediaUrl);
        updateData.videoSource = null;
        updateData.thumbnailUrl = null;
      }
    }

    const updated = await prisma.galleryItem.update({
      where: { id },
      data: updateData,
    });

    invalidateImageCache(`gallery:${id}`);
    revalidatePath("/gallery");
    revalidatePath("/admin/gallery");

    return NextResponse.json(serializeGalleryItem(updated));
  } catch (error: any) {
    console.error("[ADMIN_GALLERY_PATCH]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update gallery item" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await props.params;
    const deleted = await prisma.galleryItem.delete({
      where: { id },
      select: { mediaUrl: true },
    });

    await deleteLocalGalleryVideo(deleted.mediaUrl);
    invalidateImageCache(`gallery:${id}`);
    revalidatePath("/gallery");
    revalidatePath("/admin/gallery");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ADMIN_GALLERY_DELETE]", error);
    return NextResponse.json({ error: "Failed to delete gallery item" }, { status: 500 });
  }
}
