import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session?.user || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.SETTINGS_MANAGE))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const posters = await prisma.poster.findMany({
      select: {
        id: true,
        title: true,
        displayOrder: true,
        isActive: true,
        duration: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { displayOrder: "asc" },
    });
    return NextResponse.json(posters.map(p => ({ ...p, imageUrl: `/api/posters/${p.id}/image` })));
  } catch (error) {
    return NextResponse.json({ error: "Error fetching posters" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session?.user || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.SETTINGS_MANAGE))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { title, imageUrl, isActive, displayOrder, duration } = body;

    const poster = await prisma.poster.create({
      data: {
        title: title || "New Poster",
        imageUrl,
        isActive: isActive ?? true,
        displayOrder: displayOrder ?? 0,
        duration: duration ?? 5000,
      },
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

    revalidatePath("/");
    revalidatePath("/admin/posters");

    return NextResponse.json({ ...poster, imageUrl: `/api/posters/${poster.id}/image` });
  } catch (error) {
    console.error("Error creating poster:", error);
    return NextResponse.json({ error: "Error creating poster" }, { status: 500 });
  }
}
