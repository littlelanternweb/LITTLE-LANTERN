import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

function canManageCrm(session: any) {
  const role = (session?.user as any)?.role;
  return Boolean(
    session?.user &&
      (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, PERMISSIONS.CRM_MANAGE))
  );
}

export async function PATCH(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!canManageCrm(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await props.params;
    const body = await req.json();
    const updateData: any = {};

    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.phone !== undefined) updateData.phone = String(body.phone).trim();
    if (body.email !== undefined) {
      updateData.email =
        body.email && String(body.email).trim()
          ? String(body.email).trim().toLowerCase()
          : null;
    }
    if (body.childName !== undefined) {
      updateData.childName =
        body.childName && String(body.childName).trim()
          ? String(body.childName).trim()
          : null;
    }
    if (body.childAge !== undefined) {
      updateData.childAge =
        body.childAge !== "" && body.childAge !== null
          ? parseInt(body.childAge, 10) || null
          : null;
    }
    if (body.interest !== undefined) updateData.interest = String(body.interest).trim();
    if (body.source !== undefined) updateData.source = String(body.source).trim();
    if (body.status !== undefined) updateData.status = String(body.status).trim();
    if (body.followUpDate !== undefined) {
      updateData.followUpDate = body.followUpDate ? new Date(body.followUpDate) : null;
    }
    if (body.notes !== undefined) {
      updateData.notes =
        body.notes && String(body.notes).trim() ? String(body.notes).trim() : null;
    }
    if (body.assignedToName !== undefined) {
      updateData.assignedToName =
        body.assignedToName && String(body.assignedToName).trim()
          ? String(body.assignedToName).trim()
          : null;
    }

    const lead = await prisma.lead.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/admin/crm");
    return NextResponse.json(lead);
  } catch (error) {
    console.error("[LEAD_PATCH]", error);
    return NextResponse.json({ error: "Failed to update lead" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!canManageCrm(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await props.params;
    await prisma.lead.delete({ where: { id } });

    revalidatePath("/admin/crm");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[LEAD_DELETE]", error);
    return NextResponse.json({ error: "Failed to delete lead" }, { status: 500 });
  }
}
