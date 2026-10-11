"use server";

import { prisma } from "@/lib/db";

export async function getSpecialists(searchParams?: { service?: string; q?: string; category?: string }) {
  const where: any = { isActive: true };

  if (searchParams?.service) {
    where.services = {
      some: { slug: searchParams.service }
    };
  }
  
  if (searchParams?.category) {
    const cat = searchParams.category;
    let categoryMatches: any[] = [];

    if (cat === 'General Counsellor') {
      categoryMatches = [
        { category: { in: ['General Counsellor', 'Counsellor', 'Consultant'] } },
        { designation: 'General Counsellor' }
      ];
    } else if (cat === 'Special / Remedial Educator') {
      categoryMatches = [
        { category: { in: ['Special / Remedial Educator', 'Special or Remedial Educator'] } },
        { designation: { in: ['Special Educator', 'Remedial Teacher'] } }
      ];
    } else if (cat === 'Teacher / Faculty ( KG to 10)') {
      categoryMatches = [
        { category: { in: ['Teacher / Faculty ( KG to 10)', 'Teacher / Faculty', 'Teacher'] } },
        { designation: 'Remedial Teacher' }
      ];
    } else {
      categoryMatches = [
        { category: cat },
        { designation: cat }
      ];
    }

    where.OR = categoryMatches;
  }

  if (searchParams?.q) {
    const q = searchParams.q;
    const searchConditions = [
      { name: { contains: q, mode: 'insensitive' } },
      { designation: { contains: q, mode: 'insensitive' } },
      { category: { contains: q, mode: 'insensitive' } },
      { specialization: { contains: q, mode: 'insensitive' } },
      { qualifications: { contains: q, mode: 'insensitive' } }
    ];

    if (where.OR) {
      where.AND = [
        { OR: where.OR },
        { OR: searchConditions }
      ];
      delete where.OR;
    } else {
      where.OR = searchConditions;
    }
  }

  return await prisma.specialist.findMany({
    where,
    include: {
      services: true,
    },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }]
  });
}

export async function getSpecialistById(id: string) {
  return await prisma.specialist.findUnique({
    where: { id, isActive: true },
    include: {
      services: true,
      availability: true,
    }
  });
}
