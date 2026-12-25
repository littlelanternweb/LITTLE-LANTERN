import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { checkRateLimit, getClientIp } from "@/lib/security";

const razorpay = process.env.RAZORPAY_KEY_ID
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET || "",
    })
  : null;

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`program-checkout:${ip}`, 15, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many checkout attempts. Please try again in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const data = await req.json();
    const { programId, participantName, parentName, email, phone, age, seatsBooked, notes } = data;

    if (!programId) {
      return NextResponse.json({ error: "Program ID is required." }, { status: 400 });
    }

    const trimmedParticipant = (participantName || "").trim();
    const trimmedParent = (parentName || "").trim();
    const trimmedEmail = (email || "").trim().toLowerCase();
    const cleanPhone = (phone || "").replace(/\D/g, "");
    const seats = Math.max(1, Math.min(10, parseInt(seatsBooked, 10) || 1));

    if (!trimmedParticipant || trimmedParticipant.length < 2) {
      return NextResponse.json({ error: "Participant full name is required." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      return NextResponse.json({ error: "A valid 10-digit phone number is required." }, { status: 400 });
    }

    const program = await prisma.program.findUnique({
      where: { id: programId },
      select: {
        id: true,
        title: true,
        fee: true,
        totalSeats: true,
        isActive: true,
        startDate: true,
        venue: true,
      },
    });

    if (!program || !program.isActive) {
      return NextResponse.json({ error: "Program not found or currently closed." }, { status: 404 });
    }

    const usedAgg = await prisma.programBooking.aggregate({
      where: { programId, status: { in: ["CONFIRMED", "COMPLETED"] } },
      _sum: { seatsBooked: true },
    });
    const usedSeats = usedAgg._sum.seatsBooked || 0;
    const availableSeats = Math.max(0, program.totalSeats - usedSeats);

    if (seats > availableSeats) {
      return NextResponse.json(
        { error: availableSeats === 0 ? "Sorry, this program is full." : `Only ${availableSeats} seat(s) remaining.` },
        { status: 400 }
      );
    }

    const totalAmount = Math.max(0, (program.fee || 0) * seats);

    // Free program: confirm immediately without Razorpay
    if (totalAmount === 0) {
      const booking = await prisma.programBooking.create({
        data: {
          programId: program.id,
          participantName: trimmedParticipant,
          parentName: trimmedParent || null,
          email: trimmedEmail,
          phone: cleanPhone,
          age: age ? parseInt(age, 10) : null,
          seatsBooked: seats,
          notes: notes ? String(notes).trim() : null,
          amount: 0,
          paymentStatus: "FREE",
          status: "CONFIRMED",
        },
      });

      revalidatePath("/programs");
      revalidatePath(`/programs/${program.id}`);
      revalidatePath("/admin/programs");

      try {
        const { emailTemplates } = await import("@/lib/email");
        const dateStr = program.startDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        await emailTemplates.programBookingConfirmation(
          booking.email,
          booking.parentName || booking.participantName,
          booking.participantName,
          program.title,
          dateStr,
          program.venue,
          booking.seatsBooked,
          0,
          booking.id
        );
        await emailTemplates.adminNotification(
          "New Program Registration",
          `${booking.participantName} (${booking.seatsBooked} seat(s)) registered for ${program.title} (Free).`
        );
      } catch (e) {
        console.error("Program confirmation email failed:", e);
      }

      return NextResponse.json({
        freeBooking: true,
        bookingId: booking.id,
        amount: 0,
      });
    }

    // Paid program: create Razorpay order + PENDING booking
    const orderId = razorpay
      ? (
          await razorpay.orders.create({
            amount: Math.round(totalAmount * 100),
            currency: "INR",
            receipt: `prog_${Date.now()}`,
            notes: { programId: program.id, participant: trimmedParticipant },
          })
        ).id
      : `mock_prog_order_${Date.now()}`;

    const booking = await prisma.programBooking.create({
      data: {
        programId: program.id,
        participantName: trimmedParticipant,
        parentName: trimmedParent || null,
        email: trimmedEmail,
        phone: cleanPhone,
        age: age ? parseInt(age, 10) : null,
        seatsBooked: seats,
        notes: notes ? String(notes).trim() : null,
        amount: totalAmount,
        paymentStatus: "PENDING",
        status: "PENDING",
        razorpayOrderId: orderId,
      },
    });

    return NextResponse.json({
      freeBooking: false,
      bookingId: booking.id,
      orderId,
      amount: Math.round(totalAmount * 100),
      mock: !razorpay,
    });
  } catch (error) {
    console.error("Program checkout error:", error);
    return NextResponse.json({ error: "Failed to initiate program registration." }, { status: 500 });
  }
}
