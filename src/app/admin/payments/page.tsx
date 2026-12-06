import { prisma } from "@/lib/db";
import { getISTDayRange } from "@/lib/utils";
import { PaymentsClient } from "./PaymentsClient";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage(props: { searchParams: Promise<{ filter?: string, date?: string, view?: string }> }) {
  const searchParams = await props.searchParams;
  const filter = searchParams?.filter || "";
  const dateFilter = searchParams?.date;

  // 1. Fetch All Transactions
  let tQuery: any = { status: "SUCCESS" };
  if (dateFilter) {
    const { start, end } = getISTDayRange(dateFilter);
    tQuery.date = { gte: start, lte: end };
  }
  let aQuery: any = { status: { in: ["CONFIRMED", "COMPLETED", "PENDING"] } };
  if (filter === "pending") {
    aQuery.paymentStatus = { in: ["PENDING", "ADVANCE_PAID", "PARTIALLY_PAID"] };
  }
  if (dateFilter) {
    const { start, end } = getISTDayRange(dateFilter);
    aQuery.date = { gte: start, lte: end };
  }

  const specialistLiteSelect = {
    id: true,
    name: true,
    designation: true,
    category: true,
    consultationFee: true,
    advanceAmount: true,
  };

  const [transactions, appointments, allAppointments] = await Promise.all([
    prisma.transaction.findMany({
      where: tQuery,
      orderBy: { date: "desc" },
      include: {
        appointment: {
          include: { customer: true, child: true, specialist: { select: specialistLiteSelect } }
        }
      }
    }),
    prisma.appointment.findMany({
      where: aQuery,
      orderBy: { date: "desc" },
      include: {
        customer: true,
        child: true,
        specialist: { select: specialistLiteSelect },
        transactions: true
      },
    }),
    prisma.appointment.findMany({
      where: { status: { not: "CANCELLED" } },
      orderBy: { date: "desc" },
      take: 150,
      include: {
        customer: true,
        child: true,
        specialist: { select: specialistLiteSelect },
        transactions: true
      }
    }),
  ]);

  return (
    <PaymentsClient 
      initialAppointments={appointments} 
      initialTransactions={transactions} 
      allAppointments={allAppointments}
      initialFilter={filter}
    />
  );
}
