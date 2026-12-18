"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { formatISTDateInput } from "@/lib/utils";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  IndianRupee,
  TrendingUp,
  Users,
  Wallet,
  Calendar,
  Plus,
  Trash2,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  X,
  Download,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SpecialistRow {
  id: string;
  name: string;
  designation: string;
  consultationFee: number;
  payoutAmount: number;
  appointmentCount: number;
  billedTotal: number;
  collectedRevenue: number;
  expectedPayout: number;
  paidOut: number;
  pendingPayout: number;
  netProfit: number;
}

interface PayoutEntry {
  id: string;
  specialistId: string;
  specialistName: string;
  specialistDesignation: string;
  amount: number;
  method: string;
  reference: string | null;
  notes: string | null;
  paidAt: string;
  recordedBy: string | null;
}

interface AccountingProps {
  period: string;
  fromDate: string;
  toDate: string;
  summary: {
    totalAppointments: number;
    totalBilled: number;
    totalCollectedRevenue: number;
    totalTransactionsRevenue: number;
    totalSpecialistShare: number;
    totalPaidOut: number;
    pendingPayoutTotal: number;
    netProfit: number;
    billedNetProfit: number;
    profitMarginPercent: number;
  };
  specialistRows: SpecialistRow[];
  payouts: PayoutEntry[];
  specialists: { id: string; name: string; designation: string; payoutAmount: number }[];
}

export function AccountingClient({
  period,
  fromDate,
  toDate,
  summary,
  specialistRows,
  payouts: initialPayouts,
  specialists,
}: AccountingProps) {
  const router = useRouter();
  const [payouts, setPayouts] = useState<PayoutEntry[]>(initialPayouts);
  const [customFrom, setCustomFrom] = useState(fromDate);
  const [customTo, setCustomTo] = useState(toDate);

  useEffect(() => {
    setPayouts(initialPayouts);
    setCustomFrom(fromDate);
    setCustomTo(toDate);
  }, [initialPayouts, fromDate, toDate]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    specialistId: specialists[0]?.id || "",
    amount: specialists[0]?.payoutAmount ? String(specialists[0].payoutAmount) : "",
    method: "CASH",
    reference: "",
    notes: "",
    paidAt: formatISTDateInput(),
  });

  const handlePeriodChange = (newPeriod: string) => {
    if (newPeriod === "custom") {
      router.push(`/admin/accounting?period=custom&from=${customFrom}&to=${customTo}`);
    } else {
      router.push(`/admin/accounting?period=${newPeriod}`);
    }
  };

  const handleCustomApply = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/admin/accounting?period=custom&from=${customFrom}&to=${customTo}`);
  };

  const openPayoutForSpecialist = (specId?: string, suggestedAmount?: number) => {
    const target = specialists.find((s) => s.id === specId) || specialists[0];
    setForm({
      specialistId: target?.id || "",
      amount:
        suggestedAmount && suggestedAmount > 0
          ? String(Math.round(suggestedAmount))
          : target?.payoutAmount
          ? String(target.payoutAmount)
          : "",
      method: "CASH",
      reference: "",
      notes: "",
      paidAt: formatISTDateInput(),
    });
    setIsModalOpen(true);
  };

  const handleRecordPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/accounting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to record payout");
        return;
      }

      const created: PayoutEntry = {
        id: data.id,
        specialistId: data.specialistId,
        specialistName: data.specialist?.name || "Specialist",
        specialistDesignation: data.specialist?.designation || "",
        amount: data.amount,
        method: data.method,
        reference: data.reference,
        notes: data.notes,
        paidAt: data.paidAt,
        recordedBy: data.recordedBy,
      };
      setPayouts((prev) => [created, ...prev]);
      toast.success("Specialist payout recorded");
      setIsModalOpen(false);
      router.refresh();
    } catch {
      toast.error("Failed to record payout");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePayout = async (id: string) => {
    if (!confirm("Delete this payout record?")) return;
    try {
      const res = await fetch(`/api/admin/accounting/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Failed to delete payout");
        return;
      }
      setPayouts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Payout deleted");
      router.refresh();
    } catch {
      toast.error("Failed to delete payout");
    }
  };

  const formatCurrency = (val: number) =>
    `₹${Math.round(val).toLocaleString("en-IN")}`;

  const formatRs = (val: number) =>
    `Rs. ${Math.round(val).toLocaleString("en-IN")}`;

  const getPeriodLabel = () => {
    if (period === "today") return `Today (${formatISTDateInput()})`;
    if (period === "month") return "This Month";
    if (period === "last_month") return "Last Month";
    if (period === "custom") return `${fromDate} to ${toDate}`;
    return "All Time";
  };

  const downloadFacultyPayoutPdf = () => {
    try {
      const doc = new jsPDF("landscape");
      doc.setFontSize(18);
      doc.setTextColor(4, 120, 87);
      doc.text("My Lantern - Faculty Payout Report", 14, 18);

      doc.setFontSize(10);
      doc.setTextColor(90, 90, 90);
      doc.text(`Period: ${getPeriodLabel()}`, 14, 25);
      doc.text(`Generated: ${format(new Date(), "dd MMM yyyy, hh:mm a")}`, 14, 30);

      autoTable(doc, {
        startY: 36,
        head: [["Summary Metric", "Amount"]],
        body: [
          ["Total Specialist Share / Given", formatRs(summary.totalSpecialistShare)],
          ["Settled in Payout Ledger", formatRs(summary.totalPaidOut)],
          ["Pending Payout Due", formatRs(summary.pendingPayoutTotal)],
          ["Total Payout Entries", String(payouts.length)],
        ],
        theme: "grid",
        headStyles: { fillColor: [4, 120, 87] },
        styles: { fontSize: 9 },
        tableWidth: 120,
      });

      const afterSummaryY = (doc as any).lastAutoTable.finalY + 8;
      doc.setFontSize(12);
      doc.setTextColor(28, 25, 23);
      doc.text("Faculty-wise Payout Summary", 14, afterSummaryY);

      autoTable(doc, {
        startY: afterSummaryY + 4,
        head: [["Faculty / Specialist", "Designation", "Appts", "Per-Session", "Total Share", "Paid Out", "Pending Due"]],
        body: [
          ...specialistRows.map((r) => [
            r.name,
            r.designation,
            String(r.appointmentCount),
            formatRs(r.payoutAmount),
            formatRs(r.expectedPayout),
            formatRs(r.paidOut),
            formatRs(r.pendingPayout),
          ]),
          [
            "TOTAL",
            "",
            String(summary.totalAppointments),
            "-",
            formatRs(summary.totalSpecialistShare),
            formatRs(summary.totalPaidOut),
            formatRs(summary.pendingPayoutTotal),
          ],
        ],
        theme: "grid",
        headStyles: { fillColor: [4, 120, 87] },
        styles: { fontSize: 8.5 },
      });

      const afterFacultyY = (doc as any).lastAutoTable.finalY + 10;
      doc.setFontSize(12);
      doc.setTextColor(28, 25, 23);
      doc.text("Faculty Payout Ledger Transactions", 14, afterFacultyY);

      autoTable(doc, {
        startY: afterFacultyY + 4,
        head: [["Date", "Faculty / Specialist", "Method", "Reference", "Notes", "Recorded By", "Amount"]],
        body:
          payouts.length > 0
            ? [
                ...payouts.map((p) => [
                  format(new Date(p.paidAt), "dd MMM yyyy"),
                  `${p.specialistName} (${p.specialistDesignation})`,
                  p.method,
                  p.reference || "-",
                  p.notes || "-",
                  p.recordedBy || "-",
                  formatRs(p.amount),
                ]),
                ["TOTAL PAID OUT", "", "", "", "", "", formatRs(summary.totalPaidOut)],
              ]
            : [["No payout transactions recorded in this period", "", "", "", "", "", "-"]],
        theme: "grid",
        headStyles: { fillColor: [180, 83, 9] },
        styles: { fontSize: 8 },
      });

      doc.save(`My_Lantern_Faculty_Payouts_${format(new Date(), "yyyyMMdd")}.pdf`);
      toast.success("Faculty payout PDF downloaded");
    } catch (err) {
      console.error("Failed to generate faculty payout PDF:", err);
      toast.error("Failed to generate PDF");
    }
  };

  const downloadFullAccountingPdf = () => {
    try {
      const doc = new jsPDF("landscape");
      doc.setFontSize(18);
      doc.setTextColor(4, 120, 87);
      doc.text("My Lantern - Complete Centre Accounting Report", 14, 18);

      doc.setFontSize(10);
      doc.setTextColor(90, 90, 90);
      doc.text(`Period: ${getPeriodLabel()}`, 14, 25);
      doc.text(`Generated: ${format(new Date(), "dd MMM yyyy, hh:mm a")}`, 14, 30);

      autoTable(doc, {
        startY: 36,
        head: [["Accounting Overview", "Value", "Details"]],
        body: [
          ["Total Appointments", String(summary.totalAppointments), "Confirmed & completed appointments"],
          ["Total Billed Fee", formatRs(summary.totalBilled), "Total consultation fees billed"],
          ["Total Appointment Revenue", formatRs(summary.totalCollectedRevenue), `Transactions verified: ${formatRs(summary.totalTransactionsRevenue)}`],
          ["Given to Specialists", formatRs(summary.totalSpecialistShare), `Settled: ${formatRs(summary.totalPaidOut)} | Pending: ${formatRs(summary.pendingPayoutTotal)}`],
          ["Centre Net Profit", formatRs(summary.netProfit), `${summary.profitMarginPercent.toFixed(1)}% margin`],
        ],
        theme: "grid",
        headStyles: { fillColor: [4, 120, 87] },
        styles: { fontSize: 9 },
      });

      const afterOverviewY = (doc as any).lastAutoTable.finalY + 8;
      doc.setFontSize(12);
      doc.setTextColor(28, 25, 23);
      doc.text("Specialist-wise Revenue, Payout & Net Profit", 14, afterOverviewY);

      autoTable(doc, {
        startY: afterOverviewY + 4,
        head: [["Specialist", "Appts", "Per-Session", "Appt Revenue", "Specialist Share", "Paid Out", "Pending", "Net Profit"]],
        body: [
          ...specialistRows.map((r) => [
            `${r.name} (${r.designation})`,
            String(r.appointmentCount),
            formatRs(r.payoutAmount),
            formatRs(r.collectedRevenue),
            formatRs(r.expectedPayout),
            formatRs(r.paidOut),
            formatRs(r.pendingPayout),
            formatRs(r.netProfit),
          ]),
          [
            "TOTAL",
            String(summary.totalAppointments),
            "-",
            formatRs(summary.totalCollectedRevenue),
            formatRs(summary.totalSpecialistShare),
            formatRs(summary.totalPaidOut),
            formatRs(summary.pendingPayoutTotal),
            formatRs(summary.netProfit),
          ],
        ],
        theme: "grid",
        headStyles: { fillColor: [4, 120, 87] },
        styles: { fontSize: 8.5 },
      });

      const afterSpecY = (doc as any).lastAutoTable.finalY + 10;
      doc.setFontSize(12);
      doc.setTextColor(28, 25, 23);
      doc.text("Faculty Payout Ledger", 14, afterSpecY);

      autoTable(doc, {
        startY: afterSpecY + 4,
        head: [["Date", "Specialist", "Method", "Reference", "Notes", "Amount"]],
        body:
          payouts.length > 0
            ? [
                ...payouts.map((p) => [
                  format(new Date(p.paidAt), "dd MMM yyyy"),
                  p.specialistName,
                  p.method,
                  p.reference || "-",
                  p.notes || "-",
                  formatRs(p.amount),
                ]),
                ["TOTAL PAID OUT", "", "", "", "", formatRs(summary.totalPaidOut)],
              ]
            : [["No manual payout ledger records in this period", "", "", "", "", "-"]],
        theme: "grid",
        headStyles: { fillColor: [180, 83, 9] },
        styles: { fontSize: 8 },
      });

      doc.save(`My_Lantern_Accounting_${format(new Date(), "yyyyMMdd")}.pdf`);
      toast.success("Accounting report PDF downloaded");
    } catch (err) {
      console.error("Failed to generate accounting PDF:", err);
      toast.error("Failed to generate PDF");
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Super Admin Exclusive
          </div>
          <h1 className="text-3xl font-display font-medium text-[#1C1917]">
            Centre Accounting & Profit Overview
          </h1>
          <p className="text-[#78716C] mt-1 font-light">
            Net profit after total appointment revenue and specialist payouts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={downloadFacultyPayoutPdf}
            className="border-amber-200 text-amber-800 hover:bg-amber-50"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Faculty Payout PDF
          </Button>
          <Button
            variant="outline"
            onClick={downloadFullAccountingPdf}
            className="border-emerald-200 text-emerald-800 hover:bg-emerald-50"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Download Full PDF
          </Button>
          <Button
            onClick={() => openPayoutForSpecialist()}
            className="bg-[#047857] hover:bg-[#065F46] text-white"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Record Specialist Payout
          </Button>
        </div>
      </div>

      {/* Period Filters */}
      <Card className="border-slate-100 shadow-sm bg-white rounded-2xl">
        <CardContent className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "all", label: "All Time" },
              { key: "month", label: "This Month" },
              { key: "last_month", label: "Last Month" },
              { key: "today", label: "Today" },
            ].map((item) => (
              <Button
                key={item.key}
                variant={period === item.key ? "default" : "outline"}
                size="sm"
                onClick={() => handlePeriodChange(item.key)}
                className={
                  period === item.key
                    ? "bg-[#047857] hover:bg-[#065F46] text-white"
                    : ""
                }
              >
                {item.label}
              </Button>
            ))}
          </div>

          <form
            onSubmit={handleCustomApply}
            className="flex flex-wrap items-center gap-2 w-full md:w-auto"
          >
            <span className="text-xs font-medium text-slate-500">Custom Range:</span>
            <Input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="h-9 w-36 text-xs"
            />
            <span className="text-xs text-slate-400">to</span>
            <Input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="h-9 w-36 text-xs"
            />
            <Button type="submit" variant="outline" size="sm">
              Apply
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Primary KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white rounded-2xl">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Appointment Revenue
              </span>
              <div className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-700">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {formatCurrency(summary.totalCollectedRevenue)}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {summary.totalAppointments} appointments • Billed{" "}
              {formatCurrency(summary.totalBilled)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white rounded-2xl">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Given to Specialists
              </span>
              <div className="w-9 h-9 rounded-full bg-amber-50 flex items-center justify-center text-amber-700">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-amber-700">
              {formatCurrency(summary.totalSpecialistShare)}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Settled: {formatCurrency(summary.totalPaidOut)} • Pending:{" "}
              {formatCurrency(summary.pendingPayoutTotal)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-gradient-to-br from-[#064E3B] to-[#047857] text-white rounded-2xl">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                Centre Net Profit
              </span>
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-white">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-white">
              {formatCurrency(summary.netProfit)}
            </div>
            <p className="text-xs text-emerald-100/90 mt-1.5 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {summary.profitMarginPercent.toFixed(1)}% margin after specialist share
            </p>
            {summary.totalBilled > summary.totalCollectedRevenue && (
              <p className="text-[11px] text-emerald-100/80 mt-1">
                On {formatCurrency(summary.totalBilled)} billed:{" "}
                <span className="font-semibold text-white">
                  {formatCurrency(summary.billedNetProfit)}
                </span>{" "}
                ({formatCurrency(summary.totalBilled - summary.totalCollectedRevenue)} pending)
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-white rounded-2xl">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Payment Transactions
              </span>
              <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center text-blue-700">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {formatCurrency(summary.totalTransactionsRevenue)}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Verified receipts in selected period
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Per-Specialist Revenue & Profit Table */}
      <Card className="border-slate-100 shadow-sm rounded-2xl overflow-hidden bg-white">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
          <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#047857]" />
            Specialist-wise Appointment & Profit Breakdown
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 text-xs uppercase">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Specialist</th>
                <th className="px-4 py-3.5 font-semibold text-center">Appts</th>
                <th className="px-4 py-3.5 font-semibold text-right">Per-Session Payout</th>
                <th className="px-4 py-3.5 font-semibold text-right">Appt Revenue</th>
                <th className="px-4 py-3.5 font-semibold text-right">Total Specialist Share</th>
                <th className="px-4 py-3.5 font-semibold text-right">Paid Out</th>
                <th className="px-4 py-3.5 font-semibold text-right">Net Centre Profit</th>
                <th className="px-6 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {specialistRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-500">
                    No specialists found.
                  </td>
                </tr>
              ) : (
                specialistRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{row.name}</p>
                      <p className="text-xs text-slate-500">{row.designation}</p>
                    </td>
                    <td className="px-4 py-4 text-center font-medium text-slate-700">
                      {row.appointmentCount}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-600">
                      {formatCurrency(row.payoutAmount)}
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-slate-900">
                      {formatCurrency(row.collectedRevenue)}
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-amber-700">
                      {formatCurrency(row.expectedPayout)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-slate-700 font-medium">
                        {formatCurrency(row.paidOut)}
                      </span>
                      {row.pendingPayout > 0 && (
                        <p className="text-[11px] text-amber-600">
                          Due: {formatCurrency(row.pendingPayout)}
                        </p>
                      )}
                    </td>
                    <td
                      className={`px-4 py-4 text-right font-bold ${
                        row.netProfit >= 0 ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {formatCurrency(row.netProfit)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          openPayoutForSpecialist(
                            row.id,
                            row.pendingPayout > 0 ? row.pendingPayout : row.payoutAmount
                          )
                        }
                        className="text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      >
                        Record Payout
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Specialist Payout Ledger */}
      <Card className="border-slate-100 shadow-sm rounded-2xl overflow-hidden bg-white">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#047857]" />
            Money Given to Specialists (Payout Ledger)
          </CardTitle>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">
              Showing {payouts.length} payout record{payouts.length === 1 ? "" : "s"}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={downloadFacultyPayoutPdf}
              className="h-8 text-xs border-amber-200 text-amber-800 hover:bg-amber-50"
            >
              <Download className="w-3.5 h-3.5 mr-1" />
              Download Payout PDF
            </Button>
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 text-xs uppercase">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Date</th>
                <th className="px-4 py-3.5 font-semibold">Specialist</th>
                <th className="px-4 py-3.5 font-semibold">Method & Reference</th>
                <th className="px-4 py-3.5 font-semibold">Notes</th>
                <th className="px-4 py-3.5 font-semibold text-right">Amount</th>
                <th className="px-6 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    No manual specialist payouts recorded in this period yet.
                  </td>
                </tr>
              ) : (
                payouts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-3.5 text-slate-700 whitespace-nowrap">
                      {format(new Date(p.paidAt), "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{p.specialistName}</p>
                      <p className="text-xs text-slate-500">{p.specialistDesignation}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {p.method}
                      </span>
                      {p.reference && (
                        <span className="ml-2 text-xs text-slate-500">{p.reference}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 max-w-xs truncate">
                      {p.notes || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-amber-700">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeletePayout(p.id)}
                        className="h-8 w-8 text-red-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Record Payout Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Record Specialist Payout</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayout} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label>Specialist *</Label>
                <select
                  required
                  value={form.specialistId}
                  onChange={(e) => {
                    const spec = specialists.find((s) => s.id === e.target.value);
                    setForm({
                      ...form,
                      specialistId: e.target.value,
                      amount: spec?.payoutAmount ? String(spec.payoutAmount) : form.amount,
                    });
                  }}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  {specialists.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Amount (₹) *</Label>
                  <Input
                    type="number"
                    min="1"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="Enter amount"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Payout Date *</Label>
                  <Input
                    type="date"
                    required
                    value={form.paidAt}
                    onChange={(e) => setForm({ ...form, paidAt: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Payment Method</Label>
                  <select
                    value={form.method}
                    onChange={(e) => setForm({ ...form, method: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label>Reference ID</Label>
                  <Input
                    value={form.reference}
                    onChange={(e) => setForm({ ...form, reference: e.target.value })}
                    placeholder="Optional ref"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional payout notes"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#047857] hover:bg-[#065F46] text-white"
                >
                  {submitting ? "Saving..." : "Save Payout"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
