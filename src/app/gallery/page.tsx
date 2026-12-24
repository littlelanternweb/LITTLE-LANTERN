import { Metadata } from "next";
import { prisma } from "@/lib/db";
import { serializeGalleryItem } from "@/lib/gallery-media";
import { GalleryClient } from "./GalleryClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery | Photos & Videos | My Lantern, Kerala",
  description:
    "View photos and videos of workshops, therapy spaces, special education activities, and events at My Lantern Child & Family Consultation Centre in Wandoor, Kerala.",
  alternates: {
    canonical: "https://www.mylantern.in/gallery",
  },
};

export default async function GalleryPage() {
  const items = await prisma.galleryItem.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });

  return <GalleryClient items={items.map(serializeGalleryItem)} />;
}
