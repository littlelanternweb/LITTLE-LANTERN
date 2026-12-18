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

    if (apt.customer?.email) {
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

    if (apt.customer?.email) {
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
    if (updatedApt.customer?.email) {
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
    revalidatePath("/admin/accounting");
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
    revalidatePath("/admin/accounting");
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
      prisma.specialistPayout.deleteMany({ where: { reference: `APPT:${id}` } }),
      prisma.appointment.delete({ where: { id } })
    ]);

    await logActivity("APPOINTMENT_DELETED", id, "Appointment deleted by administrator");

    revalidatePath("/admin/appointments");
    revalidatePath("/admin");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/accounting");
    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete appointment:", error);
    return { error: error?.message || "Failed to delete appointment." };
  }
}

export async function deletePayment(transactionId: string) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized access" };
  }

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
      include: { appointment: { include: { transactions: true } } }
    });

    if (!transaction) return { error: "Payment transaction not found" };

    const apt = transaction.appointment;

    // Remaining transactions excluding this one
    const remainingTransactions = apt.transactions.filter(t => t.id !== transactionId && t.status === "SUCCESS");

    const newAdvancePaid = remainingTransactions
      .filter(t => t.type === "ADVANCE")
      .reduce((sum, t) => sum + t.amount, 0);

    const newBalancePaid = remainingTransactions
      .filter(t => t.type !== "ADVANCE")
      .reduce((sum, t) => sum + t.amount, 0);

    const totalPaid = newAdvancePaid + newBalancePaid;

    let paymentStatus = "PENDING";
    if (apt.totalAmount > 0 && totalPaid >= apt.totalAmount) {
      paymentStatus = "FULLY_PAID";
    } else if (newAdvancePaid > 0 && newBalancePaid === 0) {
      paymentStatus = "ADVANCE_PAID";
    } else if (totalPaid > 0) {
      paymentStatus = "PARTIALLY_PAID";
    }

    // Delete the transaction record
    await prisma.transaction.delete({
      where: { id: transactionId }
    });

    // If no transactions remain, clean up legacy payment record
    if (remainingTransactions.length === 0) {
      await prisma.payment.deleteMany({
        where: { appointmentId: apt.id }
      });
    }

    // Update appointment
    await prisma.appointment.update({
      where: { id: apt.id },
      data: {
        advancePaid: newAdvancePaid,
        balancePaid: newBalancePaid,
        paymentStatus
      }
    });

    await logActivity(
      "PAYMENT_DELETED",
      apt.id,
      `Deleted payment of ₹${transaction.amount} (${transaction.method}, ${transaction.type}). Remaining balance: ₹${Math.max(0, apt.totalAmount - totalPaid)}`
    );

    revalidatePath("/admin/payments");
    revalidatePath(`/admin/appointments/${apt.id}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/accounting");
    revalidatePath("/admin");

    return { success: true };
  } catch (error: any) {
    console.error("Failed to delete payment:", error);
    return { error: error?.message || "Failed to delete payment." };
  }
}

/**
 * Manually update payment status for an appointment
 */
export async function updateAppointmentPaymentStatus(
  appointmentId: string, 
  newPaymentStatus: "PENDING" | "ADVANCE_PAID" | "PARTIALLY_PAID" | "FULLY_PAID",
  syncAmounts: boolean = false
) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const apt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { specialist: true }
    });
    if (!apt) return { error: "Appointment not found" };

    const updateData: any = { paymentStatus: newPaymentStatus };

    // If totalAmount was 0, auto-fill from specialist
    if (apt.totalAmount === 0 && (apt.specialist?.consultationFee || 0) > 0) {
      updateData.totalAmount = apt.specialist.consultationFee;
      updateData.advanceAmount = apt.specialist.advanceAmount || Math.round(apt.specialist.consultationFee * 0.25);
    }

    // If syncAmounts is requested (e.g. marking as FULLY_PAID adjusts balance)
    if (syncAmounts) {
      const targetTotal = updateData.totalAmount !== undefined ? updateData.totalAmount : apt.totalAmount;
      if (newPaymentStatus === "FULLY_PAID") {
        updateData.balancePaid = Math.max(0, targetTotal - apt.advancePaid);
      } else if (newPaymentStatus === "PENDING") {
        updateData.advancePaid = 0;
        updateData.balancePaid = 0;
      }
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: updateData
    });

    await logActivity(
      "MANUAL_PAYMENT_STATUS_UPDATED",
      appointmentId,
      `Payment status manually updated from ${apt.paymentStatus} to ${newPaymentStatus}${syncAmounts ? ' (Amounts synced)' : ''}`
    );

    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/accounting");
    revalidatePath("/admin");

    return { success: true, paymentStatus: updated.paymentStatus };
  } catch (error: any) {
    console.error("Failed to update payment status:", error);
    return { error: error?.message || "Failed to update payment status." };
  }
}

/**
 * Automatically recalculate and sync payment status based on recorded transactions and fee
 */
export async function syncAppointmentPaymentStatus(appointmentId: string) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const apt = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { specialist: true, transactions: true }
    });
    if (!apt) return { error: "Appointment not found" };

    // 1. Resolve totalAmount if it was 0
    let totalAmount = apt.totalAmount;
    let advanceAmount = apt.advanceAmount;
    if (totalAmount === 0 && (apt.specialist?.consultationFee || 0) > 0) {
      totalAmount = apt.specialist.consultationFee;
      advanceAmount = apt.specialist.advanceAmount || Math.round(totalAmount * 0.25);
    }

    // 2. Sum successful transactions if any exist
    let advancePaid = apt.advancePaid;
    let balancePaid = apt.balancePaid;

    if (apt.transactions && apt.transactions.length > 0) {
      const advSum = apt.transactions
        .filter(t => t.type === "ADVANCE" && t.status === "SUCCESS")
        .reduce((sum, t) => sum + t.amount, 0);
      const balSum = apt.transactions
        .filter(t => t.type !== "ADVANCE" && t.status === "SUCCESS")
        .reduce((sum, t) => sum + t.amount, 0);

      advancePaid = advSum;
      balancePaid = balSum;
    }

    // 3. Compute automatic paymentStatus
    const totalPaid = advancePaid + balancePaid;
    let paymentStatus = "PENDING";
    if (totalAmount > 0 && totalPaid >= totalAmount) {
      paymentStatus = "FULLY_PAID";
    } else if (advancePaid > 0 && balancePaid === 0) {
      paymentStatus = "ADVANCE_PAID";
    } else if (totalPaid > 0) {
      paymentStatus = "PARTIALLY_PAID";
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        totalAmount,
        advanceAmount,
        advancePaid,
        balancePaid,
        paymentStatus
      }
    });

    await logActivity(
      "PAYMENT_STATUS_SYNCED",
      appointmentId,
      `Auto-synced: Fee ₹${totalAmount}, Paid ₹${totalPaid}, Status: ${paymentStatus}`
    );

    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/accounting");
    revalidatePath("/admin");

    return { success: true, appointment: updated };
  } catch (error: any) {
    console.error("Failed to sync payment status:", error);
    return { error: error?.message || "Failed to sync payment status." };
  }
}

/**
 * Auto-sync all appointments where fee is 0 or status needs recalibration
 */
export async function syncAllPaymentStatuses() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const appointments = await prisma.appointment.findMany({
      where: { status: { not: "CANCELLED" } },
      include: { specialist: true, transactions: true }
    });

    let syncedCount = 0;
    for (const apt of appointments) {
      let totalAmount = apt.totalAmount;
      let advanceAmount = apt.advanceAmount;

      if (totalAmount === 0 && (apt.specialist?.consultationFee || 0) > 0) {
        totalAmount = apt.specialist.consultationFee;
        advanceAmount = apt.specialist.advanceAmount || Math.round(totalAmount * 0.25);
      }

      let advancePaid = apt.advancePaid;
      let balancePaid = apt.balancePaid;

      if (apt.transactions && apt.transactions.length > 0) {
        const advSum = apt.transactions
          .filter(t => t.type === "ADVANCE" && t.status === "SUCCESS")
          .reduce((sum, t) => sum + t.amount, 0);
        const balSum = apt.transactions
          .filter(t => t.type !== "ADVANCE" && t.status === "SUCCESS")
          .reduce((sum, t) => sum + t.amount, 0);

        advancePaid = advSum;
        balancePaid = balSum;
      }

      const totalPaid = advancePaid + balancePaid;
      let paymentStatus = "PENDING";
      if (totalAmount > 0 && totalPaid >= totalAmount) {
        paymentStatus = "FULLY_PAID";
      } else if (advancePaid > 0 && balancePaid === 0) {
        paymentStatus = "ADVANCE_PAID";
      } else if (totalPaid > 0) {
        paymentStatus = "PARTIALLY_PAID";
      }

      await prisma.appointment.update({
        where: { id: apt.id },
        data: {
          totalAmount,
          advanceAmount,
          advancePaid,
          balancePaid,
          paymentStatus
        }
      });
      syncedCount++;
    }

    revalidatePath("/admin/payments");
    revalidatePath("/admin/appointments");
    revalidatePath("/admin");

    return { success: true, count: syncedCount };
  } catch (error: any) {
    console.error("Failed to sync all payment statuses:", error);
    return { error: error?.message || "Failed to sync payment statuses." };
  }
}

/**
 * Update consultation fee for an appointment and auto-recalibrate status
 */
export async function updateAppointmentFee(appointmentId: string, newTotalAmount: number) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const fee = Number(newTotalAmount);
    if (isNaN(fee) || fee < 0) return { error: "Invalid fee amount" };

    const apt = await prisma.appointment.findUnique({ where: { id: appointmentId } });
    if (!apt) return { error: "Appointment not found" };

    const totalPaid = apt.advancePaid + apt.balancePaid;
    let paymentStatus = "PENDING";
    if (fee > 0 && totalPaid >= fee) {
      paymentStatus = "FULLY_PAID";
    } else if (apt.advancePaid > 0 && apt.balancePaid === 0) {
      paymentStatus = "ADVANCE_PAID";
    } else if (totalPaid > 0) {
      paymentStatus = "PARTIALLY_PAID";
    }

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        totalAmount: fee,
        paymentStatus
      }
    });

    await logActivity(
      "APPOINTMENT_FEE_UPDATED",
      appointmentId,
      `Fee updated to ₹${fee}, Status: ${paymentStatus}`
    );

    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/accounting");
    revalidatePath("/admin");

    return { success: true, appointment: updated };
  } catch (error: any) {
    console.error("Failed to update appointment fee:", error);
    return { error: error?.message || "Failed to update appointment fee." };
  }
}

/**
 * Update specialist payout amount given from My Lantern for a specific appointment
 */
export async function updateAppointmentSpecialistPayout(appointmentId: string, newPayoutAmount: number | null) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as any).role === "FACULTY") {
    return { error: "Unauthorized" };
  }

  try {
    const payout =
      newPayoutAmount === null || Number.isNaN(Number(newPayoutAmount))
        ? null
        : Math.max(0, Number(newPayoutAmount));

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { specialistPayout: payout },
      include: { customer: { select: { name: true } } },
    });

    const apptRef = `APPT:${appointmentId}`;
    const existingLedger = await prisma.specialistPayout.findFirst({
      where: { reference: apptRef },
      select: { id: true },
    });

    if (payout !== null && payout > 0) {
      if (existingLedger) {
        await prisma.specialistPayout.update({
          where: { id: existingLedger.id },
          data: {
            specialistId: updated.specialistId,
            amount: payout,
          },
        });
      } else {
        await prisma.specialistPayout.create({
          data: {
            specialistId: updated.specialistId,
            amount: payout,
            method: "CASH",
            reference: apptRef,
            notes: `Appointment payout (${updated.customer?.name || "Patient"})`,
            paidAt: updated.date,
            recordedBy: (session.user as any)?.name || "Admin",
          },
        });
      }
    } else if (existingLedger) {
      await prisma.specialistPayout.delete({ where: { id: existingLedger.id } });
    }

    await logActivity(
      "SPECIALIST_PAYOUT_UPDATED",
      appointmentId,
      payout === null ? "Specialist payout cleared (using specialist default)" : `Specialist payout updated to ₹${payout}`
    );

    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/accounting");

    return { success: true, appointment: updated };
  } catch (error: any) {
    console.error("Failed to update specialist payout:", error);
    return { error: error?.message || "Failed to update specialist payout." };
  }
}

/**
 * Edit core appointment details (specialist, date, time, status, reason, additional notes)
 */
export async function updateAppointmentDetails(
  appointmentId: string,
  data: {
    specialistId?: string;
    childId?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
    reason?: string;
    additionalInfo?: string | null;
  }
) {
  const session = await getServerSession(authOptions);
  const role = (session?.user as any)?.role;
  if (!session || role === "FACULTY" || !hasPermission(role, PERMISSIONS.APPOINTMENTS_MANAGE)) {
    return { error: "Unauthorized" };
  }

  try {
    const updateData: any = {};
    if (data.specialistId) updateData.specialistId = data.specialistId;
    if (data.childId) updateData.childId = data.childId;
    if (data.date) updateData.date = new Date(data.date);
    if (data.startTime) {
      updateData.startTime = data.startTime;
      if (!data.endTime) {
        updateData.endTime = addMinutes(new Date(`1970-01-01T${data.startTime}:00`), 60)
          .toTimeString()
          .substring(0, 5);
      }
    }
    if (data.endTime) updateData.endTime = data.endTime;
    if (data.status) updateData.status = data.status;
    if (data.reason !== undefined) updateData.reason = data.reason.trim() || "General Consultation";
    if (data.additionalInfo !== undefined) updateData.additionalInfo = data.additionalInfo?.trim() || null;

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: updateData,
    });

    await logActivity("APPOINTMENT_UPDATED", appointmentId, `Updated details (${updated.status}, ${updated.startTime})`);

    revalidatePath(`/admin/appointments/${appointmentId}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/accounting");
    revalidatePath("/admin");

    return { success: true, appointment: updated };
  } catch (error: any) {
    console.error("Failed to update appointment details:", error);
    return { error: error?.message || "Failed to update appointment." };
  }
}
