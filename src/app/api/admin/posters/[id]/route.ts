import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { invalidateImageCache } from "@/lib/image-cache";

export async function PUT(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session?.user || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.SETTINGS_MANAGE))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const poster = await prisma.poster.update({
      where: { id: params.id },
      data: body,
      select: {
        id: true,
        title: true,
        displayOrder: true,
        isActive: true,
        duration: true,
        createdAt: true,
        updatedAt: true,
      }
    });

    invalidateImageCache(`poster:${params.id}`);
    revalidatePath("/");
    revalidatePath("/admin/posters");

    return NextResponse.json({ ...poster, imageUrl: `/api/posters/${poster.id}/image` });
  } catch (error) {
    console.error("Error updating poster:", error);
    return NextResponse.json({ error: "Error updating poster" }, { status: 500 });
  }
}

export async function DELETE(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session?.user || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.SETTINGS_MANAGE))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await prisma.poster.delete({
      where: { id: params.id },
    });

    invalidateImageCache(`poster:${params.id}`);
    revalidatePath("/");
    revalidatePath("/admin/posters");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting poster:", error);
    return NextResponse.json({ error: "Error deleting poster" }, { status: 500 });
  }
}
