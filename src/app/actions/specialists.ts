"use server";

import { prisma } from "@/lib/db";

export async function getSpecialists(searchParams?: { service?: string; q?: string; category?: string }) {
  const where: any = { isActive: true };

  if (searchParams?.service) {
    const s = searchParams.service.toLowerCase();
    if (s === 'remedial-education' || s === 'remedial-teaching') {
      where.OR = [
        { services: { some: { slug: { in: ['remedial-education', 'remedial-teaching'] } } } },
        { designation: { contains: 'Remedial', mode: 'insensitive' } },
        { category: { contains: 'Remedial', mode: 'insensitive' } },
        { category: { in: ['Teacher / Faculty ( KG to 10)', 'Special / Remedial Educator'] } }
      ];
    } else if (s === 'special-education') {
      where.OR = [
        { services: { some: { slug: 'special-education' } } },
        { designation: { contains: 'Special Educator', mode: 'insensitive' } },
        { category: { contains: 'Special', mode: 'insensitive' } },
        { category: { in: ['Learning Support Specialist', 'Special / Remedial Educator'] } }
      ];
    } else if (s === 'learning-disability-support' || s === 'learning-assessment') {
      where.OR = [
        { services: { some: { slug: s } } },
        { designation: { in: ['Special Educator', 'Remedial Teacher'] } },
        { category: { in: ['Learning Support Specialist', 'Special / Remedial Educator'] } }
      ];
    } else {
      where.services = {
        some: { slug: searchParams.service }
      };
    }
  }
  
  if (searchParams?.category) {
    const cat = searchParams.category;
    let categoryMatches: any[] = [];

    if (cat === 'General Counsellor') {
      categoryMatches = [
        { category: { in: ['General Counsellor', 'Counsellor', 'Consultant'] } },
        { designation: 'General Counsellor' }
      ];
    } else if (cat === 'Special Educator') {
      categoryMatches = [
        { designation: { contains: 'Special Educator', mode: 'insensitive' } },
        { category: { in: ['Special Educator', 'Special / Remedial Educator', 'Learning Support Specialist'] } }
      ];
    } else if (cat === 'Remedial Teacher') {
      categoryMatches = [
        { designation: { contains: 'Remedial', mode: 'insensitive' } },
        { category: { in: ['Remedial Teacher', 'Special / Remedial Educator', 'Teacher / Faculty ( KG to 10)'] } }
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

    if (where.OR) {
      where.AND = [
        { OR: where.OR },
        { OR: categoryMatches }
      ];
      delete where.OR;
    } else {
      where.OR = categoryMatches;
    }
  }

  if (searchParams?.q) {
    const q = searchParams.q;
    const searchConditions = [
      { name: { contains: q, mode: 'insensitive' } },
      { designation: { contains: q, mode: 'insensitive' } },
      { category: { contains: q, mode: 'insensitive' } },
      { specialization: { contains: q, mode: 'insensitive' } },
      { qualifications: { contains: q, mode: 'insensitive' } },
      { bio: { contains: q, mode: 'insensitive' } },
      { services: { some: { name: { contains: q, mode: 'insensitive' } } } }
    ];

    if (where.AND) {
      where.AND.push({ OR: searchConditions });
    } else if (where.OR) {
      where.AND = [
        { OR: where.OR },
        { OR: searchConditions }
      ];
      delete where.OR;
    } else {
      where.OR = searchConditions;
    }
  }

  const [specialists, imageIds] = await Promise.all([
    prisma.specialist.findMany({
      where,
      select: {
        id: true,
        name: true,
        designation: true,
        qualifications: true,
        experience: true,
        languages: true,
        bio: true,
        category: true,
        specialization: true,
        consultationType: true,
        consultationFee: true,
        isActive: true,
        advanceAmount: true,
        email: true,
        status: true,
        userId: true,
        displayOrder: true,
        subscriptionStatus: true,
        services: {
          select: { id: true, name: true, slug: true, description: true }
        },
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }]
    }),
    prisma.specialist.findMany({
      where: { ...where, imageUrl: { not: null } },
      select: { id: true }
    }),
  ]);

  const hasImageSet = new Set(imageIds.map((item) => item.id));
  return specialists.map((s) => ({
    ...s,
    imageUrl: hasImageSet.has(s.id) ? `/api/specialists/${s.id}/image` : null,
  }));
}

export async function getSpecialistById(id: string) {
  const [specialist, imageCount] = await Promise.all([
    prisma.specialist.findUnique({
      where: { id, isActive: true },
      select: {
        id: true,
        name: true,
        designation: true,
        qualifications: true,
        experience: true,
        languages: true,
        bio: true,
        category: true,
        specialization: true,
        consultationType: true,
        consultationFee: true,
        isActive: true,
        advanceAmount: true,
        email: true,
        status: true,
        userId: true,
        displayOrder: true,
        subscriptionStatus: true,
        services: {
          select: { id: true, name: true, slug: true, description: true }
        },
        availability: true,
      }
    }),
    prisma.specialist.count({
      where: { id, isActive: true, imageUrl: { not: null } }
    })
  ]);

  if (!specialist) return null;

  return {
    ...specialist,
    imageUrl: imageCount > 0 ? `/api/specialists/${specialist.id}/image` : null,
  };
}
