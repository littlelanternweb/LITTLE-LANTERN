import { prisma } from "@/lib/db";
import { CareersClient } from "@/components/careers/CareersClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Become Our Faculty | Special Educator & Remedial Teacher Careers | My Lantern",
  description: "Join My Lantern in Wandoor, Kerala as a Special Educator, Remedial Teacher, Child Psychologist, or Speech Therapist. Apply now to join our multidisciplinary team.",
  keywords: [
    "Special Educator Jobs Kerala", "Remedial Teacher Jobs Kerala", "Special Educator Careers Wandoor",
    "Remedial Teaching Careers", "Psychologist Jobs Kerala", "Careers My Lantern"
  ],
};

export default async function CareersPage() {
  const openings = await prisma.jobOpening.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
  });

  return <CareersClient initialOpenings={openings} />;
}
