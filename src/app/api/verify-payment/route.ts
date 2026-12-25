import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import crypto from "crypto";
import { checkRateLimit, getClientIp, safeCompareHex } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`verify-payment:${ip}`, 20, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many verification attempts." }, { status: 429 });
    }

    const data = await req.json();
    const { appointmentId, razorpay_payment_id, razorpay_order_id, razorpay_signature } = data;

    if (!appointmentId) {
      return NextResponse.json({ error: "Appointment ID is required" }, { status: 400 });
    }

    // Enforce signature verification whenever Razorpay secret is configured
    if (process.env.RAZORPAY_KEY_SECRET) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json({ error: "Missing Razorpay payment signature fields" }, { status: 400 });
      }
      const body = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest("hex");

      if (!safeCompareHex(expectedSignature, String(razorpay_signature))) {
        return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
      }
    }

    // 1. Fetch initial appointment to get specialist details
    const initialAppointment = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: { specialist: true, child: true, payment: true }
    });
    
    if (!initialAppointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    // Idempotency guard: do not double-credit if already verified
    if (
      initialAppointment.status === "CONFIRMED" &&
      initialAppointment.payment?.status === "SUCCESS"
    ) {
      return NextResponse.json({ success: true });
    }
    const advanceAmountPaid = initialAppointment.specialist.advanceAmount || Math.round(initialAppointment.specialist.consultationFee * 0.25);

    // 2. Update Appointment Status and Payment Fields
    const appointment = await prisma.appointment.update({
      where: { id: appointmentId },
      data: { 
        status: "CONFIRMED",
        totalAmount: initialAppointment.specialist.consultationFee,
        advanceAmount: advanceAmountPaid,
        advancePaid: advanceAmountPaid,
        balancePaid: 0,
        paymentStatus: advanceAmountPaid >= initialAppointment.specialist.consultationFee ? "FULLY_PAID" : "ADVANCE_PAID"
      },
      include: { specialist: true, customer: true, child: true }
    });

    // 3. Create Payment Record (Legacy support)
    await prisma.payment.upsert({
      where: { appointmentId },
      update: {
        razorpayPaymentId: razorpay_payment_id,
        status: "SUCCESS"
      },
      create: {
        appointmentId,
        razorpayOrderId: razorpay_order_id || `mock_order_${Date.now()}`,
        razorpayPaymentId: razorpay_payment_id,
        amount: advanceAmountPaid,
        status: "SUCCESS"
      }
    });
    
    // 4. Create Transaction Record
    const transaction = await prisma.transaction.create({
      data: {
        appointmentId,
        amount: advanceAmountPaid,
        type: "ADVANCE",
        method: "RAZORPAY",
        status: "SUCCESS",
        reference: razorpay_payment_id || razorpay_order_id || "mock_payment",
        notes: "Online Advance Payment"
      }
    });

    // 5. Send Confirmation Emails
    try {
      const { emailTemplates } = await import("@/lib/email");
      const dateStr = appointment.date.toLocaleDateString();

      if (appointment.customer?.email) {
        // Appointment Confirmation Email
        await emailTemplates.bookingConfirmation(
          appointment.customer.email,
          appointment.customer.name,
          appointment.specialist.name,
          dateStr,
          appointment.startTime,
          appointment.id
        );

        // Payment Confirmation Email
        const isPartial = appointment.paymentStatus !== "FULLY_PAID";
        await emailTemplates.paymentConfirmed(
          appointment.customer.email,
          appointment.customer.name,
          appointment.child.name,
          appointment.specialist.name,
          dateStr,
          appointment.startTime,
          "", // Invoice number not required here
          appointment.id,
          advanceAmountPaid,
          appointment.totalAmount,
          advanceAmountPaid,
          appointment.totalAmount - advanceAmountPaid,
          appointment.paymentStatus,
          isPartial,
          undefined,
          transaction.id
        );
      }

      // Also notify Admin
      await emailTemplates.adminNotification(
        "New Appointment Booked",
        `A new appointment has been confirmed for ${appointment.customer.name} with ${appointment.specialist.name} on ${dateStr} at ${appointment.startTime}.`
      );
    } catch (emailError) {
      console.error("Failed to send emails:", emailError);
      // We don't throw here because payment was successful
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Payment Verification Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
