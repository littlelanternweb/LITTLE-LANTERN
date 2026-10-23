"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { addMinutes } from "date-fns";

async function logActivity(action: string, entityId: string, details?: string) {
  const session = await getServerSession(authOptions);
  await prisma.activityLog.create({
    data: {
      userId: session?.user ? (session.user as any).id : null,
      action,
      entity: "Appointment",
      entityId,
      details
    }
  });
}

export async function cancelAppointment(appointmentId: string, reason: string) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, PERMISSIONS.APPOINTMENTS_CANCEL)) {
    return { error: "Unauthorized" };
  }

  try {
    const apt = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "CANCELLED",
        cancellationReason: reason
      },
      include: { customer: true, specialist: true }
    });

    try {
      const { emailTemplates } = await import("@/lib/email");
      await emailTemplates.appointmentCancelled(
        apt.customer.email,
        apt.customer.name,
        apt.specialist.name,
        apt.date.toLocaleDateString(),
        apt.startTime,
        apt.id
      );
    } catch (e) {
      console.error("Failed to send cancel email:", e);
    }

    await logActivity("APPOINTMENT_CANCELLED", appointmentId, `Reason: ${reason}`);
    
    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    return { error: "Failed to cancel appointment." };
  }
}

export async function changeAppointmentStatus(appointmentId: string, newStatus: string, reason?: string) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, PERMISSIONS.APPOINTMENTS_MANAGE)) {
    return { error: "Unauthorized" };
  }

  try {
    const oldApt = await prisma.appointment.findUnique({ where: { id: appointmentId }});
    if (!oldApt) return { error: "Appointment not found" };

    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: newStatus }
    });

    await logActivity("STATUS_CHANGED", appointmentId, `Changed from ${oldApt.status} to ${newStatus}${reason ? ' - ' + reason : ''}`);
    
    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    return { error: "Failed to change status." };
  }
}

export async function rescheduleAppointment(appointmentId: string, newDate: string, newStartTime: string) {
  const session = await getServerSession(authOptions);
  if (!hasPermission((session?.user as any)?.role, PERMISSIONS.APPOINTMENTS_RESCHEDULE)) {
    return { error: "Unauthorized" };
  }

  try {
    const apt = await prisma.appointment.findUnique({ 
      where: { id: appointmentId },
      include: { customer: true, specialist: true } 
    });
    if (!apt) return { error: "Appointment not found" };

    // Prevent overlap
    const existing = await prisma.appointment.findFirst({
      where: {
        specialistId: apt.specialistId,
        date: new Date(newDate),
        startTime: newStartTime,
        status: { not: "CANCELLED" }
      }
    });

    if (existing) {
      return { error: "This slot is already booked." };
    }

    const newEndTime = addMinutes(new Date(`1970-01-01T${newStartTime}:00`), 60).toTimeString().substring(0,5);

    const oldDateStr = apt.date.toLocaleDateString();
    const oldTimeStr = apt.startTime;

    const updatedApt = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        date: new Date(newDate),
        startTime: newStartTime,
        endTime: newEndTime,
      }
    });

    try {
      const { emailTemplates } = await import("@/lib/email");
      await emailTemplates.appointmentRescheduled(
        apt.customer.email,
        apt.customer.name,
        apt.specialist.name,
        oldDateStr,
        oldTimeStr,
        updatedApt.date.toLocaleDateString(),
        updatedApt.startTime,
        apt.id
      );
    } catch (e) {
      console.error("Failed to send reschedule email:", e);
    }

    await logActivity("APPOINTMENT_RESCHEDULED", appointmentId, `Rescheduled to ${newDate} at ${newStartTime}`);
    
    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    return { error: "Failed to reschedule appointment." };
  }
}

export async function markBalanceReceived(appointmentId: string, amount: number, method: string, notes: string) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const apt = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!apt) return { error: "Appointment not found" };

    const newBalancePaid = apt.balancePaid + amount;
    const isFullyPaid = (apt.advancePaid + newBalancePaid) >= apt.totalAmount;

    const transaction = await prisma.transaction.create({
      data: {
        appointmentId,
        amount,
        type: "BALANCE",
        method,
        status: "SUCCESS",
        notes
      }
    });

    const updatedApt = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        balancePaid: newBalancePaid,
        paymentStatus: isFullyPaid ? "FULLY_PAID" : "PARTIALLY_PAID"
      },
      include: { customer: true, child: true, specialist: true }
    });

    await logActivity("BALANCE_RECEIVED", appointmentId, `Amount: ${amount}, Method: ${method}`);

    // Send Payment Confirmation Email
    try {
      const { emailTemplates } = await import("@/lib/email");
      const dateStr = updatedApt.date.toLocaleDateString();
      await emailTemplates.paymentConfirmed(
        updatedApt.customer.email,
        updatedApt.customer.name,
        updatedApt.child.name,
        updatedApt.specialist.name,
        dateStr,
        updatedApt.startTime,
        "", // Invoice number not required here
        updatedApt.id,
        amount,
        updatedApt.totalAmount,
        updatedApt.advancePaid + updatedApt.balancePaid,
        updatedApt.totalAmount - (updatedApt.advancePaid + updatedApt.balancePaid),
        updatedApt.paymentStatus,
        !isFullyPaid,
        undefined,
        transaction.id
      );
    } catch (e) {
      console.error("Failed to send offline payment email:", e);
    }

    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    return { error: "Failed to record payment" };
  }
}

export async function recordManualPayment(data: {
  appointmentId: string;
  amount: number;
  paymentType: "ADVANCE" | "BALANCE" | "FULL";
  method: string;
  date?: string;
  reference?: string;
  notes?: string;
  sendEmail?: boolean;
}) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const { appointmentId, amount, paymentType, method, date, reference, notes, sendEmail = true } = data;
    if (!appointmentId) return { error: "Please select an appointment" };
    if (!amount || Number(amount) <= 0) return { error: "Payment amount must be greater than zero" };

    const apt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { customer: true, child: true, specialist: true }
    });
    if (!apt) return { error: "Appointment not found" };

    const numAmount = Number(amount);
    let newAdvancePaid = apt.advancePaid;
    let newBalancePaid = apt.balancePaid;

    if (paymentType === "ADVANCE") {
      newAdvancePaid = apt.advancePaid + numAmount;
    } else {
      newBalancePaid = apt.balancePaid + numAmount;
    }

    const totalPaid = newAdvancePaid + newBalancePaid;
    let paymentStatus = apt.paymentStatus;
    if (apt.totalAmount > 0 && totalPaid >= apt.totalAmount) {
      paymentStatus = "FULLY_PAID";
    } else if (newAdvancePaid > 0 && newBalancePaid === 0) {
      paymentStatus = "ADVANCE_PAID";
    } else if (totalPaid > 0) {
      paymentStatus = "PARTIALLY_PAID";
    }

    // Create Transaction
    const transaction = await prisma.transaction.create({
      data: {
        appointmentId,
        amount: numAmount,
        type: paymentType,
        method: method || "CASH",
        status: "SUCCESS",
        reference: reference?.trim() || null,
        notes: notes?.trim() || null,
        date: date ? new Date(date) : new Date(),
      }
    });

    // Ensure payment record exists for legacy queries
    await prisma.payment.upsert({
      where: { appointmentId },
      update: {
        status: "SUCCESS"
      },
      create: {
        appointmentId,
        razorpayOrderId: `manual_${Date.now()}`,
        razorpayPaymentId: reference?.trim() || `manual_${Date.now()}`,
        amount: numAmount,
        status: "SUCCESS"
      }
    });

    // Update Appointment
    const updatedApt = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        advancePaid: newAdvancePaid,
        balancePaid: newBalancePaid,
        paymentStatus,
        ...(apt.status === "PENDING" ? { status: "CONFIRMED" } : {})
      },
      include: { customer: true, child: true, specialist: true }
    });

    await logActivity(
      "MANUAL_PAYMENT_RECORDED",
      appointmentId,
      `Amount: ₹${numAmount}, Type: ${paymentType}, Method: ${method}, Ref: ${reference || "N/A"}`
    );

    // Send confirmation email if requested
    if (sendEmail !== false && updatedApt.customer?.email) {
      try {
        const { emailTemplates } = await import("@/lib/email");
        const dateStr = updatedApt.date.toLocaleDateString();
        const remaining = Math.max(0, updatedApt.totalAmount - (updatedApt.advancePaid + updatedApt.balancePaid));
        await emailTemplates.paymentConfirmed(
          updatedApt.customer.email,
          updatedApt.customer.name,
          updatedApt.child.name,
          updatedApt.specialist.name,
          dateStr,
          updatedApt.startTime,
          "",
          updatedApt.id,
          numAmount,
          updatedApt.totalAmount,
          updatedApt.advancePaid + updatedApt.balancePaid,
          remaining,
          updatedApt.paymentStatus,
          remaining > 0,
          undefined,
          transaction.id
        );
      } catch (e) {
        console.error("Failed to send manual payment email receipt:", e);
      }
    }

    revalidatePath("/admin/payments");
    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin");

    return { success: true, transactionId: transaction.id };
  } catch (error: any) {
    console.error("Failed to record manual payment:", error);
    return { error: error?.message || "Failed to record manual payment" };
  }
}

export async function reassignFaculty(appointmentId: string, newSpecialistId: string) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const apt = await prisma.appointment.findUnique({ 
      where: { id: appointmentId },
      include: { customer: true, child: true }
    });
    if (!apt) return { error: "Appointment not found" };

    const newSpec = await prisma.specialist.findUnique({ where: { id: newSpecialistId } });
    if (!newSpec) return { error: "Specialist not found" };

    // Prevent overlap
    const existing = await prisma.appointment.findFirst({
      where: {
        specialistId: newSpecialistId,
        date: apt.date,
        startTime: apt.startTime,
        status: { not: "CANCELLED" }
      }
    });

    if (existing) {
      return { error: "This specialist is already booked at that time." };
    }

    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { specialistId: newSpecialistId }
    });

    await logActivity("FACULTY_REASSIGNED", appointmentId, `Assigned to ${newSpec.name}`);

    // Notify new faculty if they have an email
    if (newSpec.email) {
      try {
        const { emailTemplates } = await import("@/lib/email");
        if (emailTemplates.assignmentNotification) {
          await emailTemplates.assignmentNotification(
            newSpec.email,
            newSpec.name,
            {
              id: apt.id,
              date: apt.date.toLocaleDateString(),
              time: apt.startTime,
              patient: apt.child.name,
              service: "Consultation"
            }
          );
        }
      } catch (e) {
         console.error("Failed to notify new faculty:", e);
      }
    }

    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    return { success: true };
  } catch (error: any) {
    return { error: "Failed to reassign faculty" };
  }
}

export async function editOfflinePayment(transactionId: string, updates: { amount: number, method: string, date: string, reference?: string, notes?: string }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { appointment: true }
    });

    if (!transaction) return { error: "Transaction not found" };
    
    // Prevent negative or zero amounts
    if (updates.amount <= 0) {
      return { error: "Amount must be greater than zero." };
    }

    const apt = transaction.appointment;
    const oldAmount = transaction.amount;
    const newAmount = updates.amount;
    const amountDifference = newAmount - oldAmount;

    let newAdvancePaid = apt.advancePaid;
    let newBalancePaid = apt.balancePaid;

    if (transaction.type === "ADVANCE") {
      newAdvancePaid += amountDifference;
    } else {
      newBalancePaid += amountDifference;
    }

    // Validate that new balance doesn't exceed total amount
    if ((newAdvancePaid + newBalancePaid) > apt.totalAmount) {
      return { error: "Updated amount exceeds the total consultation fee." };
    }

    const isFullyPaid = (newAdvancePaid + newBalancePaid) >= apt.totalAmount;

    // Update Transaction
    await prisma.transaction.update({
      where: { id: transactionId },
      data: {
        amount: newAmount,
        method: updates.method,
        date: new Date(updates.date),
        reference: updates.reference || null,
        notes: updates.notes || null,
      }
    });

    // Update Appointment
    await prisma.appointment.update({
      where: { id: apt.id },
      data: {
        advancePaid: newAdvancePaid,
        balancePaid: newBalancePaid,
        paymentStatus: isFullyPaid ? "FULLY_PAID" : "PARTIALLY_PAID"
      }
    });

    // Audit Log
    const auditDetails = `Edited TX: ${transactionId}. Amount: ₹${oldAmount} -> ₹${newAmount}. Method: ${transaction.method} -> ${updates.method}.`;
    await logActivity("OFFLINE_PAYMENT_EDITED", apt.id, auditDetails);

    revalidatePath(`/admin/appointments/${apt.id}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/payments");
    revalidatePath("/admin");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to edit offline payment:", error);
    return { error: "Failed to edit offline payment." };
  }
}

export async function deleteAppointment(id: string) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (!session || (role !== "SUPER_ADMIN" && role !== "ADMIN")) {
      return { error: "Unauthorized access." };
    }

    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { appointmentId: id } }),
      prisma.transaction.deleteMany({ where: { appointmentId: id } }),
      prisma.invoice.deleteMany({ where: { appointmentId: id } }),
      prisma.appointment.delete({ where: { id } })
    ]);

    await logActivity("APPOINTMENT_DELETED", id, "Appointment deleted by administrator");

    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    revalidatePath("/admin/payments");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete appointment:", error);
    return { error: error?.message || "Failed to delete appointment." };
  }
}
