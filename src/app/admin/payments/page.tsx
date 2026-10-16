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
  const transactions = await prisma.transaction.findMany({
    where: tQuery,
    orderBy: { date: "desc" },
    include: {
      appointment: {
        include: { customer: true, child: true, specialist: true }
      }
    }
  });

  // 2. Fetch All Appointments
  let aQuery: any = { status: { in: ["CONFIRMED", "COMPLETED"] } };
  if (filter === "pending") {
    aQuery.paymentStatus = { in: ["PENDING", "ADVANCE_PAID", "PARTIALLY_PAID"] };
  }
  if (dateFilter) {
    aQuery.date = { gte: startOfDay(new Date(dateFilter)), lte: endOfDay(new Date(dateFilter)) };
  }
  const appointments = await prisma.appointment.findMany({
    where: aQuery,
    orderBy: { date: "desc" },
    include: {
      customer: true,
      child: true,
      specialist: true,
      transactions: true
    },
  });

  return (
    <PaymentsClient 
      initialAppointments={appointments} 
      initialTransactions={transactions} 
      initialFilter={filter}
    />
  );
}
