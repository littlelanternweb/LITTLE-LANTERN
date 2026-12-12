import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { ProgramsAdminClient } from "./ProgramsAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminProgramsPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;

  if (!session?.user || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.PROGRAMS_VIEW))) {
    redirect("/admin/login");
  }

  const [programsRaw, imageIds, seatRows, bookingsRaw, enquiriesRaw] = await Promise.all([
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
    prisma.programBooking.findMany({
      include: {
        program: {
          select: { id: true, title: true, category: true, startDate: true, fee: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.institutionEnquiry.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const imgSet = new Set(imageIds.map((p) => p.id));
  const seatsMap = new Map(seatRows.map((r) => [r.programId, r._sum.seatsBooked || 0]));

  const initialPrograms = programsRaw.map((p) => ({
    ...p,
    startDate: p.startDate.toISOString(),
    endDate: p.endDate ? p.endDate.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    imageUrl: imgSet.has(p.id) ? `/api/programs/${p.id}/image` : null,
    bookedSeats: seatsMap.get(p.id) || 0,
  }));

  const initialBookings = bookingsRaw.map((b) => ({
    ...b,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
    program: {
      ...b.program,
      startDate: b.program.startDate.toISOString(),
    },
  }));

  const initialEnquiries = enquiriesRaw.map((e) => ({
    ...e,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  }));

  return (
    <ProgramsAdminClient
      initialPrograms={initialPrograms}
      initialBookings={initialBookings}
      initialEnquiries={initialEnquiries}
    />
  );
}
