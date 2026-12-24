import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { serializeGalleryItem } from "@/lib/gallery-media";
import { GalleryAdminClient } from "./GalleryAdminClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gallery Management | My Lantern Admin",
};

export default async function AdminGalleryPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;

  if (
    !session?.user ||
    (role !== "SUPER_ADMIN" &&
      role !== "ADMIN" &&
      !hasPermission(role, PERMISSIONS.GALLERY_VIEW))
  ) {
    redirect("/admin");
  }

  const items = await prisma.galleryItem.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
  });

  return <GalleryAdminClient initialItems={items.map(serializeGalleryItem)} />;
}
