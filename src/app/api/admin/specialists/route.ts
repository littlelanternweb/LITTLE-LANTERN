import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import {
  canManageSpecialists,
  parseSpecialistRequest,
  saveSpecialistData,
} from "@/lib/specialist-mutation";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || !canManageSpecialists(role, hasPermission, PERMISSIONS.SPECIALISTS_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, file } = await parseSpecialistRequest(req);
    const result = await saveSpecialistData(null, data, file);
    return NextResponse.json(result, { status: 201 });
  } catch (error: any) {
    console.error("[SPECIALIST_POST]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create specialist" },
      { status: 500 }
    );
  }
}
