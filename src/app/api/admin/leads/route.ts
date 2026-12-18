import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

function canAccessCrm(session: any, perm: string) {
  const role = (session?.user as any)?.role;
  return Boolean(session?.user && (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, perm)));
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!canAccessCrm(session, PERMISSIONS.CRM_VIEW)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const leads = await prisma.lead.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(leads);
  } catch (error) {
    console.error("[LEADS_GET]", error);
    return NextResponse.json({ error: "Failed to fetch leads" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!canAccessCrm(session, PERMISSIONS.CRM_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();

    if (!name || !phone) {
      return NextResponse.json({ error: "Lead name and phone number are required." }, { status: 400 });
    }

    const lead = await prisma.lead.create({
      data: {
        name,
        phone,
        email: body.email && String(body.email).trim() ? String(body.email).trim().toLowerCase() : null,
        childName: body.childName && String(body.childName).trim() ? String(body.childName).trim() : null,
        childAge: body.childAge !== undefined && body.childAge !== "" ? parseInt(body.childAge, 10) || null : null,
        interest: String(body.interest || "Consultation").trim(),
        source: String(body.source || "Walk-In").trim(),
        status: String(body.status || "NEW").trim(),
        followUpDate: body.followUpDate ? new Date(body.followUpDate) : null,
        notes: body.notes && String(body.notes).trim() ? String(body.notes).trim() : null,
        assignedToName: body.assignedToName && String(body.assignedToName).trim() ? String(body.assignedToName).trim() : null,
        createdByName: (session?.user as any)?.name || "Staff",
      },
    });

    revalidatePath("/admin/crm");
    return NextResponse.json(lead, { status: 201 });
  } catch (error) {
    console.error("[LEADS_POST]", error);
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
  }
}
