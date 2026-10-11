"use server";

import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ROLES, hasPermission, PERMISSIONS } from "@/lib/permissions";
import { revalidatePath } from "next/cache";

export async function addCustomerNote(customerId: string, noteText: string) {
  const session = await getServerSession(authOptions);
  if (!session || !hasPermission(session.user?.role, PERMISSIONS.CUSTOMERS_VIEW)) {
    throw new Error("Unauthorized");
  }

  await prisma.customerNote.create({
    data: {
      customerId,
      authorId: session.user.id,
      authorName: session.user.name,
      note: noteText,
    }
  });

  revalidatePath(`/admin/customers/${customerId}`);
  return { success: true };
}

export async function deleteCustomerNote(noteId: string, customerId: string) {
  const session = await getServerSession(authOptions);
  if (!session || !hasPermission(session.user?.role, PERMISSIONS.CUSTOMERS_VIEW)) {
    throw new Error("Unauthorized");
  }

  await prisma.customerNote.delete({
    where: { id: noteId }
  });

  revalidatePath(`/admin/customers/${customerId}`);
  return { success: true };
}

export async function updateCustomerNote(noteId: string, customerId: string, noteText: string) {
  const session = await getServerSession(authOptions);
  if (!session || !hasPermission(session.user?.role, PERMISSIONS.CUSTOMERS_VIEW)) {
    throw new Error("Unauthorized");
  }

  await prisma.customerNote.update({
    where: { id: noteId },
    data: { note: noteText }
  });

  revalidatePath(`/admin/customers/${customerId}`);
  return { success: true };
}

export async function deleteCustomer(id: string) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (!session || (role !== "SUPER_ADMIN" && role !== "ADMIN")) {
    return { error: "Unauthorized access." };
  }

  try {
    const apps = await prisma.appointment.findMany({ where: { customerId: id }, select: { id: true } });
    const appIds = apps.map(a => a.id);

    await prisma.$transaction([
      ...(appIds.length > 0 ? [
        prisma.payment.deleteMany({ where: { appointmentId: { in: appIds } } }),
        prisma.transaction.deleteMany({ where: { appointmentId: { in: appIds } } }),
      ] : []),
      prisma.invoice.deleteMany({ where: { OR: [{ customerId: id }, ...(appIds.length > 0 ? [{ appointmentId: { in: appIds } }] : [])] } }),
      prisma.appointment.deleteMany({ where: { customerId: id } }),
      prisma.child.deleteMany({ where: { customerId: id } }),
      prisma.customerNote.deleteMany({ where: { customerId: id } }),
      prisma.customer.delete({ where: { id } }),
    ]);

    revalidatePath("/admin/customers");
    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete customer:", error);
    return { error: error?.message || "Failed to delete customer." };
  }
}
