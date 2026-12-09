import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

function isAuthorized(session: any, perm: string) {
  const role = (session?.user as any)?.role;
  return Boolean(session?.user && (role === "SUPER_ADMIN" || role === "ADMIN" || hasPermission(role, perm)));
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session, PERMISSIONS.PROGRAMS_VIEW)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const bookings = await prisma.programBooking.findMany({
      include: {
        program: {
          select: { id: true, title: true, category: true, startDate: true, fee: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(bookings);
  } catch (error) {
    console.error("Error fetching program bookings:", error);
    return NextResponse.json({ error: "Error fetching program bookings" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session, PERMISSIONS.PROGRAMS_MANAGE)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { programId, participantName, parentName, email, phone, age, seatsBooked, paymentStatus, status, notes, amount } = body;

    if (!programId || !participantName || !email || !phone) {
      return NextResponse.json({ error: "Program, participant name, email, and phone are required." }, { status: 400 });
    }

    const seats = Math.max(1, parseInt(seatsBooked, 10) || 1);
    const program = await prisma.program.findUnique({
      where: { id: programId },
      select: { id: true, title: true, fee: true, totalSeats: true },
    });

    if (!program) {
      return NextResponse.json({ error: "Program not found." }, { status: 404 });
    }

    const agg = await prisma.programBooking.aggregate({
      where: { programId, status: { in: ["CONFIRMED", "COMPLETED"] } },
      _sum: { seatsBooked: true },
    });
    const usedSeats = agg._sum.seatsBooked || 0;
    const targetStatus = status || "CONFIRMED";

    if ((targetStatus === "CONFIRMED" || targetStatus === "COMPLETED") && usedSeats + seats > program.totalSeats) {
      return NextResponse.json({ error: `Only ${Math.max(0, program.totalSeats - usedSeats)} seat(s) remaining.` }, { status: 400 });
    }

    const finalAmount = amount !== undefined && amount !== "" ? Math.max(0, Number(amount)) : program.fee * seats;
    const finalPaymentStatus = paymentStatus || (finalAmount === 0 ? "FREE" : "PAID");

    const booking = await prisma.programBooking.create({
      data: {
        programId,
        participantName: String(participantName).trim(),
        parentName: parentName ? String(parentName).trim() : null,
        email: String(email).trim().toLowerCase(),
        phone: String(phone).trim(),
        age: age ? parseInt(age, 10) : null,
        seatsBooked: seats,
        notes: notes ? String(notes).trim() : null,
        amount: finalAmount,
        paymentStatus: finalPaymentStatus,
        status: targetStatus,
      },
      include: {
        program: {
          select: { id: true, title: true, category: true, startDate: true, fee: true },
        },
      },
    });

    revalidatePath("/programs");
    revalidatePath(`/programs/${programId}`);
    revalidatePath("/admin/programs");

    return NextResponse.json(booking);
  } catch (error) {
    console.error("Error creating manual program booking:", error);
    return NextResponse.json({ error: "Error creating booking" }, { status: 500 });
  }
}
