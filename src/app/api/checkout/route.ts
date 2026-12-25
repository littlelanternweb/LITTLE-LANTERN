import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { prisma } from "@/lib/db";
import { addMinutes } from "date-fns";
import { checkRateLimit, getClientIp } from "@/lib/security";

const razorpay = process.env.RAZORPAY_KEY_ID ? new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
}) : null;

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`checkout:${ip}`, 15, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many checkout attempts. Please try again in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const data = await req.json();
    const { 
      specialistId, date, startTime, 
      parentName, email, phone, relationship,
      childName, childAge, childGender, reason, additionalInfo 
    } = data;

    // Strict validation
    if (!specialistId || !date || !startTime) {
      return NextResponse.json({ error: "Date and time slot are required." }, { status: 400 });
    }

    // Verify slot is not in the past (using IST timezone)
    const now = new Date();
    const istDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const istTime = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
    if (date < istDate || (date === istDate && startTime <= istTime)) {
      return NextResponse.json({ error: "The selected time slot has already passed. Please choose an upcoming slot." }, { status: 400 });
    }

    const trimmedParent = (parentName || "").trim();
    const trimmedEmail = (email || "").trim().toLowerCase();
    const cleanPhone = (phone || "").replace(/\D/g, "");
    const trimmedRelationship = (relationship || "").trim();
    const trimmedChild = (childName || "").trim();
    const trimmedReason = (reason || "").trim();
    const ageNum = parseInt(childAge, 10);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedParent || trimmedParent.length < 2) {
      return NextResponse.json({ error: "Parent/guardian full name is required." }, { status: 400 });
    }
    if (!cleanPhone || cleanPhone.length < 10) {
      return NextResponse.json({ error: "A valid 10-digit phone number is required." }, { status: 400 });
    }
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }
    if (!trimmedChild) {
      return NextResponse.json({ error: "Child name is required." }, { status: 400 });
    }
    if (isNaN(ageNum) || ageNum < 0 || ageNum > 25) {
      return NextResponse.json({ error: "A valid child age between 0 and 25 is required." }, { status: 400 });
    }
    if (!childGender) {
      return NextResponse.json({ error: "Child gender is required." }, { status: 400 });
    }

    // 1. Double-check availability & duplicate booking
    const existingAppointment = await prisma.appointment.findFirst({
      where: { specialistId, date: new Date(date), startTime, status: { in: ["CONFIRMED", "COMPLETED"] } }
    });

    if (existingAppointment) {
      return NextResponse.json({ error: "Slot already booked" }, { status: 400 });
    }

    const existingHold = await prisma.slotHold.findFirst({
      where: { specialistId, date: new Date(date), startTime, expiresAt: { gt: new Date() } }
    });

    if (existingHold) {
      // Allow retry if this exact user already holds a PENDING appointment for this slot
      const myPending = await prisma.appointment.findFirst({
        where: { specialistId, date: new Date(date), startTime, status: "PENDING", customer: { email: trimmedEmail } }
      });
      if (!myPending) {
        return NextResponse.json({ error: "Slot is currently being held by someone else" }, { status: 400 });
      }
    }

    // 2. Get specialist fee
    const specialist = await prisma.specialist.findUnique({ where: { id: specialistId } });
    if (!specialist) {
      return NextResponse.json({ error: "Specialist not found" }, { status: 404 });
    }

    // 3. Create or Update Customer
    const customer = await prisma.customer.upsert({
      where: { email: trimmedEmail },
      update: { name: trimmedParent, phone: cleanPhone },
      create: { name: trimmedParent, email: trimmedEmail, phone: cleanPhone }
    });

    // 4. Create Child
    const child = await prisma.child.create({
      data: {
        customerId: customer.id,
        name: trimmedChild,
        age: ageNum,
        gender: childGender,
        relationship: trimmedRelationship || "Parent",
      }
    });

    // 5. Create or Update Slot Hold (10 minutes)
    const hold = await prisma.slotHold.upsert({
      where: {
        specialistId_date_startTime: { specialistId, date: new Date(date), startTime }
      },
      update: {
        expiresAt: addMinutes(new Date(), 10)
      },
      create: {
        specialistId,
        date: new Date(date),
        startTime,
        expiresAt: addMinutes(new Date(), 10)
      }
    });

    // We can also create a pending appointment immediately, linked to the hold.
    // If it already exists for this user, we reuse it.
    let appointment = await prisma.appointment.findFirst({
      where: { specialistId, date: new Date(date), startTime, status: "PENDING", customerId: customer.id }
    });

    if (!appointment) {
      appointment = await prisma.appointment.create({
        data: {
          specialistId,
          customerId: customer.id,
          childId: child.id,
          date: new Date(date),
          startTime,
          endTime: addMinutes(new Date(`1970-01-01T${startTime}:00`), 60).toTimeString().substring(0,5),
          status: "PENDING",
          reason: trimmedReason || "General Consultation",
          additionalInfo: (additionalInfo || "").trim(),
        }
      });
    }

    // Use the actual advance amount set by admin for the specialist
    const advanceAmount = specialist.advanceAmount || Math.round(specialist.consultationFee * 0.25);

    // 6. Create Razorpay order (if keys exist)
    if (razorpay) {
      try {
        const order = await razorpay.orders.create({
          amount: Math.round(advanceAmount * 100), // strictly integer paise
          currency: "INR",
          receipt: appointment.id
        });

        return NextResponse.json({
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
          appointmentId: appointment.id
        });
      } catch (rzpError: any) {
        console.error("Razorpay Error:", rzpError);
        return NextResponse.json({ 
          error: "Payment gateway error: " + (rzpError.error?.description || rzpError.message || "Failed to initialize payment") 
        }, { status: 400 });
      }
    } else {
      return NextResponse.json({
        error: "Payment gateway is currently unconfigured. Please contact support."
      }, { status: 500 });
    }

  } catch (error: any) {
    console.error("CHECKOUT_ERROR:", error.stack || error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
