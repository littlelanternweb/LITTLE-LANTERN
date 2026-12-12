"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { invalidateImageCache } from "@/lib/image-cache";

export async function createSpecialist(data: any) {
  try {
    const { services, ...rest } = data;
    
    // Ensure numeric and optional fields are cleanly normalized
    rest.experience = Number(rest.experience) || 0;
    rest.consultationFee = Number(rest.consultationFee) || 0;
    rest.advanceAmount = Number(rest.advanceAmount) || 0;
    rest.payoutAmount = Number(rest.payoutAmount) || 0;
    rest.email = rest.email && String(rest.email).trim() ? String(rest.email).trim().toLowerCase() : null;
    if (!rest.imageUrl || (typeof rest.imageUrl === "string" && !rest.imageUrl.trim())) {
      rest.imageUrl = null;
    }
    if (!rest.designation || !rest.designation.trim()) {
      rest.designation = "Clinical Director";
    }
    
    const specialist = await prisma.specialist.create({
      data: {
        ...rest,
        ...(services && services.length > 0 && {
          services: {
            connect: services.map((id: string) => ({ id }))
          }
        })
      }
    });

    // Auto-create faculty user if active and email provided
    if (specialist.email && specialist.status === "ACTIVE" && !specialist.userId) {
      await setupFacultyUser(specialist);
    }

    invalidateImageCache(`specialist:${specialist.id}`);
    revalidatePath("/");
    revalidatePath("/admin/specialists");
    revalidatePath("/admin/accounting");
    revalidatePath("/specialists");
    revalidatePath(`/specialists/${specialist.id}`);
    return { success: true, id: specialist.id };
  } catch (error: any) {
    console.error("[SPECIALIST_CREATE]", error);
    return { error: error.message || "Failed to create specialist" };
  }
}

export async function updateSpecialist(id: string, data: any) {
  try {
    const { services, ...rest } = data;
    
    if (rest.experience !== undefined) rest.experience = Number(rest.experience) || 0;
    if (rest.consultationFee !== undefined) rest.consultationFee = Number(rest.consultationFee) || 0;
    if (rest.advanceAmount !== undefined) rest.advanceAmount = Number(rest.advanceAmount) || 0;
    if (rest.payoutAmount !== undefined) rest.payoutAmount = Number(rest.payoutAmount) || 0;
    if (rest.email !== undefined) {
      rest.email = rest.email && String(rest.email).trim() ? String(rest.email).trim().toLowerCase() : null;
    }
    if (!rest.designation || !rest.designation.trim()) {
      rest.designation = "Clinical Director";
    }
    
    // For simplicity, we just set the new services array (replacing old ones)
    const specialist = await prisma.specialist.update({
      where: { id },
      data: {
        ...rest,
        ...(services && {
          services: {
            set: services.map((serviceId: string) => ({ id: serviceId }))
          }
        })
      }
    });

    // Auto-create faculty user if they just became active or email was added
    if (specialist.email && specialist.status === "ACTIVE" && !specialist.userId) {
      await setupFacultyUser(specialist);
    }

    invalidateImageCache(`specialist:${id}`);
    revalidatePath("/");
    revalidatePath("/admin/specialists");
    revalidatePath("/admin/accounting");
    revalidatePath("/specialists");
    revalidatePath(`/specialists/${id}`);
    return { success: true };
  } catch (error: any) {
    console.error("[SPECIALIST_UPDATE]", error);
    return { error: error.message || "Failed to update specialist" };
  }
}

export async function updateSpecialistOrder(id: string, newOrder: number) {
  try {
    const target = await prisma.specialist.findUnique({ where: { id } });
    if (!target) return { error: "Not found" };

    const allSpecialists = await prisma.specialist.findMany({
      orderBy: { displayOrder: "asc" },
    });

    let others = allSpecialists.filter(s => s.id !== id);
    const targetIndex = Math.max(0, Math.min(newOrder - 1, others.length));
    others.splice(targetIndex, 0, target);

    await prisma.$transaction(
      others.map((s, idx) =>
        prisma.specialist.update({
          where: { id: s.id },
          data: { displayOrder: idx + 1 },
        })
      )
    );

    invalidateImageCache(`specialist:${id}`);
    revalidatePath("/");
    revalidatePath("/admin/specialists");
    revalidatePath("/specialists");
    revalidatePath(`/specialists/${id}`);
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Failed to update order" };
  }
}

export async function deleteSpecialist(id: string) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== "SUPER_ADMIN" && role !== "ADMIN")) {
      return { error: "Unauthorized access." };
    }

    const specialist = await prisma.specialist.findUnique({ where: { id } });
    if (!specialist) {
      return { error: "Specialist not found." };
    }

    const apps = await prisma.appointment.findMany({ where: { specialistId: id }, select: { id: true } });
    const appIds = apps.map(a => a.id);
    
    await prisma.$transaction(async (tx) => {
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
    revalidatePath("/");
    revalidatePath("/admin/specialists");
    revalidatePath("/specialists");
    revalidatePath(`/specialists/${id}`);
    revalidatePath("/admin/users");
    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    console.error("[SPECIALIST_DELETE]", error);
    return { error: error.message || "Failed to delete specialist" };
  }
}

export async function toggleSpecialistStatus(id: string, currentStatus: boolean) {
  try {
    await prisma.specialist.update({
      where: { id },
      data: { isActive: !currentStatus }
    });
    invalidateImageCache(`specialist:${id}`);
    revalidatePath("/");
    revalidatePath("/admin/specialists");
    revalidatePath("/admin/accounting");
    revalidatePath("/specialists");
    revalidatePath(`/specialists/${id}`);
    return { success: true };
  } catch (error: any) {
    return { error: "Failed to update status" };
  }
}

// Manage availability rules
export async function updateSpecialistAvailability(specialistId: string, availabilities: { dayOfWeek: number, startTime: string, endTime: string }[]) {
  try {
    // Transaction to replace all availability rules for this specialist
    await prisma.$transaction(async (tx) => {
      await tx.availability.deleteMany({ where: { specialistId } });
      if (availabilities.length > 0) {
        for (const a of availabilities) {
          await tx.availability.create({
            data: { ...a, specialistId }
          });
        }
      }
    });
    return { success: true };
  } catch (error: any) {
    return { error: "Failed to update availability" };
  }
}

export async function addLockedSlot(data: { specialistId: string, date: string, startTime?: string, endTime?: string, reason?: string }) {
  try {
    await prisma.lockedSlot.create({
      data: {
        specialistId: data.specialistId,
        date: new Date(data.date),
        startTime: data.startTime || null,
        endTime: data.endTime || null,
        reason: data.reason || null
      }
    });
    invalidateImageCache(`specialist:${data.specialistId}`);
    revalidatePath("/");
    revalidatePath("/admin/specialists");
    revalidatePath("/specialists");
    revalidatePath(`/specialists/${data.specialistId}`);
    return { success: true };
  } catch (e: any) {
    return { error: "Failed to lock slot" };
  }
}

export async function removeLockedSlot(id: string) {
  try {
    const slot = await prisma.lockedSlot.delete({ where: { id }, select: { specialistId: true } });
    revalidatePath("/admin/specialists");
    revalidatePath(`/specialists/${slot.specialistId}`);
    return { success: true };
  } catch (e: any) {
    return { error: "Failed to remove locked slot" };
  }
}


async function setupFacultyUser(specialist: any) {
  try {
    const existingUser = await prisma.user.findUnique({ where: { email: specialist.email } });
    
    let userId;
    if (existingUser) {
      userId = existingUser.id;
      await prisma.specialist.update({ where: { id: specialist.id }, data: { userId } });
    } else {
      const tempPassword = crypto.randomBytes(8).toString("hex");
      const hashedPassword = await bcrypt.hash(tempPassword, 10);
      
      const newUser = await prisma.user.create({
        data: {
          name: specialist.name,
          email: specialist.email,
          password: hashedPassword,
          role: "FACULTY",
        }
      });
      userId = newUser.id;
      
      await prisma.specialist.update({ where: { id: specialist.id }, data: { userId } });
      
      const { emailTemplates } = await import("@/lib/email");
      try {
        // We assume an email template exists, if not we fall back gracefully
        if (emailTemplates.facultyWelcome) {
            await emailTemplates.facultyWelcome(specialist.email, specialist.name, tempPassword);
        }
      } catch (e) {
        console.error("Failed to send faculty welcome email", e);
      }
    }
  } catch (err) {
    console.error("Faculty user setup error:", err);
  }
}

