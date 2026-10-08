import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import PostersClient from "./PostersClient";

export default async function PostersPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/admin/login");
  }

  const postersRaw = await prisma.poster.findMany({
    orderBy: { displayOrder: "asc" },
  });

  const posters = postersRaw.map(p => ({
    ...p,
    imageUrl: p.imageUrl ? `/api/posters/${p.id}/image` : null
  }));

  return <PostersClient initialPosters={posters} />;
}
