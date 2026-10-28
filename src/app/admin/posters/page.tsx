import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import PostersClient from "./PostersClient";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function PostersPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  
  if (!session?.user || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.SETTINGS_MANAGE))) {
    redirect("/admin/login");
  }

  const postersRaw = await prisma.poster.findMany({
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

  const posters = postersRaw.map(p => ({
    ...p,
    imageUrl: `/api/posters/${p.id}/image`
  }));

  return <PostersClient initialPosters={posters} />;
}
