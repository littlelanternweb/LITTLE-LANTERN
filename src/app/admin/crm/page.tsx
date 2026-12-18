import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { CrmClient } from "./CrmClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "CRM & Leads | My Lantern Admin",
};

export default async function AdminCrmPage() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;

  if (
    !session ||
    (role !== "SUPER_ADMIN" &&
      role !== "ADMIN" &&
      !hasPermission(role, PERMISSIONS.CRM_VIEW))
  ) {
    redirect("/admin");
  }

  const leads = await prisma.lead.findMany({
    orderBy: { createdAt: "desc" },
  });

  return <CrmClient initialLeads={leads} />;
}
