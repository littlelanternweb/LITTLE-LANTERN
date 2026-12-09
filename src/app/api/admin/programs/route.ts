import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function makeSlug(title: string) {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "program";
  return `${base}-${Date.now().toString(36)}`;
}

function isAuthorized(session: any, perm: string) {
  const role = (session?.user as any)?.role;
  return Boolean(session?.user && (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, perm)));
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session, PERMISSIONS.PROGRAMS_VIEW)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [programs, imageIds, seatRows] = await Promise.all([
      prisma.program.findMany({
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
        orderBy: [{ displayOrder: "asc" }, { startDate: "asc" }],
      }),
      prisma.program.findMany({
        where: { imageUrl: { not: null } },
        select: { id: true },
      }),
      prisma.programBooking.groupBy({
        by: ["programId"],
        where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
        _sum: { seatsBooked: true },
      }),
    ]);

    const imgSet = new Set(imageIds.map((p) => p.id));
    const seatsMap = new Map(seatRows.map((r) => [r.programId, r._sum.seatsBooked || 0]));

    return NextResponse.json(
      programs.map((p) => ({
        ...p,
        imageUrl: imgSet.has(p.id) ? `/api/programs/${p.id}/image` : null,
        bookedSeats: seatsMap.get(p.id) || 0,
      }))
    );
  } catch (error) {
    console.error("Error fetching programs:", error);
    return NextResponse.json({ error: "Error fetching programs" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session, PERMISSIONS.PROGRAMS_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const title = (body.title || "").trim();
    const description = (body.description || "").trim();
    if (!title || !description || !body.startDate) {
      return NextResponse.json({ error: "Title, start date, and description are required." }, { status: 400 });
    }

    const program = await prisma.program.create({
      data: {
        title,
        slug: makeSlug(title),
        category: (body.category || "Workshop").trim(),
        description,
        highlights: body.highlights ? String(body.highlights).trim() : null,
        ageGroup: body.ageGroup ? String(body.ageGroup).trim() : null,
        mode: (body.mode || "In-Person").trim(),
        venue: (body.venue || "My Lantern Centre, Wandoor").trim(),
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : null,
        scheduleText: body.scheduleText ? String(body.scheduleText).trim() : null,
        fee: Math.max(0, Number(body.fee) || 0),
        totalSeats: Math.max(1, parseInt(body.totalSeats, 10) || 30),
        imageUrl: body.imageUrl || null,
        isActive: body.isActive ?? true,
        displayOrder: parseInt(body.displayOrder, 10) || 0,
      },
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

    revalidatePath("/programs");
    revalidatePath("/admin/programs");

    return NextResponse.json({
      ...program,
      imageUrl: body.imageUrl ? `/api/programs/${program.id}/image` : null,
      bookedSeats: 0,
    });
  } catch (error) {
    console.error("Error creating program:", error);
    return NextResponse.json({ error: "Error creating program" }, { status: 500 });
  }
}
