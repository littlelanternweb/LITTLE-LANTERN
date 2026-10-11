import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = session?.user?.role;
    if (!session || (role !== "SUPER_ADMIN" && role !== "ADMIN")) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { id } = await params;

    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { appointmentId: id } }),
      prisma.transaction.deleteMany({ where: { appointmentId: id } }),
      prisma.invoice.deleteMany({ where: { appointmentId: id } }),
      prisma.appointment.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[APPOINTMENT_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
