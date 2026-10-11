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
    if (session.user.id === id) {
      return new NextResponse("Cannot delete yourself", { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      // Unlink job applications
      await tx.jobApplication.updateMany({
        where: { convertedUserId: id },
        data: { convertedUserId: null }
      });

      // Delete any linked specialist and their sub-records
      const user = await tx.user.findUnique({ where: { id }, include: { specialist: true } });
      if (user?.specialist) {
        const specId = user.specialist.id;
        const apps = await tx.appointment.findMany({ where: { specialistId: specId }, select: { id: true } });
        const appIds = apps.map(a => a.id);
        
        if (appIds.length > 0) {
          await tx.payment.deleteMany({ where: { appointmentId: { in: appIds } } });
          await tx.transaction.deleteMany({ where: { appointmentId: { in: appIds } } });
          await tx.invoice.deleteMany({ where: { appointmentId: { in: appIds } } });
        }

        await tx.appointment.deleteMany({ where: { specialistId: specId } });
        await tx.availability.deleteMany({ where: { specialistId: specId } });
        await tx.lockedSlot.deleteMany({ where: { specialistId: specId } });
        await tx.slotHold.deleteMany({ where: { specialistId: specId } });
        await tx.subscriptionLog.deleteMany({ where: { specialistId: specId } });

        await tx.jobApplication.updateMany({
          where: { convertedSpecialistId: specId },
          data: { convertedSpecialistId: null }
        });

        await tx.specialist.update({
          where: { id: specId },
          data: { services: { set: [] } }
        });

        await tx.specialist.delete({ where: { id: specId } });
      }

      await tx.user.delete({ where: { id } });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[USER_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
