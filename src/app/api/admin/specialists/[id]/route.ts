import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { invalidateImageCache } from "@/lib/image-cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.SPECIALISTS_MANAGE))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();

    const updated = await prisma.specialist.update({
      where: { id },
      data: { imageUrl: body.imageUrl ? String(body.imageUrl) : null },
      select: { id: true },
    });

    invalidateImageCache(`specialist:${id}`);
    revalidatePath("/");
    revalidatePath("/admin/specialists");
    revalidatePath("/specialists");
    revalidatePath(`/specialists/${id}`);

    return NextResponse.json({
      success: true,
      imageUrl: body.imageUrl ? `/api/specialists/${updated.id}/image?v=${Date.now()}` : null,
    });
  } catch (error) {
    console.error("[SPECIALIST_PHOTO_PATCH]", error);
    return NextResponse.json({ error: "Failed to update specialist photo" }, { status: 500 });
  }
}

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

    const specialist = await prisma.specialist.findUnique({ where: { id } });
    if (!specialist) {
      return new NextResponse("Specialist not found", { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      const apps = await tx.appointment.findMany({ where: { specialistId: id }, select: { id: true } });
      const appIds = apps.map(a => a.id);
      
      if (appIds.length > 0) {
        await tx.payment.deleteMany({ where: { appointmentId: { in: appIds } } });
        await tx.transaction.deleteMany({ where: { appointmentId: { in: appIds } } });
        await tx.invoice.deleteMany({ where: { appointmentId: { in: appIds } } });
      }

      await tx.appointment.deleteMany({ where: { specialistId: id } });
      await tx.availability.deleteMany({ where: { specialistId: id } });
      await tx.lockedSlot.deleteMany({ where: { specialistId: id } });
      await tx.slotHold.deleteMany({ where: { specialistId: id } });
      await tx.subscriptionLog.deleteMany({ where: { specialistId: id } });

      await tx.jobApplication.updateMany({
        where: {
          OR: [
            { convertedSpecialistId: id },
            ...(specialist.userId ? [{ convertedUserId: specialist.userId }] : [])
          ]
        },
        data: { convertedSpecialistId: null, convertedUserId: null }
      });

      // Disconnect services to prevent foreign key errors
      await tx.specialist.update({
        where: { id },
        data: { services: { set: [] } }
      });

      await tx.specialist.delete({ where: { id } });

      if (specialist.userId) {
        await tx.user.deleteMany({ where: { id: specialist.userId } });
      }
    });

    invalidateImageCache(`specialist:${id}`);
    revalidatePath("/admin/specialists");
    revalidatePath("/specialists");
    revalidatePath("/admin/users");
    revalidatePath("/admin");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[SPECIALIST_DELETE]", error);
    return new NextResponse("Internal Error", { status: 500 });
  }
}
