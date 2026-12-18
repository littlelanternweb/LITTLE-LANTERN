"use server";

import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ROLES, hasPermission, PERMISSIONS } from "@/lib/permissions";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";

export async function getUsers() {
  const session = await getServerSession(authOptions);
  if (!session || !hasPermission(session.user?.role, PERMISSIONS.ADMIN_USERS_MANAGE)) {
    throw new Error("Unauthorized");
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      passwordChangedAt: true,
      passwordChangedBy: true,
      resetRequired: true,
      specialist: {
        select: {
          category: true,
          status: true,
        }
      }
    },
    orderBy: { createdAt: "desc" },
  });

  return users;
}

export async function createAdminUser(data: {
  name: string;
  email: string;
  password: string;
  role: string;
}) {
  const session = await getServerSession(authOptions);
  const currentRole = session?.user?.role;
  if (!session || (currentRole !== ROLES.SUPER_ADMIN && currentRole !== ROLES.ADMIN)) {
    return { error: "Unauthorized: Only Admins can create users." };
  }

  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim().toLowerCase();
  const password = String(data.password || "");
  const role = String(data.role || ROLES.RECEPTIONIST).trim().toUpperCase();

  if (!name || !email) return { error: "Name and email are required." };
  if (password.length < 8) return { error: "Password must be at least 8 characters long." };
  if (role === ROLES.SUPER_ADMIN && currentRole !== ROLES.SUPER_ADMIN) {
    return { error: "Only Super Admin can create another Super Admin." };
  }
  if (!Object.values(ROLES).includes(role)) {
    return { error: "Invalid role selected." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "A user with this email already exists." };
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const created = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role,
      passwordChangedAt: new Date(),
      passwordChangedBy: currentRole,
      resetRequired: false,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      passwordChangedAt: true,
      passwordChangedBy: true,
      resetRequired: true,
    },
  });

  await prisma.activityLog.create({
    data: {
      userId: session.user.id,
      action: "USER_CREATED",
      entity: "User",
      entityId: created.id,
      details: `Created user ${email} with role ${role}`,
    },
  });

  revalidatePath("/admin/users");
  return { success: true, user: created };
}

export async function updateUserRole(userId: string, newRole: string) {
  const session = await getServerSession(authOptions);
  const currentRole = session?.user?.role;
  if (!session || (currentRole !== ROLES.SUPER_ADMIN && currentRole !== ROLES.ADMIN)) {
    return { error: "Unauthorized" };
  }
  if (session.user.id === userId) {
    return { error: "Cannot change your own role." };
  }
  if (newRole === ROLES.SUPER_ADMIN && currentRole !== ROLES.SUPER_ADMIN) {
    return { error: "Only Super Admin can assign Super Admin role." };
  }
  if (!Object.values(ROLES).includes(newRole)) {
    return { error: "Invalid role." };
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { role: newRole },
    select: { id: true, role: true },
  });

  await prisma.activityLog.create({
    data: {
      userId: session.user.id,
      action: "USER_ROLE_UPDATED",
      entity: "User",
      entityId: userId,
      details: `Role changed to ${newRole}`,
    },
  });

  revalidatePath("/admin/users");
  return { success: true, user: updated };
}

export async function resetUserPassword(userId: string, newPasswordStr: string) {
  const session = await getServerSession(authOptions);
  
  // SUPER_ADMIN and ADMIN can change passwords of users
  if (!session || (session.user?.role !== ROLES.SUPER_ADMIN && session.user?.role !== ROLES.ADMIN)) {
    throw new Error("Unauthorized: Only Admins can change passwords.");
  }

  if (newPasswordStr.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  const hashedPassword = await bcrypt.hash(newPasswordStr, 12);

  await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
      passwordChangedAt: new Date(),
      passwordChangedBy: session.user.role,
      resetRequired: false,
    },
  });

  // Log the activity
  await prisma.activityLog.create({
    data: {
      userId: session.user.id,
      action: "USER_PASSWORD_CHANGED",
      entity: "User",
      entityId: userId,
      details: `Password reset by ${session.user.role}`,
    }
  });

  revalidatePath("/admin/users");
  return { success: true };
}

export async function deleteUser(id: string) {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role;
  if (!session || (role !== ROLES.SUPER_ADMIN && role !== ROLES.ADMIN)) {
    throw new Error("Unauthorized: Only Admins can delete users.");
  }
  if (session.user.id === id) {
    throw new Error("Cannot delete yourself.");
  }
  
  await prisma.$transaction(async (tx) => {
    // Unlink any job applications
    await tx.jobApplication.updateMany({
      where: { convertedUserId: id },
      data: { convertedUserId: null }
    });

    // Delete any associated specialist so we don't hit foreign key constraint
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
    
    // Now delete the user
    await tx.user.delete({ where: { id } });
  });

  revalidatePath("/admin/users");
  revalidatePath("/admin/specialists");
  revalidatePath("/specialists");
  return { success: true };
}
