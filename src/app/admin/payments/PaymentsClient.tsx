"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, CreditCard, Search, ArrowLeft, IndianRupee, Edit, FileText, Download, Plus, Check, RefreshCw, Activity, Trash2 } from "lucide-react";
import { format } from "date-fns";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { 
  markBalanceReceived, 
  editOfflinePayment, 
  recordManualPayment,
  updateAppointmentPaymentStatus,
  syncAppointmentPaymentStatus,
  syncAllPaymentStatuses,
  updateAppointmentFee,
  deletePayment
} from "@/app/actions/admin-appointments";
import { generateInvoice } from "@/app/actions/admin-invoices";

export function PaymentsClient({ initialAppointments, initialTransactions, allAppointments, initialFilter }: any) {
  const [view, setView] = useState(initialFilter === "pending" ? "appointments" : "transactions");
  const [appointments, setAppointments] = useState(initialAppointments);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");

  const [loading, setLoading] = useState(false);
  const [invoiceLoadingId, setInvoiceLoadingId] = useState<string | null>(null);

  const handleDownloadInvoice = async (aptId: string) => {
    setInvoiceLoadingId(aptId);
    const res = await generateInvoice(aptId);
    if (res.error) toast.error(res.error);
    else window.open(`/invoice/${res.token}`, "_blank");
    setInvoiceLoadingId(null);
  };

  // Modals state
  const [payApt, setPayApt] = useState<any>(null);
  const [payAmount, setPayAmount] = useState<number | "">("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [payNotes, setPayNotes] = useState("");
  const [payRef, setPayRef] = useState("");

  const [editTx, setEditTx] = useState<any>(null);
  const [editAmount, setEditAmount] = useState<number | "">("");
  const [editMethod, setEditMethod] = useState("CASH");
  const [editDate, setEditDate] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editRef, setEditRef] = useState("");

  // Manual Payment State
  const [manualPaymentOpen, setManualPaymentOpen] = useState(false);
  const [selectedAptId, setSelectedAptId] = useState("");
  const [manualAmount, setManualAmount] = useState<number | "">("");
  const [manualType, setManualType] = useState<"ADVANCE" | "BALANCE" | "FULL">("BALANCE");
  const [manualMethod, setManualMethod] = useState("CASH");
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [manualRef, setManualRef] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [sendEmailReceipt, setSendEmailReceipt] = useState(true);
  const [aptSearchQuery, setAptSearchQuery] = useState("");
  const [manualLoading, setManualLoading] = useState(false);

  // Status Update Modal State
  const [statusModalApt, setStatusModalApt] = useState<any>(null);
  const [newPayStatus, setNewPayStatus] = useState<any>("PENDING");
  const [syncAmountsOnStatus, setSyncAmountsOnStatus] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [syncAllLoading, setSyncAllLoading] = useState(false);

  const candidateAppointments = allAppointments || appointments;
  const selectedAppointment = candidateAppointments.find((a: any) => a.id === selectedAptId);
  const selectedRemaining = selectedAppointment 
    ? Math.max(0, selectedAppointment.totalAmount - (selectedAppointment.advancePaid + selectedAppointment.balancePaid))
    : 0;

  const handleOpenManualPayment = (preselectedApt?: any) => {
    if (preselectedApt) {
      setSelectedAptId(preselectedApt.id);
      const rem = Math.max(0, preselectedApt.totalAmount - (preselectedApt.advancePaid + preselectedApt.balancePaid));
      setManualType(rem > 0 ? "BALANCE" : "FULL");
      setManualAmount(rem > 0 ? rem : preselectedApt.totalAmount);
    } else {
      setSelectedAptId("");
      setManualAmount("");
      setManualType("BALANCE");
    }
    setManualMethod("CASH");
    setManualDate(new Date().toISOString().slice(0, 16));
    setManualRef("");
    setManualNotes("");
    setSendEmailReceipt(true);
    setAptSearchQuery("");
    setManualPaymentOpen(true);
  };

  const handleSelectAppointment = (aptId: string) => {
    setSelectedAptId(aptId);
    const apt = candidateAppointments.find((a: any) => a.id === aptId);
    if (apt) {
      const remaining = Math.max(0, apt.totalAmount - (apt.advancePaid + apt.balancePaid));
      if (manualType === "ADVANCE") {
        setManualAmount(apt.specialist?.advanceAmount || Math.round(apt.totalAmount * 0.25) || 500);
      } else if (manualType === "FULL") {
        setManualAmount(apt.totalAmount || 0);
      } else {
        setManualAmount(remaining > 0 ? remaining : apt.totalAmount);
      }
    }
  };

  const handleTypeChange = (type: "ADVANCE" | "BALANCE" | "FULL") => {
    setManualType(type);
    if (selectedAppointment) {
      const remaining = Math.max(0, selectedAppointment.totalAmount - (selectedAppointment.advancePaid + selectedAppointment.balancePaid));
      if (type === "ADVANCE") {
        setManualAmount(selectedAppointment.specialist?.advanceAmount || Math.round(selectedAppointment.totalAmount * 0.25) || 500);
      } else if (type === "FULL") {
        setManualAmount(selectedAppointment.totalAmount || 0);
      } else {
        setManualAmount(remaining > 0 ? remaining : selectedAppointment.totalAmount);
      }
    }
  };

  const handleRecordManualPayment = async () => {
    if (!selectedAptId) {
      return toast.error("Please select an appointment");
    }
    if (manualAmount === "" || Number(manualAmount) <= 0) {
      return toast.error("Please enter a valid amount greater than 0");
    }

    setManualLoading(true);
    const res = await recordManualPayment({
      appointmentId: selectedAptId,
      amount: Number(manualAmount),
      paymentType: manualType,
      method: manualMethod,
      date: manualDate,
      reference: manualRef,
      notes: manualNotes,
      sendEmail: sendEmailReceipt,
    });
    setManualLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Payment recorded successfully!");
      setManualPaymentOpen(false);
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  const filteredSelectableAppointments = candidateAppointments.filter((a: any) => {
    if (!aptSearchQuery) return true;
    const q = aptSearchQuery.toLowerCase();
    return (
      a.id.toLowerCase().includes(q) ||
      a.child?.name?.toLowerCase().includes(q) ||
      a.customer?.name?.toLowerCase().includes(q) ||
      a.customer?.phone?.toLowerCase().includes(q) ||
      a.specialist?.name?.toLowerCase().includes(q)
    );
  });

  const handleUpdateStatus = async () => {
    if (!statusModalApt) return;
    setStatusLoading(true);
    const res = await updateAppointmentPaymentStatus(statusModalApt.id, newPayStatus, syncAmountsOnStatus);
    setStatusLoading(false);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Payment status updated successfully!");
      setStatusModalApt(null);
      setTimeout(() => window.location.reload(), 800);
    }
  };

  const handleAutoSyncSingle = async (aptId: string) => {
    setStatusLoading(true);
    const res = await syncAppointmentPaymentStatus(aptId);
    setStatusLoading(false);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(`Synced! Status is now ${res.appointment?.paymentStatus}`);
      setStatusModalApt(null);
      setTimeout(() => window.location.reload(), 800);
    }
  };

  const handleSyncAll = async () => {
    setSyncAllLoading(true);
    const res = await syncAllPaymentStatuses();
    setSyncAllLoading(false);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(`Successfully auto-synced ${res.count} appointments!`);
      setTimeout(() => window.location.reload(), 800);
    }
  };

  const filteredAppointments = appointments.filter((apt: any) => {
    const searchLower = search.toLowerCase();
    const matchesSearch = apt.id.toLowerCase().includes(searchLower) ||
                          apt.child.name.toLowerCase().includes(searchLower) ||
                          apt.customer.name.toLowerCase().includes(searchLower) ||
                          apt.specialist.name.toLowerCase().includes(searchLower);
    
    if (statusFilter !== "ALL" && apt.paymentStatus !== statusFilter) return false;
    return matchesSearch;
  });

  const filteredTransactions = transactions.filter((t: any) => {
    const searchLower = search.toLowerCase();
    const matchesSearch = t.id.toLowerCase().includes(searchLower) ||
                          t.appointmentId.toLowerCase().includes(searchLower) ||
                          t.appointment.child.name.toLowerCase().includes(searchLower) ||
                          t.appointment.customer.name.toLowerCase().includes(searchLower);
    
    if (methodFilter !== "ALL" && t.method !== methodFilter) return false;
    return matchesSearch;
  });

  const handleRecordBalance = async () => {
    if (payAmount === "" || Number(payAmount) <= 0) return toast.error("Invalid amount");
    setLoading(true);
    const res = await markBalanceReceived(payApt.id, Number(payAmount), payMethod, `${payNotes} ${payRef ? 'Ref: '+payRef : ''}`.trim());
    setLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Payment recorded");
      setPayApt(null);
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  const handleEditTx = async () => {
    if (editAmount === "" || Number(editAmount) <= 0) return toast.error("Invalid amount");
    setLoading(true);
    const res = await editOfflinePayment(editTx.id, {
      amount: Number(editAmount),
      method: editMethod,
      date: new Date(editDate).toISOString(),
      notes: editNotes,
      reference: editRef,
    });
    setLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Transaction updated");
      setEditTx(null);
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  const handleDeletePayment = async (txId: string, amount: number) => {
    if (!confirm(`Are you sure you want to delete this payment of ₹${amount}? This will deduct the amount from the appointment balance.`)) return;
    setLoading(true);
    const res = await deletePayment(txId);
    setLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Payment deleted successfully.");
      setTimeout(() => window.location.reload(), 600);
    }
  };

  const totalRevenue = transactions.reduce((sum: number, t: any) => sum + t.amount, 0);

  const formatRs = (val: number) =>
    `Rs. ${Math.round(val).toLocaleString("en-IN")}`;

  const downloadPaymentsPdf = () => {
    try {
      const doc = new jsPDF("landscape");
      const isTxView = view === "transactions";

      doc.setFontSize(18);
      doc.setTextColor(4, 120, 87);
      doc.text(
        isTxView
          ? "My Lantern - Payment Transactions Report"
          : "My Lantern - Appointment Financials Report",
        14,
        18
      );

      doc.setFontSize(10);
      doc.setTextColor(90, 90, 90);
      const filterDesc = isTxView
        ? `Method: ${methodFilter}${search ? ` | Search: "${search}"` : ""} | Records: ${filteredTransactions.length}`
        : `Payment Status: ${statusFilter}${search ? ` | Search: "${search}"` : ""} | Records: ${filteredAppointments.length}`;
      doc.text(filterDesc, 14, 25);
      doc.text(`Generated: ${format(new Date(), "dd MMM yyyy, hh:mm a")}`, 14, 30);

      if (isTxView) {
        const filteredTotal = filteredTransactions.reduce(
          (sum: number, t: any) => sum + (t.amount || 0),
          0
        );

        autoTable(doc, {
          startY: 36,
          head: [["Summary", "Value"]],
          body: [
            ["Total Filtered Transactions", String(filteredTransactions.length)],
            ["Total Filtered Receipts", formatRs(filteredTotal)],
            ["All Transactions Total", formatRs(totalRevenue)],
          ],
          theme: "grid",
          headStyles: { fillColor: [4, 120, 87] },
          styles: { fontSize: 8.5 },
          tableWidth: 120,
        });

        const startTableY = (doc as any).lastAutoTable.finalY + 8;
        autoTable(doc, {
          startY: startTableY,
          head: [["Tx ID", "Date", "Parent", "Child", "Specialist", "Type", "Method", "Reference", "Amount"]],
          body:
            filteredTransactions.length > 0
              ? [
                  ...filteredTransactions.map((t: any) => [
                    t.id.slice(-8).toUpperCase(),
                    format(new Date(t.date), "dd MMM yyyy"),
                    t.appointment?.customer?.name || "-",
                    t.appointment?.child?.name || "-",
                    t.appointment?.specialist?.name || "-",
                    t.type || "-",
                    t.method || "-",
                    t.reference || "-",
                    formatRs(t.amount || 0),
                  ]),
                  ["TOTAL", "", "", "", "", "", "", "", formatRs(filteredTotal)],
                ]
              : [["No transactions match current filter", "", "", "", "", "", "", "", "-"]],
          theme: "grid",
          headStyles: { fillColor: [4, 120, 87] },
          styles: { fontSize: 8 },
        });

        doc.save(`My_Lantern_Payments_Transactions_${format(new Date(), "yyyyMMdd")}.pdf`);
      } else {
        const totalBilled = filteredAppointments.reduce((s: number, a: any) => s + (a.totalAmount || 0), 0);
        const totalPaid = filteredAppointments.reduce(
          (s: number, a: any) => s + (a.advancePaid || 0) + (a.balancePaid || 0),
          0
        );
        const totalBalance = filteredAppointments.reduce(
          (s: number, a: any) => s + Math.max(0, (a.totalAmount || 0) - ((a.advancePaid || 0) + (a.balancePaid || 0))),
          0
        );

        autoTable(doc, {
          startY: 36,
          head: [["Summary", "Value"]],
          body: [
            ["Total Filtered Appointments", String(filteredAppointments.length)],
            ["Total Billed Fee", formatRs(totalBilled)],
            ["Total Received", formatRs(totalPaid)],
            ["Total Pending Balance", formatRs(totalBalance)],
          ],
          theme: "grid",
          headStyles: { fillColor: [4, 120, 87] },
          styles: { fontSize: 8.5 },
          tableWidth: 120,
        });

        const startTableY = (doc as any).lastAutoTable.finalY + 8;
        autoTable(doc, {
          startY: startTableY,
          head: [["Appt ID", "Date", "Parent", "Child", "Specialist", "Payment Status", "Total Fee", "Paid", "Pending"]],
          body:
            filteredAppointments.length > 0
              ? [
                  ...filteredAppointments.map((a: any) => {
                    const paid = (a.advancePaid || 0) + (a.balancePaid || 0);
                    const rem = Math.max(0, (a.totalAmount || 0) - paid);
                    return [
                      a.id.slice(-8).toUpperCase(),
                      format(new Date(a.date), "dd MMM yyyy"),
                      a.customer?.name || "-",
                      a.child?.name || "-",
                      a.specialist?.name || "-",
                      (a.paymentStatus || "PENDING").replace("_", " "),
                      formatRs(a.totalAmount || 0),
                      formatRs(paid),
                      formatRs(rem),
                    ];
                  }),
                  ["TOTAL", "", "", "", "", "", formatRs(totalBilled), formatRs(totalPaid), formatRs(totalBalance)],
                ]
              : [["No appointments match current filter", "", "", "", "", "", "", "", "-"]],
          theme: "grid",
          headStyles: { fillColor: [4, 120, 87] },
          styles: { fontSize: 8 },
        });

        doc.save(`My_Lantern_Payments_Appointments_${format(new Date(), "yyyyMMdd")}.pdf`);
      }

      toast.success("Payment report PDF downloaded");
    } catch (err) {
      console.error("Failed to generate payments PDF:", err);
      toast.error("Failed to generate PDF");
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-display font-medium text-slate-900 tracking-tight">Payment Management</h1>
          <p className="text-slate-500 mt-2">Manage appointments financials, record balance, and edit transactions.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={downloadPaymentsPdf}
            className="border-emerald-200 text-emerald-800 hover:bg-emerald-50 text-xs h-9 px-3"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Download PDF Report
          </Button>

          <Button
            variant="outline"
            onClick={handleSyncAll}
            disabled={syncAllLoading}
            className="border-slate-200 text-slate-700 hover:bg-slate-50 text-xs h-9 px-3"
            title="Recalculate and synchronize payment statuses across all appointments"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${syncAllLoading ? "animate-spin" : ""}`} />
            {syncAllLoading ? "Syncing..." : "Auto-Sync Statuses"}
          </Button>

          <Button 
            onClick={() => handleOpenManualPayment()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm font-medium h-9 px-4"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add Payment Manually
          </Button>

          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button onClick={() => setView("appointments")} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${view === "appointments" ? "bg-white shadow text-slate-900" : "text-slate-500 hover:text-slate-700"}`}>Appointments</button>
            <button onClick={() => setView("transactions")} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${view === "transactions" ? "bg-white shadow text-slate-900" : "text-slate-500 hover:text-slate-700"}`}>Transactions</button>
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <Input 
            placeholder="Search by Customer, Child, ID..." 
            className="pl-9 bg-slate-50 border-transparent focus-visible:bg-white"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {view === "appointments" && (
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-md text-sm bg-slate-50">
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="ADVANCE_PAID">Advance Paid</option>
            <option value="FULLY_PAID">Fully Paid</option>
          </select>
        )}
        {view === "transactions" && (
          <select value={methodFilter} onChange={e => setMethodFilter(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-md text-sm bg-slate-50">
            <option value="ALL">All Methods</option>
            <option value="RAZORPAY">Razorpay</option>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="OTHER">Other</option>
          </select>
        )}
      </div>

      {view === "appointments" && (
        <Card className="rounded-2xl border-slate-100 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4 px-6">
            <CardTitle className="text-lg font-medium text-slate-800">Appointments Financials</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {filteredAppointments.length === 0 ? (
              <div className="p-10 text-center text-slate-500">No records found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Appointment</th>
                      <th className="px-6 py-4">Financials</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredAppointments.map((apt: any) => {
                      const remaining = apt.totalAmount - (apt.advancePaid + apt.balancePaid);
                      return (
                      <tr key={apt.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-900">{apt.child.name}</div>
                          <div className="text-xs text-slate-500 mt-1">{format(new Date(apt.date), "MMM d, yyyy")} • {apt.startTime}</div>
                          <div className="font-mono text-[10px] text-slate-400 mt-1">#{apt.id}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1 text-xs w-48">
                            <div className="flex justify-between"><span className="text-slate-500">Total Fee:</span><span className="font-medium">₹{apt.totalAmount}</span></div>
                            <div className="flex justify-between"><span className="text-slate-500">Adv Rcvd:</span><span className="text-emerald-600 font-medium">₹{apt.advancePaid}</span></div>
                            <div className="flex justify-between"><span className="text-slate-500">Bal Rcvd:</span><span className="text-blue-600 font-medium">₹{apt.balancePaid}</span></div>
                            <div className="flex justify-between pt-1 mt-1 border-t border-slate-100"><span className="text-slate-700 font-medium">Remaining:</span><span className={`font-bold ${remaining > 0 ? "text-amber-600" : "text-emerald-600"}`}>₹{remaining}</span></div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => {
                              setStatusModalApt(apt);
                              setNewPayStatus(apt.paymentStatus);
                              setSyncAmountsOnStatus(false);
                            }}
                            className="group/badge inline-flex items-center gap-1.5 text-left focus:outline-none cursor-pointer"
                            title="Click to manually update or auto-sync payment status"
                          >
                            <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase transition-all group-hover/badge:ring-2 group-hover/badge:ring-offset-1 ${apt.paymentStatus === 'FULLY_PAID' ? 'bg-emerald-100 text-emerald-800 group-hover/badge:ring-emerald-400' : apt.paymentStatus === 'ADVANCE_PAID' ? 'bg-blue-100 text-blue-800 group-hover/badge:ring-blue-400' : 'bg-amber-100 text-amber-800 group-hover/badge:ring-amber-400'}`}>
                              {apt.paymentStatus.replace("_", " ")}
                            </span>
                            <Edit className="w-3 h-3 text-slate-400 opacity-60 group-hover/badge:opacity-100 transition-opacity" />
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex flex-col items-end gap-2">
                            <Button size="sm" variant="outline" className="h-8" onClick={() => handleDownloadInvoice(apt.id)} disabled={invoiceLoadingId === apt.id}>
                              {invoiceLoadingId === apt.id ? <IndianRupee className="w-3 h-3 mr-1.5 animate-pulse" /> : <FileText className="w-3 h-3 mr-1.5" />} Invoice
                            </Button>
                            <Button asChild size="sm" variant="outline" className="h-8">
                              <Link href={`/admin/appointments/${apt.id}`}><Eye className="w-3 h-3 mr-1.5" /> View</Link>
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => {
                              setStatusModalApt(apt);
                              setNewPayStatus(apt.paymentStatus);
                              setSyncAmountsOnStatus(false);
                            }} className="h-8 text-xs text-slate-600 hover:text-slate-900 border border-slate-100">
                              <Activity className="w-3 h-3 mr-1.5 text-blue-500" /> Status
                            </Button>
                            {remaining > 0 && apt.status !== "CANCELLED" ? (
                              <Button size="sm" onClick={() => handleOpenManualPayment(apt)} className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white">
                                <CreditCard className="w-3 h-3 mr-1.5" /> Record Payment
                              </Button>
                            ) : apt.status !== "CANCELLED" ? (
                              <Button size="sm" variant="outline" onClick={() => handleOpenManualPayment(apt)} className="h-8 text-slate-600">
                                <Plus className="w-3 h-3 mr-1.5" /> Add Payment
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )})}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {view === "transactions" && (
        <Card className="rounded-2xl border-slate-100 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-4 px-6 flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-medium text-slate-800">Transaction History</CardTitle>
            <div className="text-sm font-semibold text-emerald-700">Total: ₹{totalRevenue}</div>
          </CardHeader>
          <CardContent className="p-0">
            {filteredTransactions.length === 0 ? (
              <div className="p-10 text-center text-slate-500">No transactions found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Transaction Details</th>
                      <th className="px-6 py-4">Appointment</th>
                      <th className="px-6 py-4">Amount</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredTransactions.map((t: any) => (
                      <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-900">{format(new Date(t.date), "MMM d, yyyy • p")}</div>
                          <div className="text-xs text-slate-500 mt-1">{t.method} • {t.type}</div>
                          <div className="font-mono text-[10px] text-slate-400 mt-1">ID: {t.id}</div>
                          {t.notes && <p className="text-[10px] text-slate-400 mt-1">{t.notes}</p>}
                        </td>
                        <td className="px-6 py-4">
                          <Link href={`/admin/appointments/${t.appointmentId}`} className="text-primary hover:underline font-medium text-sm">
                            {t.appointment.child.name}
                          </Link>
                          <div className="text-xs text-slate-500 mt-0.5">Appt: {format(new Date(t.appointment.date), "MMM d, yyyy")}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900 text-base">₹{t.amount}</div>
                          <div className="text-[10px] font-medium text-emerald-600 uppercase">{t.status}</div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex flex-col items-end gap-2">
                            <div className="flex items-center gap-1.5">
                              <Button variant="ghost" size="sm" onClick={() => {
                                setEditTx(t);
                                setEditAmount(t.amount);
                                setEditMethod(t.method);
                                setEditDate(new Date(t.date).toISOString().slice(0, 16));
                                setEditNotes(t.notes || "");
                                setEditRef(t.reference || "");
                              }} className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border border-blue-100 h-8 px-2.5">
                                <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleDeletePayment(t.id, t.amount)} className="text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-100 h-8 px-2.5">
                                <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                              </Button>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Button size="sm" variant="ghost" onClick={() => handleDownloadInvoice(t.appointmentId)} disabled={invoiceLoadingId === t.appointmentId} className="h-8 text-slate-500">
                                {invoiceLoadingId === t.appointmentId ? <IndianRupee className="w-3 h-3 mr-1.5 animate-pulse" /> : <FileText className="w-3 h-3 mr-1.5" />} Invoice
                              </Button>
                              <Button asChild size="sm" variant="ghost" className="h-8 text-slate-500">
                                <Link href={`/admin/appointments/${t.appointmentId}`}><Eye className="w-3 h-3 mr-1.5" /> View</Link>
                              </Button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* RECORD BALANCE MODAL */}
      <Dialog open={!!payApt} onOpenChange={(open) => !open && setPayApt(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Record Balance Payment</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Amount Received</Label>
              <Input type="number" value={payAmount} onChange={e => setPayAmount(Number(e.target.value))} max={payApt?.totalAmount - (payApt?.advancePaid + payApt?.balancePaid)} />
            </div>
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <select value={payMethod} onChange={e => setPayMethod(e.target.value)} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
                <option value="CASH">Cash</option><option value="UPI">UPI</option><option value="CARD">Card POS</option><option value="BANK_TRANSFER">Bank Transfer</option><option value="OTHER">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Reference</Label><Input value={payRef} onChange={e => setPayRef(e.target.value)} placeholder="Txn ID, Cheque No" />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label><Input value={payNotes} onChange={e => setPayNotes(e.target.value)} placeholder="Optional" />
            </div>
            <Button onClick={handleRecordBalance} disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700">Save Payment</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* EDIT TX MODAL */}
      <Dialog open={!!editTx} onOpenChange={(open) => !open && setEditTx(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Offline Payment</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Amount</Label><Input type="number" value={editAmount} onChange={e => setEditAmount(Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>Date & Time</Label><Input type="datetime-local" value={editDate} onChange={e => setEditDate(e.target.value)} /></div>
            </div>
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <select value={editMethod} onChange={e => setEditMethod(e.target.value)} className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm">
                <option value="CASH">Cash</option><option value="UPI">UPI</option><option value="CARD">Card POS</option><option value="BANK_TRANSFER">Bank Transfer</option><option value="OTHER">Other</option>
              </select>
            </div>
            <div className="space-y-2"><Label>Reference Number</Label><Input value={editRef} onChange={e => setEditRef(e.target.value)} placeholder="Txn ID, Cheque No, etc." /></div>
            <div className="space-y-2"><Label>Notes</Label><Input value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder="Optional notes" /></div>
            <Button onClick={handleEditTx} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">Save Changes</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ADD PAYMENT MANUALLY MODAL */}
      <Dialog open={manualPaymentOpen} onOpenChange={(open) => !open && setManualPaymentOpen(false)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900 text-lg">
              <CreditCard className="w-5 h-5 text-emerald-600" />
              Add Payment Manually
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* 1. Appointment Selection */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Select Appointment *</Label>
              
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <Input
                  placeholder="Type patient, parent, phone, or ID to filter..."
                  value={aptSearchQuery}
                  onChange={(e) => setAptSearchQuery(e.target.value)}
                  className="pl-8 text-xs bg-slate-50 h-9 mb-2"
                />
              </div>

              <select
                value={selectedAptId}
                onChange={(e) => handleSelectAppointment(e.target.value)}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">-- Choose an Appointment --</option>
                {filteredSelectableAppointments.map((apt: any) => {
                  const remaining = Math.max(0, apt.totalAmount - (apt.advancePaid + apt.balancePaid));
                  const dateStr = apt.date ? format(new Date(apt.date), "MMM d") : "";
                  return (
                    <option key={apt.id} value={apt.id}>
                      {apt.child?.name || "Child"} (Parent: {apt.customer?.name || "Parent"}) • {apt.specialist?.name} • {dateStr} • Fee: ₹{apt.totalAmount} (Due: ₹{remaining})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Selected Appointment Summary Card */}
            {selectedAppointment && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-900 text-sm">{selectedAppointment.child?.name}</span>
                    <span className="text-slate-500 ml-1.5">(Parent: {selectedAppointment.customer?.name} • {selectedAppointment.customer?.phone})</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">#{selectedAppointment.id.slice(-6)}</span>
                </div>
                <div className="text-slate-600">
                  Specialist: <span className="font-medium text-slate-800">{selectedAppointment.specialist?.name}</span> ({selectedAppointment.specialist?.designation})
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-slate-700">
                  <div>Total: <span className="font-semibold text-slate-900">₹{selectedAppointment.totalAmount}</span></div>
                  <div>Paid: <span className="font-semibold text-emerald-600">₹{selectedAppointment.advancePaid + selectedAppointment.balancePaid}</span></div>
                  <div>Remaining: <span className="font-bold text-amber-600">₹{selectedRemaining}</span></div>
                </div>
                <div className="flex gap-2 pt-1">
                  {selectedRemaining > 0 && (
                    <button
                      type="button"
                      onClick={() => setManualAmount(selectedRemaining)}
                      className="px-2 py-1 bg-white border border-slate-200 rounded text-[11px] font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
                    >
                      Fill Remaining (₹{selectedRemaining})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setManualAmount(selectedAppointment.totalAmount)}
                    className="px-2 py-1 bg-white border border-slate-200 rounded text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    Fill Total (₹{selectedAppointment.totalAmount})
                  </button>
                </div>
              </div>
            )}

            {/* 2. Payment Type */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Payment Type</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["BALANCE", "ADVANCE", "FULL"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeChange(type)}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-all ${
                      manualType === type
                        ? "bg-emerald-50 border-emerald-500 text-emerald-700 font-bold shadow-sm"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {type === "BALANCE" ? "Balance" : type === "ADVANCE" ? "Advance" : "Full Fee"}
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Amount & Method */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Amount Received (₹) *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                  <Input
                    type="number"
                    min="1"
                    placeholder="e.g. 1500"
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value === "" ? "" : Number(e.target.value))}
                    className="pl-7 font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Payment Method *</Label>
                <select
                  value={manualMethod}
                  onChange={(e) => setManualMethod(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                  <option value="CARD">Card (POS Terminal)</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT/IMPS)</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            {/* 4. Date & Time */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Payment Date & Time</Label>
              <Input
                type="datetime-local"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="text-xs"
              />
            </div>

            {/* 5. Reference Number */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Reference / Txn ID (Optional)</Label>
              <Input
                placeholder="e.g. UPI Ref / Cheque No / Bank UTR"
                value={manualRef}
                onChange={(e) => setManualRef(e.target.value)}
                className="text-xs"
              />
            </div>

            {/* 6. Notes */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Notes (Optional)</Label>
              <Input
                placeholder="e.g. Received at clinic reception desk"
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                className="text-xs"
              />
            </div>

            {/* 7. Send Email Checkbox */}
            <label className="flex items-center gap-2 pt-1 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sendEmailReceipt}
                onChange={(e) => setSendEmailReceipt(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
              />
              <span>Send payment receipt & confirmation email to parent</span>
            </label>

            <div className="pt-2 flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setManualPaymentOpen(false)}
                className="flex-1"
                disabled={manualLoading}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleRecordManualPayment}
                disabled={manualLoading || !selectedAptId || !manualAmount}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
              >
                {manualLoading ? "Recording..." : "Record Payment"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* UPDATE PAYMENT STATUS MODAL */}
      <Dialog open={!!statusModalApt} onOpenChange={(open) => !open && setStatusModalApt(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900 text-lg">
              <Activity className="w-5 h-5 text-blue-600" />
              Update Payment Status
            </DialogTitle>
          </DialogHeader>

          {statusModalApt && (
            <div className="space-y-4 py-2">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <div className="font-semibold text-slate-800">{statusModalApt.child?.name} (Parent: {statusModalApt.customer?.name})</div>
                <div className="text-slate-500">Booking ID: #{statusModalApt.id}</div>
                <div className="flex justify-between pt-1 text-slate-700 border-t border-slate-200">
                  <span>Fee: ₹{statusModalApt.totalAmount}</span>
                  <span>Paid: ₹{statusModalApt.advancePaid + statusModalApt.balancePaid}</span>
                  <span className="font-bold">Current: {statusModalApt.paymentStatus}</span>
                </div>
              </div>

              {/* Automatic Sync Option */}
              <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-blue-900">Automatic Status Calculation</div>
                  <div className="text-[11px] text-blue-700">Calculate status based on actual fee and payments</div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={statusLoading}
                  onClick={() => handleAutoSyncSingle(statusModalApt.id)}
                  className="bg-white border-blue-200 text-blue-700 hover:bg-blue-100 h-8 text-xs shrink-0"
                >
                  <RefreshCw className={`w-3 h-3 mr-1 ${statusLoading ? "animate-spin" : ""}`} /> Auto-Sync
                </Button>
              </div>

              {/* Manual Status Override */}
              <div className="space-y-2 pt-1">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Manual Status Override</Label>
                <div className="grid grid-cols-2 gap-2">
                  {(["PENDING", "ADVANCE_PAID", "PARTIALLY_PAID", "FULLY_PAID"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNewPayStatus(st)}
                      className={`p-2.5 rounded-lg border text-xs font-semibold text-center transition-all ${
                        newPayStatus === st
                          ? "bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {st.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sync Amounts Checkbox */}
              {newPayStatus === "FULLY_PAID" && (
                <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer select-none bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <input
                    type="checkbox"
                    checked={syncAmountsOnStatus}
                    onChange={(e) => setSyncAmountsOnStatus(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 mt-0.5"
                  />
                  <span>Automatically adjust recorded balance to equal full fee (₹{statusModalApt.totalAmount})</span>
                </label>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStatusModalApt(null)}
                  className="flex-1"
                  disabled={statusLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleUpdateStatus}
                  disabled={statusLoading || (newPayStatus === statusModalApt.paymentStatus && !syncAmountsOnStatus)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  {statusLoading ? "Saving..." : "Save Manual Status"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
