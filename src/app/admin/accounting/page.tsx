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
  const period = searchParams.period || "all";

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
  } else if (period === "last_month") {
    const prevMonthAnchor = new Date(monthStart.getTime() - 24 * 60 * 60 * 1000);
    const { start: prevStart, end: prevEnd } = getISTMonthRange(prevMonthAnchor);
    dateFilter = { gte: prevStart, lte: prevEnd };
  } else if (period === "custom" && searchParams.from && searchParams.to) {
    const startCustom = getISTDayRange(searchParams.from).start;
    const endCustom = getISTDayRange(searchParams.to).end;
    dateFilter = { gte: startCustom, lte: endCustom };
  } else {
    // "all" -> no date filter
    dateFilter = undefined;
  }

  const [specialists, appointmentsInDate, transactionsInDate, payouts] = await Promise.all([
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
          select: { id: true, amount: true },
        },
      },
    }),
    prisma.transaction.findMany({
      where: {
        status: "SUCCESS",
        ...(dateFilter ? { date: dateFilter } : {}),
        appointment: {
          status: { in: ["CONFIRMED", "COMPLETED"] },
        },
      },
      select: {
        id: true,
        amount: true,
        appointmentId: true,
        appointment: {
          select: {
            id: true,
            specialistId: true,
            totalAmount: true,
            specialistPayout: true,
          },
        },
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
    const specApptsByDate = appointmentsInDate.filter((a) => a.specialistId === spec.id);
    const specTxsInPeriod = transactionsInDate.filter((t) => t.appointment.specialistId === spec.id);

    // Unique appointments active in this period (either scheduled in period OR paid in period)
    const activeApptIds = new Set<string>([
      ...specApptsByDate.map((a) => a.id),
      ...specTxsInPeriod.map((t) => t.appointmentId),
    ]);
    const appointmentCount = activeApptIds.size;

    // Actual revenue collected in the selected period:
    // 1. All successful Transactions in this period for this specialist
    const txRevenueInPeriod = specTxsInPeriod.reduce((sum, t) => sum + (t.amount || 0), 0);
    // 2. Any appointments in this period that have NO transaction records (e.g. manually marked FULLY_PAID)
    const nonTxApptRevenue = specApptsByDate
      .filter((a) => a.transactions.length === 0)
      .reduce((sum, a) => {
        const paidFields = (a.advancePaid || 0) + (a.balancePaid || 0);
        if (a.paymentStatus === "FULLY_PAID") {
          return sum + Math.max(paidFields, a.totalAmount || 0);
        }
        return sum + paidFields;
      }, 0);
    const collectedRevenue = txRevenueInPeriod + nonTxApptRevenue;
    const billedFromPeriodAppts = specApptsByDate.reduce((sum, a) => sum + (a.totalAmount || 0), 0);
    const billedTotal = Math.max(collectedRevenue, billedFromPeriodAppts);

    // Payout Ledger entries actually paid to this specialist in period
    const specPayouts = payouts.filter((p) => p.specialistId === spec.id);
    const paidOut = specPayouts.reduce((sum, p) => sum + (p.amount || 0), 0);

    // Explicit per-appointment payouts (where user specifically entered Payment Given to Specialist)
    const explicitApptMap = new Map<string, number>();
    for (const a of specApptsByDate) {
      if (a.specialistPayout !== null && a.specialistPayout !== undefined) {
        explicitApptMap.set(a.id, a.specialistPayout);
      }
    }
    for (const t of specTxsInPeriod) {
      if (t.appointment.specialistPayout !== null && t.appointment.specialistPayout !== undefined) {
        explicitApptMap.set(t.appointment.id, t.appointment.specialistPayout);
      }
    }
    const explicitApptPayout = Array.from(explicitApptMap.values()).reduce((s, v) => s + v, 0);

    // Only fall back to default specialist.payoutAmount if NO manual payouts exist in ledger yet
    // (prevents legacy null appointments with old payoutAmount defaults from creating fake losses/dues)
    const fallbackApptPayout =
      paidOut === 0
        ? specApptsByDate
            .filter((a) => a.specialistPayout === null || a.specialistPayout === undefined)
            .reduce((sum, a) => {
              const fallback = spec.payoutAmount || 0;
              // Never assign a default payout greater than the appointment's own fee if fee > 0
              return sum + (a.totalAmount > 0 ? Math.min(fallback, a.totalAmount) : fallback);
            }, 0)
        : 0;

    const totalExpectedOrExplicit = explicitApptPayout + fallbackApptPayout;
    const effectivePayout = Math.max(paidOut, totalExpectedOrExplicit);
    const pendingPayout = Math.max(0, totalExpectedOrExplicit - paidOut);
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

  const totalAppointments = new Set<string>([
    ...appointmentsInDate.map((a) => a.id),
    ...transactionsInDate.map((t) => t.appointmentId),
  ]).size;
  const totalBilled = specialistRows.reduce((s, r) => s + r.billedTotal, 0);
  const totalCollectedRevenue = specialistRows.reduce((s, r) => s + r.collectedRevenue, 0);
  const totalTransactionsRevenue = transactionsInDate.reduce((s, t) => s + (t.amount || 0), 0);
  const totalSpecialistShare = specialistRows.reduce((s, r) => s + r.expectedPayout, 0);
  const totalPaidOut = payouts.reduce((s, p) => s + (p.amount || 0), 0);
  const pendingPayoutTotal = specialistRows.reduce((s, r) => s + r.pendingPayout, 0);
  const netProfit = totalCollectedRevenue - totalSpecialistShare;
  const billedNetProfit = Math.max(totalBilled, totalCollectedRevenue) - totalSpecialistShare;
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
