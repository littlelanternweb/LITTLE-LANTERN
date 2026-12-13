import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { invalidateImageCache } from "@/lib/image-cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { hashImageString, processSpecialistImage } from "@/lib/specialist-image";
import {
  canManageSpecialists,
  parseSpecialistRequest,
  revalidateSpecialistPaths,
  saveSpecialistData,
} from "@/lib/specialist-mutation";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || !canManageSpecialists(role, hasPermission, PERMISSIONS.SPECIALISTS_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { data, file } = await parseSpecialistRequest(req);
    const result = await saveSpecialistData(id, data, file);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[SPECIALIST_PUT]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update specialist" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || !canManageSpecialists(role, hasPermission, PERMISSIONS.SPECIALISTS_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const contentType = req.headers.get("content-type") || "";

    let rawImageInput: File | string | null = null;
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const fileEntry = formData.get("file");
      if (fileEntry instanceof File && fileEntry.size > 0) {
        rawImageInput = fileEntry;
      } else if (typeof formData.get("imageUrl") === "string") {
        rawImageInput = formData.get("imageUrl") as string;
      }
    } else {
      const body = await req.json();
      rawImageInput = body.imageUrl ?? null;
    }

    const processedImage = await processSpecialistImage(rawImageInput);
    if (processedImage === undefined) {
      return NextResponse.json({ error: "No valid photo provided" }, { status: 400 });
    }

    const updated = await prisma.specialist.update({
      where: { id },
      data: { imageUrl: processedImage },
      select: { id: true, imageUrl: true },
    });

    invalidateImageCache(`specialist:${id}`);
    revalidateSpecialistPaths(id);

    return NextResponse.json({
      success: true,
      imageUrl: updated.imageUrl
        ? `/api/specialists/${updated.id}/image?v=${hashImageString(updated.imageUrl)}`
        : null,
    });
  } catch (error: any) {
    console.error("[SPECIALIST_PHOTO_PATCH]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update specialist photo" },
      { status: 500 }
    );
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
