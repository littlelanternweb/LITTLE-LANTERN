import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function isAuthorized(session: any) {
  const role = (session?.user as any)?.role;
  return Boolean(session?.user && (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, PERMISSIONS.PROGRAMS_MANAGE)));
}

export async function PUT(req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const updateData: any = {};
    if (body.status !== undefined) updateData.status = body.status;
    if (body.paymentStatus !== undefined) updateData.paymentStatus = body.paymentStatus;
    if (body.notes !== undefined) updateData.notes = body.notes;

    const booking = await prisma.programBooking.update({
      where: { id: params.id },
      data: updateData,
      include: {
        program: {
          select: { id: true, title: true, category: true, startDate: true, fee: true },
        },
      },
    });

    revalidatePath("/programs");
    revalidatePath(`/programs/${booking.programId}`);
    revalidatePath("/admin/programs");

    return NextResponse.json(booking);
  } catch (error) {
    console.error("Error updating program booking:", error);
    return NextResponse.json({ error: "Error updating program booking" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, props: { params: Promise<{ id: string }> }) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const booking = await prisma.programBooking.delete({
      where: { id: params.id },
      select: { programId: true },
    });

    revalidatePath("/programs");
    revalidatePath(`/programs/${booking.programId}`);
    revalidatePath("/admin/programs");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting program booking:", error);
    return NextResponse.json({ error: "Error deleting program booking" }, { status: 500 });
  }
}
