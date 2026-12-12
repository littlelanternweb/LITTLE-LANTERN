import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function isAuthorized(session: any) {
  const role = (session?.user as any)?.role;
  return Boolean(session?.user && (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, PERMISSIONS.PROGRAMS_VIEW)));
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const enquiries = await prisma.institutionEnquiry.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(enquiries);
  } catch (error) {
    console.error("Error fetching institution enquiries:", error);
    return NextResponse.json({ error: "Error fetching enquiries" }, { status: 500 });
  }
}
