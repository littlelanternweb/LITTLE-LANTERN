import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { invalidateImageCache } from "@/lib/image-cache";

function isAuthorized(session: any) {
  const role = (session?.user as any)?.role;
  return Boolean(session?.user && (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, PERMISSIONS.PROGRAMS_MANAGE)));
}

export async function PUT(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const updateData: any = {};

    if (body.title !== undefined) updateData.title = String(body.title).trim();
    if (body.category !== undefined) updateData.category = String(body.category).trim();
    if (body.description !== undefined) updateData.description = String(body.description).trim();
    if (body.highlights !== undefined) updateData.highlights = body.highlights ? String(body.highlights).trim() : null;
    if (body.ageGroup !== undefined) updateData.ageGroup = body.ageGroup ? String(body.ageGroup).trim() : null;
    if (body.mode !== undefined) updateData.mode = String(body.mode).trim();
    if (body.venue !== undefined) updateData.venue = String(body.venue).trim();
    if (body.startDate !== undefined) updateData.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) updateData.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.scheduleText !== undefined) updateData.scheduleText = body.scheduleText ? String(body.scheduleText).trim() : null;
    if (body.fee !== undefined) updateData.fee = Math.max(0, Number(body.fee) || 0);
    if (body.totalSeats !== undefined) updateData.totalSeats = Math.max(1, parseInt(body.totalSeats, 10) || 1);
    if (body.isActive !== undefined) updateData.isActive = Boolean(body.isActive);
    if (body.displayOrder !== undefined) updateData.displayOrder = parseInt(body.displayOrder, 10) || 0;
    if (body.imageUrl !== undefined) updateData.imageUrl = body.imageUrl || null;

    const program = await prisma.program.update({
      where: { id: params.id },
      data: updateData,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        description: true,
        highlights: true,
        ageGroup: true,
        mode: true,
        venue: true,
        startDate: true,
        endDate: true,
        scheduleText: true,
        fee: true,
        totalSeats: true,
        isActive: true,
        displayOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (body.imageUrl !== undefined) {
      invalidateImageCache(`program:${params.id}`);
    }

    const hasImg = await prisma.program.count({ where: { id: params.id, imageUrl: { not: null } } });

    revalidatePath("/programs");
    revalidatePath(`/programs/${params.id}`);
    revalidatePath("/admin/programs");

    return NextResponse.json({
      ...program,
      imageUrl: hasImg > 0 ? `/api/programs/${program.id}/image` : null,
    });
  } catch (error) {
    console.error("Error updating program:", error);
    return NextResponse.json({ error: "Error updating program" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await prisma.program.delete({ where: { id: params.id } });
    invalidateImageCache(`program:${params.id}`);

    revalidatePath("/programs");
    revalidatePath("/admin/programs");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting program:", error);
    return NextResponse.json({ error: "Error deleting program" }, { status: 500 });
  }
}
