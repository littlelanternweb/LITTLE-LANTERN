import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function DELETE(
  _request: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Super Admin access only" },
        { status: 403 }
      );
    }

    const { id } = await props.params;
    await prisma.specialistPayout.delete({ where: { id } });

    revalidatePath("/admin/accounting");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete specialist payout:", error);
    return NextResponse.json(
      { error: "Failed to delete payout record" },
      { status: 500 }
    );
  }
}
