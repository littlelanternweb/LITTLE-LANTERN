import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import crypto from "crypto";
import { revalidatePath } from "next/cache";

export async function POST(req: Request) {
  try {
    const data = await req.json();
    const { bookingId, razorpay_payment_id, razorpay_order_id, razorpay_signature } = data;

    if (!bookingId) {
      return NextResponse.json({ error: "Booking ID is required." }, { status: 400 });
    }

    if (process.env.RAZORPAY_KEY_SECRET && razorpay_order_id && razorpay_signature) {
      const body = `${razorpay_order_id}|${razorpay_payment_id}`;
      const expected = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest("hex");

      if (expected !== razorpay_signature) {
        return NextResponse.json({ error: "Invalid payment signature." }, { status: 400 });
      }
    }

    const existing = await prisma.programBooking.findUnique({
      where: { id: bookingId },
      include: { program: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    const booking = await prisma.programBooking.update({
      where: { id: bookingId },
      data: {
        status: "CONFIRMED",
        paymentStatus: "PAID",
        razorpayPaymentId: razorpay_payment_id || razorpay_order_id || "paid_online",
      },
      include: { program: true },
    });

    revalidatePath("/programs");
    revalidatePath(`/programs/${booking.programId}`);
    revalidatePath("/admin/programs");

    try {
      const { emailTemplates } = await import("@/lib/email");
      const dateStr = booking.program.startDate.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      await emailTemplates.programBookingConfirmation(
        booking.email,
        booking.parentName || booking.participantName,
        booking.participantName,
        booking.program.title,
        dateStr,
        booking.program.venue,
        booking.seatsBooked,
        booking.amount,
        booking.id
      );
      await emailTemplates.adminNotification(
        "New Program Registration Paid",
        `${booking.participantName} (${booking.seatsBooked} seat(s)) booked ${booking.program.title} (₹${booking.amount}).`
      );
    } catch (e) {
      console.error("Program payment confirmation email failed:", e);
    }

    return NextResponse.json({ success: true, bookingId: booking.id });
  } catch (error) {
    console.error("Program payment verification error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
