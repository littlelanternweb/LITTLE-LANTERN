import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const role = (session?.user as any)?.role;
    if (
      !session ||
      role === "FACULTY" ||
      (role !== "SUPER_ADMIN" && role !== "ADMIN" && !hasPermission(role, PERMISSIONS.APPOINTMENTS_MANAGE))
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    let customerId = body.customerId;
    let childId = body.childId;

    // Allow creating a new customer & child inline if customerId is omitted
    if (!customerId && body.newCustomer?.parentName && body.newCustomer?.phone) {
      const normalizedEmail =
        typeof body.newCustomer.email === "string" && body.newCustomer.email.trim() !== ""
          ? body.newCustomer.email.trim().toLowerCase()
          : null;
      const createdCustomer = await prisma.customer.create({
        data: {
          name: String(body.newCustomer.parentName).trim(),
          email: normalizedEmail,
          phone: String(body.newCustomer.phone).trim(),
          children: {
            create: {
              name: String(body.newCustomer.childName || body.newCustomer.parentName).trim(),
              age: parseInt(body.newCustomer.age, 10) || 0,
              gender: body.newCustomer.gender || "Male",
              relationship: body.newCustomer.relationship || "Parent",
            },
          },
        },
        include: { children: true },
      });
      customerId = createdCustomer.id;
      childId = createdCustomer.children[0]?.id;
    }

    if (!customerId || !childId || !body.specialistId || !body.date || !body.time) {
      return NextResponse.json({ error: "Customer, child, specialist, date, and time are required." }, { status: 400 });
    }
    
    // Convert date and time
    const appointmentDate = new Date(body.date);

    // Fetch specialist to get consultation fee & advance amount
    const specialist = await prisma.specialist.findUnique({
      where: { id: body.specialistId }
    });

    const totalAmount = body.totalAmount !== undefined && body.totalAmount !== "" && Number(body.totalAmount) >= 0
      ? Number(body.totalAmount)
      : (specialist?.consultationFee || 0);

    const advanceAmount = body.advanceAmount !== undefined && body.advanceAmount !== "" && Number(body.advanceAmount) >= 0
      ? Number(body.advanceAmount)
      : (specialist?.advanceAmount || Math.round(totalAmount * 0.25) || 500);

    const specialistPayout =
      body.specialistPayout !== undefined &&
      body.specialistPayout !== null &&
      body.specialistPayout !== "" &&
      !Number.isNaN(Number(body.specialistPayout)) &&
      Number(body.specialistPayout) >= 0
        ? Number(body.specialistPayout)
        : (specialist?.payoutAmount ?? null);

    // Initial payment details if collected at booking time
    const initialPaid = Number(body.initialPaid || 0);
    const paymentMethod = body.paymentMethod || "CASH";
    const paymentType = body.paymentType || (initialPaid >= totalAmount && totalAmount > 0 ? "FULL" : "ADVANCE");
    
    let advancePaid = 0;
    let balancePaid = 0;
    if (initialPaid > 0) {
      if (paymentType === "ADVANCE") {
        advancePaid = initialPaid;
      } else if (paymentType === "FULL") {
        advancePaid = Math.min(initialPaid, advanceAmount);
        balancePaid = Math.max(0, initialPaid - advancePaid);
      } else {
        balancePaid = initialPaid;
      }
    }

    const totalPaid = advancePaid + balancePaid;
    let paymentStatus = body.paymentStatus || "PENDING";
    if (totalAmount > 0 && totalPaid >= totalAmount) {
      paymentStatus = "FULLY_PAID";
    } else if (advancePaid > 0 && balancePaid === 0) {
      paymentStatus = "ADVANCE_PAID";
    } else if (totalPaid > 0) {
      paymentStatus = "PARTIALLY_PAID";
    }

    // Calculate end time (+1 hour if not specified)
    let endTime = body.endTime;
    if (!endTime && body.time) {
      const parts = body.time.split(":");
      const h = Number(parts[0]) || 0;
      const m = parts[1] || "00";
      const endHour = (h + 1) % 24;
      endTime = `${String(endHour).padStart(2, '0')}:${m}`;
    }
    
    // Create Appointment with totalAmount and fee details properly populated
    const appointment = await prisma.appointment.create({
      data: {
        customerId,
        childId,
        specialistId: body.specialistId,
        date: appointmentDate,
        startTime: body.time,
        endTime: endTime || body.time,
        reason: body.reason || "General Consultation",
        status: body.status || "CONFIRMED",
        totalAmount,
        advanceAmount,
        advancePaid,
        balancePaid,
        paymentStatus,
        specialistPayout,
      },
      include: { customer: true, specialist: true, child: true }
    });

    // If an initial payment was received, record Transaction and Payment
    if (initialPaid > 0) {
      await prisma.transaction.create({
        data: {
          appointmentId: appointment.id,
          amount: initialPaid,
          type: paymentType,
          method: paymentMethod,
          status: "SUCCESS",
          reference: body.reference || "ADMIN_MANUAL_BOOKING",
          notes: body.paymentNotes || "Payment collected at booking time",
          date: new Date(),
        }
      });

      await prisma.payment.create({
        data: {
          appointmentId: appointment.id,
          razorpayOrderId: `manual_${Date.now()}`,
          razorpayPaymentId: body.reference || `manual_${Date.now()}`,
          amount: initialPaid,
          status: "SUCCESS"
        }
      });
    }

    // Sync explicit specialist payout entered during manual booking into Payout Ledger
    if (
      body.specialistPayout !== undefined &&
      body.specialistPayout !== null &&
      body.specialistPayout !== "" &&
      Number(body.specialistPayout) > 0
    ) {
      await prisma.specialistPayout.create({
        data: {
          specialistId: appointment.specialistId,
          amount: Number(body.specialistPayout),
          method: paymentMethod || "CASH",
          reference: `APPT:${appointment.id}`,
          notes: `Manual appointment payout (${appointment.customer.name})`,
          paidAt: appointmentDate,
          recordedBy: "Manual Booking",
        },
      });
    }

    // Send Confirmation Email (only if customer provided an email)
    if (appointment.customer?.email) {
      try {
        const { emailTemplates } = await import("@/lib/email");
        const dateStr = appointment.date.toLocaleDateString();
        await emailTemplates.bookingConfirmation(
          appointment.customer.email,
          appointment.customer.name,
          appointment.specialist.name,
          dateStr,
          appointment.startTime
        );
      } catch (emailError) {
        console.error("Failed to send emails:", emailError);
      }
    }

    revalidatePath("/admin/appointments");
    revalidatePath("/admin/accounting");
    revalidatePath("/admin");

    return NextResponse.json(appointment);
  } catch (error: any) {
    console.error("Failed to book appointment:", error);
    return NextResponse.json(
      { error: "Failed to book appointment." },
      { status: 500 }
    );
  }
}
