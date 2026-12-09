import { prisma } from "@/lib/db";

export async function getActivePrograms(filters?: { q?: string; category?: string }) {
  const where: any = { isActive: true };

  if (filters?.category && filters.category !== "All") {
    where.category = filters.category;
  }

  if (filters?.q) {
    const q = filters.q.trim();
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { ageGroup: { contains: q, mode: "insensitive" } },
        { venue: { contains: q, mode: "insensitive" } },
      ];
    }
  }

  const [programs, imageIds, seatRows] = await Promise.all([
    prisma.program.findMany({
      where,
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
      },
      orderBy: [{ displayOrder: "asc" }, { startDate: "asc" }],
    }),
    prisma.program.findMany({
      where: { ...where, imageUrl: { not: null } },
      select: { id: true },
    }),
    prisma.programBooking.groupBy({
      by: ["programId"],
      where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
      _sum: { seatsBooked: true },
    }),
  ]);

  const imageSet = new Set(imageIds.map((p) => p.id));
  const seatsMap = new Map(seatRows.map((r) => [r.programId, r._sum.seatsBooked || 0]));

  return programs.map((p) => {
    const bookedSeats = seatsMap.get(p.id) || 0;
    const availableSeats = Math.max(0, p.totalSeats - bookedSeats);
    return {
      ...p,
      imageUrl: imageSet.has(p.id) ? `/api/programs/${p.id}/image` : null,
      bookedSeats,
      availableSeats,
    };
  });
}

export async function getProgramByIdOrSlug(idOrSlug: string) {
  const program = await prisma.program.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      isActive: true,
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
    },
  });

  if (!program) return null;

  const [hasImg, seatAgg] = await Promise.all([
    prisma.program.count({ where: { id: program.id, imageUrl: { not: null } } }),
    prisma.programBooking.aggregate({
      where: { programId: program.id, status: { in: ["CONFIRMED", "COMPLETED"] } },
      _sum: { seatsBooked: true },
    }),
  ]);

  const bookedSeats = seatAgg._sum.seatsBooked || 0;
  const availableSeats = Math.max(0, program.totalSeats - bookedSeats);

  return {
    ...program,
    imageUrl: hasImg > 0 ? `/api/programs/${program.id}/image` : null,
    bookedSeats,
    availableSeats,
  };
}
