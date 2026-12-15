import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getISTDayRange, getISTMonthRange, formatISTDateInput } from "@/lib/utils";
import { AccountingClient } from "./AccountingClient";

export const dynamic = "force-dynamic";

export default async function AdminAccountingPage(props: {
  searchParams: Promise<{ period?: string; from?: string; to?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/admin/login");
  }

  // Strictly accessible only to SUPER_ADMIN
  if ((session.user as any)?.role !== "SUPER_ADMIN") {
    redirect("/admin");
  }

  const searchParams = await props.searchParams;
  const period = searchParams.period || "month";

  const { start: monthStart, end: monthEnd } = getISTMonthRange();
  const defaultFrom = formatISTDateInput(monthStart);
  const defaultTo = formatISTDateInput(monthEnd);

  let dateFilter: { gte?: Date; lte?: Date } | undefined;
  let fromDateStr = searchParams.from || defaultFrom;
  let toDateStr = searchParams.to || defaultTo;

  if (period === "today") {
    const { start, end } = getISTDayRange();
    dateFilter = { gte: start, lte: end };
  } else if (period === "month") {
    dateFilter = { gte: monthStart, lte: monthEnd };
  } else if (period === "custom" && searchParams.from && searchParams.to) {
    const startCustom = getISTDayRange(searchParams.from).start;
    const endCustom = getISTDayRange(searchParams.to).end;
    dateFilter = { gte: startCustom, lte: endCustom };
  } else {
    // "all" -> no date filter
    dateFilter = undefined;
  }

  const [specialists, appointments, transactions, payouts] = await Promise.all([
    prisma.specialist.findMany({
      select: {
        id: true,
        name: true,
        designation: true,
        consultationFee: true,
        payoutAmount: true,
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    prisma.appointment.findMany({
      where: {
        status: { in: ["CONFIRMED", "COMPLETED"] },
        ...(dateFilter ? { date: dateFilter } : {}),
      },
      select: {
        id: true,
        specialistId: true,
        totalAmount: true,
        advancePaid: true,
        balancePaid: true,
        paymentStatus: true,
        specialistPayout: true,
        transactions: {
          where: { status: "SUCCESS" },
          select: { amount: true },
        },
      },
    }),
    prisma.transaction.findMany({
      where: {
        status: "SUCCESS",
        ...(dateFilter ? { date: dateFilter } : {}),
      },
      select: {
        id: true,
        amount: true,
      },
    }),
    prisma.specialistPayout.findMany({
      where: dateFilter ? { paidAt: dateFilter } : undefined,
      include: {
        specialist: {
          select: { id: true, name: true, designation: true },
        },
      },
      orderBy: { paidAt: "desc" },
    }),
  ]);

  // Aggregate per-specialist stats
  const specialistRows = specialists.map((spec) => {
    const specAppts = appointments.filter((a) => a.specialistId === spec.id);
    const appointmentCount = specAppts.length;
    const billedTotal = specAppts.reduce((sum, a) => sum + (a.totalAmount || 0), 0);

    const collectedRevenue = specAppts.reduce((sum, a) => {
      const paidFields = (a.advancePaid || 0) + (a.balancePaid || 0);
      const txSum = a.transactions.reduce((tAcc, t) => tAcc + (t.amount || 0), 0);
      const baseCollected = Math.max(paidFields, txSum);
      // Respect manual FULLY_PAID status if admin marked paid without syncing balance fields
      const effectiveApptCollected =
        a.paymentStatus === "FULLY_PAID"
          ? Math.max(baseCollected, a.totalAmount || 0)
          : baseCollected;
      return sum + effectiveApptCollected;
    }, 0);

    const expectedPayout = specAppts.reduce(
      (sum, a) =>
        sum +
        (a.specialistPayout !== null && a.specialistPayout !== undefined
          ? a.specialistPayout
          : spec.payoutAmount || 0),
      0
    );
    const specPayouts = payouts.filter((p) => p.specialistId === spec.id);
    const paidOut = specPayouts.reduce((sum, p) => sum + (p.amount || 0), 0);
    // Count whichever is greater between per-appointment share and manual payout ledger entries (prevents double-counting while never ignoring manual payouts)
    const effectivePayout = Math.max(expectedPayout, paidOut);
    const pendingPayout = Math.max(0, expectedPayout - paidOut);
    const netProfit = collectedRevenue - effectivePayout;

    return {
      id: spec.id,
      name: spec.name,
      designation: spec.designation,
      consultationFee: spec.consultationFee,
      payoutAmount: spec.payoutAmount || 0,
      appointmentCount,
      billedTotal,
      collectedRevenue,
      expectedPayout: effectivePayout,
      paidOut,
      pendingPayout,
      netProfit,
    };
  });

  const totalAppointments = appointments.length;
  const totalBilled = specialistRows.reduce((s, r) => s + r.billedTotal, 0);
  const totalCollectedRevenue = specialistRows.reduce((s, r) => s + r.collectedRevenue, 0);
  const totalTransactionsRevenue = transactions.reduce((s, t) => s + (t.amount || 0), 0);
  const totalSpecialistShare = specialistRows.reduce((s, r) => s + r.expectedPayout, 0);
  const totalPaidOut = payouts.reduce((s, p) => s + (p.amount || 0), 0);
  const pendingPayoutTotal = specialistRows.reduce((s, r) => s + r.pendingPayout, 0);
  const netProfit = totalCollectedRevenue - totalSpecialistShare;
  const billedNetProfit = totalBilled - totalSpecialistShare;
  const profitMarginPercent =
    totalCollectedRevenue > 0 ? (netProfit / totalCollectedRevenue) * 100 : 0;

  const formattedPayouts = payouts.map((p) => ({
    id: p.id,
    specialistId: p.specialistId,
    specialistName: p.specialist.name,
    specialistDesignation: p.specialist.designation,
    amount: p.amount,
    method: p.method,
    reference: p.reference,
    notes: p.notes,
    paidAt: p.paidAt.toISOString(),
    recordedBy: p.recordedBy,
  }));

  return (
    <AccountingClient
      period={period}
      fromDate={fromDateStr}
      toDate={toDateStr}
      summary={{
        totalAppointments,
        totalBilled,
        totalCollectedRevenue,
        totalTransactionsRevenue,
        totalSpecialistShare,
        totalPaidOut,
        pendingPayoutTotal,
        netProfit,
        billedNetProfit,
        profitMarginPercent,
      }}
      specialistRows={specialistRows}
      payouts={formattedPayouts}
      specialists={specialists.map((s) => ({
        id: s.id,
        name: s.name,
        designation: s.designation,
        payoutAmount: s.payoutAmount || 0,
      }))}
    />
  );
}
