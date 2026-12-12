import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Super Admin access only" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const specialistId = String(body.specialistId || "").trim();
    const amount = Number(body.amount);
    const method = String(body.method || "CASH").trim();
    const reference = body.reference ? String(body.reference).trim() : null;
    const notes = body.notes ? String(body.notes).trim() : null;
    const paidAt = body.paidAt ? new Date(body.paidAt) : new Date();

    if (!specialistId) {
      return NextResponse.json(
        { error: "Specialist is required" },
        { status: 400 }
      );
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    const specialist = await prisma.specialist.findUnique({
      where: { id: specialistId },
      select: { id: true, name: true },
    });

    if (!specialist) {
      return NextResponse.json(
        { error: "Specialist not found" },
        { status: 404 }
      );
    }

    const payout = await prisma.specialistPayout.create({
      data: {
        specialistId,
        amount,
        method,
        reference,
        notes,
        paidAt: isNaN(paidAt.getTime()) ? new Date() : paidAt,
        recordedBy: (session.user as any)?.name || (session.user as any)?.email || "Super Admin",
      },
      include: {
        specialist: {
          select: { id: true, name: true, designation: true },
        },
      },
    });

    revalidatePath("/admin/accounting");
    return NextResponse.json(payout, { status: 201 });
  } catch (error) {
    console.error("Failed to record specialist payout:", error);
    return NextResponse.json(
      { error: "Failed to record specialist payout" },
      { status: 500 }
    );
  }
}
