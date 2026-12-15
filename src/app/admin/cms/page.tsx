import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { getAllCmsData } from "@/lib/cms";
import { CmsAdminClient } from "./CmsAdminClient";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/admin/login");
  }

  const role = (session.user as any)?.role;
  if (
    role !== "SUPER_ADMIN" &&
    role !== "ADMIN" &&
    !hasPermission(role, PERMISSIONS.SETTINGS_MANAGE)
  ) {
    redirect("/admin");
  }

  const initialData = await getAllCmsData();
  return <CmsAdminClient initialData={initialData} />;
}
