"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  markBalanceReceived, 
  reassignFaculty, 
  editOfflinePayment, 
  recordManualPayment,
  updateAppointmentPaymentStatus,
  syncAppointmentPaymentStatus,
  updateAppointmentFee,
  updateAppointmentSpecialistPayout,
  updateAppointmentDetails,
  deletePayment
} from "@/app/actions/admin-appointments";
import { generateInvoice, sendInvoiceEmail } from "@/app/actions/admin-invoices";
import { toast } from "sonner";
import { IndianRupee, ArrowLeft, RefreshCw, CheckCircle, CreditCard, UserPlus, FileText, Download, Send, MessageCircle, Edit, Activity, Trash2 } from "lucide-react";
import Link from "next/link";

export function AppointmentDetailClient({ appointment, specialists, isAdmin }: any) {
  const [balanceAmount, setBalanceAmount] = useState(appointment.totalAmount - (appointment.advancePaid + appointment.balancePaid));
  const [paymentType, setPaymentType] = useState<"ADVANCE" | "BALANCE" | "FULL">("BALANCE");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [sendReceiptEmail, setSendReceiptEmail] = useState(true);
  const [reassignSpecId, setReassignSpecId] = useState(appointment.specialistId);
  const [loading, setLoading] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  // Status & Fee Management States
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newPayStatus, setNewPayStatus] = useState<any>(appointment.paymentStatus);
  const [syncAmounts, setSyncAmounts] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const [feeDialogOpen, setFeeDialogOpen] = useState(false);
  const [newFee, setNewFee] = useState<number | "">(appointment.totalAmount || appointment.specialist?.consultationFee || 0);
  const [feeLoading, setFeeLoading] = useState(false);

  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);
  const [newSpecialistPayout, setNewSpecialistPayout] = useState<number | "">(
    appointment.specialistPayout !== null && appointment.specialistPayout !== undefined
      ? appointment.specialistPayout
      : appointment.specialist?.payoutAmount ?? 0
  );
  const [payoutLoading, setPayoutLoading] = useState(false);

  const [editApptOpen, setEditApptOpen] = useState(false);
  const [editApptLoading, setEditApptLoading] = useState(false);
  const [editApptForm, setEditApptForm] = useState({
    specialistId: appointment.specialistId || "",
    date: new Date(appointment.date).toISOString().slice(0, 10),
    startTime: appointment.startTime || "10:00",
    endTime: appointment.endTime || "11:00",
    status: appointment.status || "CONFIRMED",
    reason: appointment.reason || "",
    additionalInfo: appointment.additionalInfo || "",
  });

  const handleSaveAppointmentDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditApptLoading(true);
    const res = await updateAppointmentDetails(appointment.id, editApptForm);
    setEditApptLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Appointment details updated");
      setEditApptOpen(false);
      setTimeout(() => window.location.reload(), 500);
    }
  };

  const handleUpdatePaymentStatus = async () => {
    setStatusLoading(true);
    const res = await updateAppointmentPaymentStatus(appointment.id, newPayStatus, syncAmounts);
    setStatusLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Payment status updated successfully!");
      setStatusDialogOpen(false);
      setTimeout(() => window.location.reload(), 600);
    }
  };

  const handleAutoSyncStatus = async () => {
    setStatusLoading(true);
    const res = await syncAppointmentPaymentStatus(appointment.id);
    setStatusLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success(`Payment status auto-synced to ${res.appointment?.paymentStatus}!`);
      setStatusDialogOpen(false);
      setTimeout(() => window.location.reload(), 600);
    }
  };

  const handleSaveFee = async () => {
    if (newFee === "" || Number(newFee) < 0) return toast.error("Invalid fee amount");
    setFeeLoading(true);
    const res = await updateAppointmentFee(appointment.id, Number(newFee));
    setFeeLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Consultation fee updated successfully!");
      setFeeDialogOpen(false);
      setTimeout(() => window.location.reload(), 600);
    }
  };

  const handleSaveSpecialistPayout = async () => {
    if (newSpecialistPayout !== "" && Number(newSpecialistPayout) < 0) {
      return toast.error("Invalid payout amount");
    }
    setPayoutLoading(true);
    const res = await updateAppointmentSpecialistPayout(
      appointment.id,
      newSpecialistPayout === "" ? null : Number(newSpecialistPayout)
    );
    setPayoutLoading(false);
    if (res.error) toast.error(res.error);
    else {
      toast.success("Specialist payout updated successfully!");
      setPayoutDialogOpen(false);
      setTimeout(() => window.location.reload(), 600);
    }
  };

  const handleGenerateInvoice = async () => {
    setInvoiceLoading(true);
    const res = await generateInvoice(appointment.id);
    if (res.error) toast.error(res.error);
    else window.open(`/invoice/${res.token}`, "_blank");
    setInvoiceLoading(false);
  };

  const handleSendEmail = async () => {
    setInvoiceLoading(true);
    // Ensure invoice exists first
    const invRes = await generateInvoice(appointment.id);
    if (invRes.error) {
      toast.error(invRes.error);
      setInvoiceLoading(false);
      return;
    }
    const res = await sendInvoiceEmail(appointment.id);
    if (res.error) toast.error(res.error);
    else toast.success("Invoice sent successfully to customer email.");
    setInvoiceLoading(false);
  };

  const handleWhatsApp = async () => {
    setInvoiceLoading(true);
    const invRes = await generateInvoice(appointment.id);
    if (invRes.error) {
      toast.error(invRes.error);
      setInvoiceLoading(false);
      return;
    }
    
    const invoiceUrl = `${window.location.origin}/invoice/${invRes.token}`;
    const amount = appointment.totalAmount;
    const paid = appointment.advancePaid + appointment.balancePaid;
    const bal = amount - paid;
    
    const message = `Hello ${appointment.customer.name},

Thank you for choosing My Lantern.

Your invoice for appointment ${appointment.id} is ready.

Total: ₹${amount}
Paid: ₹${paid}
Balance: ₹${bal}

Please find your secure invoice here:
${invoiceUrl}

My Lantern — Child & Family Consultation Centre
+91 90617 57373`;

    const waLink = `https://wa.me/${appointment.customer.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(waLink, "_blank");
    setInvoiceLoading(false);
  };
  const [payOpen, setPayOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  // Edit Transaction states
  const [editTxOpen, setEditTxOpen] = useState(false);
  const [editTxId, setEditTxId] = useState("");
  const [editAmount, setEditAmount] = useState<number | "">("");
  const [editMethod, setEditMethod] = useState("CASH");
  const [editDate, setEditDate] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editRef, setEditRef] = useState("");

  const remainingBalance = appointment.totalAmount - (appointment.advancePaid + appointment.balancePaid);

  const openEditModal = (t: any) => {
    setEditTxId(t.id);
    setEditAmount(t.amount);
    setEditMethod(t.method);
    setEditDate(new Date(t.date).toISOString().slice(0, 16));
    setEditNotes(t.notes || "");
    setEditRef(t.reference || "");
    setEditTxOpen(true);
  };

  const handleEditTx = async () => {
    if (editAmount === "" || Number(editAmount) <= 0) return toast.error("Invalid amount");
    setLoading(true);
    
    const res = await editOfflinePayment(editTxId, {
      amount: Number(editAmount),
      method: editMethod,
      date: new Date(editDate).toISOString(),
      notes: editNotes,
      reference: editRef,
    });
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Transaction updated");
      setEditTxOpen(false);
      setTimeout(() => window.location.reload(), 500);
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
      setTimeout(() => window.location.reload(), 500);
    }
  };

  const handlePayment = async () => {
    if (!balanceAmount || Number(balanceAmount) <= 0) return toast.error("Invalid amount");
    
    setLoading(true);
    const res = await recordManualPayment({
      appointmentId: appointment.id,
      amount: Number(balanceAmount),
      paymentType,
      method: paymentMethod,
      date: paymentDate,
      reference: paymentRef,
      notes: paymentNotes,
      sendEmail: sendReceiptEmail,
    });
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Payment recorded successfully");
      setPayOpen(false);
      setTimeout(() => window.location.reload(), 500);
    }
  };

  const handleReassign = async () => {
    if (reassignSpecId === appointment.specialistId) return toast.error("Select a different specialist");
    
    setLoading(true);
    const res = await reassignFaculty(appointment.id, reassignSpecId);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success("Faculty reassigned");
      setAssignOpen(false);
      setTimeout(() => window.location.reload(), 500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" asChild className="p-0 hover:bg-transparent text-slate-500">
          <Link href="/admin"><ArrowLeft className="w-5 h-5 mr-1" /> Back to Dashboard</Link>
        </Button>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Appointment Details</h1>
          <p className="text-slate-500">ID: {appointment.id}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditApptOpen(true)}
              className="h-8 text-xs border-slate-200 text-slate-700"
            >
              <Edit className="w-3.5 h-3.5 mr-1.5" />
              Edit Appointment
            </Button>
          )}
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
            appointment.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' :
            appointment.status === 'CANCELLED' ? 'bg-rose-100 text-rose-800' :
            'bg-amber-100 text-amber-800'
          }`}>
            {appointment.status}
          </span>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => {
                setNewPayStatus(appointment.paymentStatus);
                setSyncAmounts(false);
                setStatusDialogOpen(true);
              }}
              className="inline-flex items-center gap-1.5 focus:outline-none cursor-pointer group/st"
              title="Click to manually update or auto-sync payment status"
            >
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase transition-all group-hover/st:ring-2 group-hover/st:ring-offset-1 ${
                appointment.paymentStatus === 'FULLY_PAID' ? 'bg-emerald-100 text-emerald-800 group-hover/st:ring-emerald-400' :
                appointment.paymentStatus === 'ADVANCE_PAID' ? 'bg-amber-100 text-amber-800 group-hover/st:ring-amber-400' :
                'bg-rose-100 text-rose-800 group-hover/st:ring-rose-400'
              }`}>
                {appointment.paymentStatus.replace('_', ' ')}
              </span>
              <Edit className="w-3.5 h-3.5 text-slate-400 group-hover/st:text-slate-700" />
            </button>
          ) : (
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
              appointment.paymentStatus === 'FULLY_PAID' ? 'bg-emerald-100 text-emerald-800' :
              appointment.paymentStatus === 'ADVANCE_PAID' ? 'bg-amber-100 text-amber-800' :
              'bg-rose-100 text-rose-800'
            }`}>
              {appointment.paymentStatus.replace('_', ' ')}
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* INFO COLUMN */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Session Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-500">Patient / Child</p>
                <p className="font-semibold text-slate-900">{appointment.child.name}</p>
              </div>
              <div>
                <p className="text-slate-500">Parent / Guardian</p>
                <p className="font-semibold text-slate-900">{appointment.customer.name}</p>
                <p className="text-xs text-slate-500">{appointment.customer.email || "No email provided"}</p>
                <p className="text-xs text-slate-500">{appointment.customer.phone}</p>
              </div>
              <div>
                <p className="text-slate-500">Date & Time</p>
                <p className="font-semibold text-slate-900">{format(new Date(appointment.date), "PPP")}</p>
                <p className="text-slate-900">{appointment.startTime} - {appointment.endTime}</p>
              </div>
              <div>
                <p className="text-slate-500">Faculty / Specialist</p>
                <p className="font-semibold text-slate-900">{appointment.specialist.name}</p>
                <p className="text-xs font-medium text-amber-600">{appointment.specialist.designation}{appointment.specialist.category && appointment.specialist.category !== appointment.specialist.designation ? ` • ${appointment.specialist.category}` : ""}</p>
                
                {isAdmin && (
                  <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
                    <DialogTrigger asChild>
                      <Button variant="link" size="sm" className="h-auto p-0 mt-1 text-primary">
                        <RefreshCw className="w-3 h-3 mr-1" /> Reassign
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Reassign Faculty</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Select New Specialist</Label>
                          <select 
                            value={reassignSpecId}
                            onChange={(e) => setReassignSpecId(e.target.value)}
                            className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                          >
                            {specialists.map((s: any) => (
                              <option key={s.id} value={s.id}>{s.name} ({s.designation || s.category})</option>
                            ))}
                          </select>
                        </div>
                        <Button onClick={handleReassign} disabled={loading} className="w-full">
                          Confirm Reassignment
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardContent>
          </Card>

          {/* PAYMENT HISTORY */}
          <Card>
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
            </CardHeader>
            <CardContent>
              {appointment.transactions?.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">No transactions recorded.</p>
              ) : (
                <div className="space-y-4">
                  {appointment.transactions?.map((t: any) => (
                    <div key={t.id} className="flex justify-between items-center p-3 border border-slate-100 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${t.type === 'ADVANCE' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}>
                          <CreditCard className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{t.type}</p>
                          <p className="text-xs text-slate-500">{format(new Date(t.date), "PPP p")} • {t.method}</p>
                          {t.notes && <p className="text-[10px] text-slate-400 mt-0.5">{t.notes}</p>}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <div className="text-right">
                          <p className="font-bold text-slate-900">₹{t.amount}</p>
                          <p className="text-[10px] font-medium text-emerald-600 uppercase">{t.status}</p>
                        </div>
                        {isAdmin && (
                          <div className="flex items-center gap-1 mt-1">
                            <Button variant="ghost" size="sm" onClick={() => openEditModal(t)} className="h-6 px-2 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                              Edit
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDeletePayment(t.id, t.amount)} className="h-6 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50">
                              <Trash2 className="w-3 h-3 mr-1" /> Delete
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* PAYMENT SUMMARY COLUMN */}
        <div className="space-y-6">
          <Card className="bg-slate-900 text-white border-0 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 p-6 opacity-10">
              <IndianRupee className="w-24 h-24" />
            </div>
            <CardHeader className="relative z-10 pb-0">
              <CardTitle className="text-lg text-slate-200">Financial Summary</CardTitle>
            </CardHeader>
            <CardContent className="relative z-10 pt-4 space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400 text-sm">Total Fee</span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewFee(appointment.totalAmount || appointment.specialist?.consultationFee || 0);
                        setFeeDialogOpen(true);
                      }}
                      className="text-slate-400 hover:text-white transition-colors"
                      title="Edit Consultation Fee"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <span className="font-bold text-lg">₹{appointment.totalAmount}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400 text-sm">Advance Paid</span>
                <span className="font-medium text-emerald-400">₹{appointment.advancePaid}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-700 pb-4">
                <span className="text-slate-400 text-sm">Balance Paid</span>
                <span className="font-medium text-emerald-400">₹{appointment.balancePaid}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-slate-300 font-medium">Pending Balance</span>
                <span className="font-bold text-2xl text-amber-400">₹{remainingBalance}</span>
              </div>
              {isAdmin && (
                <div className="flex justify-between items-center pt-3 border-t border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 text-xs">Given to Specialist</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNewSpecialistPayout(
                          appointment.specialistPayout !== null && appointment.specialistPayout !== undefined
                            ? appointment.specialistPayout
                            : appointment.specialist?.payoutAmount ?? 0
                        );
                        setPayoutDialogOpen(true);
                      }}
                      className="text-slate-400 hover:text-white transition-colors"
                      title="Edit Payment Given to Specialist"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="font-semibold text-sm text-sky-300">
                    ₹{appointment.specialistPayout !== null && appointment.specialistPayout !== undefined
                      ? appointment.specialistPayout
                      : appointment.specialist?.payoutAmount ?? 0}
                  </span>
                </div>
              )}

              {isAdmin && appointment.status !== "CANCELLED" && (
                <div className="space-y-2 pt-2">
                  <Dialog open={payOpen} onOpenChange={setPayOpen}>
                    <DialogTrigger asChild>
                      <Button className={`w-full text-white border-0 ${remainingBalance > 0 ? "bg-emerald-600 hover:bg-emerald-700" : "bg-slate-700 hover:bg-slate-800"}`}>
                        {remainingBalance > 0 ? `Collect ₹${remainingBalance} Balance` : "Add Manual Payment"}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <CreditCard className="w-5 h-5 text-emerald-600" />
                          Record Manual Payment
                        </DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Payment Type</Label>
                          <div className="grid grid-cols-3 gap-2">
                            {(["BALANCE", "ADVANCE", "FULL"] as const).map((type) => (
                              <button
                                key={type}
                                type="button"
                                onClick={() => {
                                  setPaymentType(type);
                                  if (type === "ADVANCE") setBalanceAmount(appointment.specialist?.advanceAmount || Math.round(appointment.totalAmount * 0.25) || 500);
                                  else if (type === "FULL") setBalanceAmount(appointment.totalAmount);
                                  else setBalanceAmount(remainingBalance > 0 ? remainingBalance : appointment.totalAmount);
                                }}
                                className={`py-1.5 px-2 text-xs font-medium rounded-lg border text-center transition-all ${
                                  paymentType === type
                                    ? "bg-emerald-50 border-emerald-500 text-emerald-700 font-bold shadow-sm"
                                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {type === "BALANCE" ? "Balance" : type === "ADVANCE" ? "Advance" : "Full Fee"}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Amount (₹) *</Label>
                            <Input 
                              type="number" 
                              min="1"
                              value={balanceAmount} 
                              onChange={e => setBalanceAmount(Number(e.target.value))}
                              className="font-bold text-slate-900"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Method *</Label>
                            <select 
                              value={paymentMethod}
                              onChange={e => setPaymentMethod(e.target.value)}
                              className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                            >
                              <option value="CASH">Cash</option>
                              <option value="UPI">UPI (GPay/PhonePe)</option>
                              <option value="CARD">Card POS</option>
                              <option value="BANK_TRANSFER">Bank Transfer</option>
                              <option value="CHEQUE">Cheque</option>
                              <option value="OTHER">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Date & Time</Label>
                          <Input 
                            type="datetime-local" 
                            value={paymentDate} 
                            onChange={e => setPaymentDate(e.target.value)} 
                            className="text-xs"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Reference / Txn ID</Label>
                          <Input value={paymentRef} onChange={e => setPaymentRef(e.target.value)} placeholder="UPI Ref, Cheque No, Bank Ref..." className="text-xs" />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Notes (Optional)</Label>
                          <Input value={paymentNotes} onChange={e => setPaymentNotes(e.target.value)} placeholder="e.g. Paid at clinic desk" className="text-xs" />
                        </div>

                        <label className="flex items-center gap-2 pt-1 text-xs text-slate-600 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={sendReceiptEmail}
                            onChange={(e) => setSendReceiptEmail(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                          />
                          <span>Send email receipt to parent</span>
                        </label>

                        <Button onClick={handlePayment} disabled={loading || !balanceAmount} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium">
                          {loading ? "Recording..." : "Record Payment"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setNewPayStatus(appointment.paymentStatus);
                        setSyncAmounts(false);
                        setStatusDialogOpen(true);
                      }}
                      className="bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 text-xs h-8"
                    >
                      <Activity className="w-3 h-3 mr-1 text-blue-400" /> Update Status
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAutoSyncStatus}
                      disabled={statusLoading}
                      className="bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700 text-xs h-8"
                      title="Automatically sync status based on transactions and fee"
                    >
                      <RefreshCw className={`w-3 h-3 mr-1 ${statusLoading ? "animate-spin" : ""}`} /> Auto-Sync
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* INVOICE CARD */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-500" /> Invoicing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                variant="outline" 
                className="w-full justify-start text-slate-700 font-medium h-11" 
                onClick={handleGenerateInvoice}
                disabled={invoiceLoading}
              >
                <Download className="w-4 h-4 mr-3 text-slate-400" /> View & Download Invoice
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start text-slate-700 font-medium h-11" 
                onClick={handleSendEmail}
                disabled={invoiceLoading}
              >
                <Send className="w-4 h-4 mr-3 text-slate-400" /> Send via Email
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start text-[#128C7E] border-[#128C7E]/20 hover:bg-[#128C7E]/5 font-medium h-11" 
                onClick={handleWhatsApp}
                disabled={invoiceLoading}
              >
                <MessageCircle className="w-4 h-4 mr-3" /> Send via WhatsApp
              </Button>
            </CardContent>
          </Card>

        </div>
      </div>

      {/* EDIT TRANSACTION MODAL */}
      <Dialog open={editTxOpen} onOpenChange={setEditTxOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Offline Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input 
                  type="number" 
                  value={editAmount} 
                  onChange={e => setEditAmount(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label>Date & Time</Label>
                <Input 
                  type="datetime-local" 
                  value={editDate} 
                  onChange={e => setEditDate(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <select 
                value={editMethod}
                onChange={e => setEditMethod(e.target.value)}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="CARD">Card POS</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Reference Number</Label>
              <Input value={editRef} onChange={e => setEditRef(e.target.value)} placeholder="Transaction ID, Cheque No, etc." />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Input value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder="Optional notes" />
            </div>
            <Button onClick={handleEditTx} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700">
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* EDIT CONSULTATION FEE DIALOG */}
      <Dialog open={feeDialogOpen} onOpenChange={setFeeDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
              Edit Consultation Fee
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600">Total Consultation Fee (₹)</Label>
              <Input
                type="number"
                min="0"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value === "" ? "" : Number(e.target.value))}
                className="font-bold text-slate-900"
              />
              <p className="text-[11px] text-slate-500">
                Updating this will automatically recalibrate the remaining balance and payment status.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setFeeDialogOpen(false)} className="flex-1" disabled={feeLoading}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSaveFee} disabled={feeLoading || newFee === ""} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium">
                {feeLoading ? "Saving..." : "Save Fee"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* EDIT SPECIALIST PAYOUT DIALOG */}
      <Dialog open={payoutDialogOpen} onOpenChange={setPayoutDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-sky-600" />
              Payment Given to Specialist
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600">
                Amount Given to Specialist (from My Lantern) (₹)
              </Label>
              <Input
                type="number"
                min="0"
                placeholder={`Default: ₹${appointment.specialist?.payoutAmount ?? 0}`}
                value={newSpecialistPayout}
                onChange={(e) => setNewSpecialistPayout(e.target.value === "" ? "" : Number(e.target.value))}
                className="font-bold text-slate-900"
              />
              <p className="text-[11px] text-slate-500">
                Leave blank to fall back to specialist default (₹{appointment.specialist?.payoutAmount ?? 0}). Used in Super Admin Accounting.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setPayoutDialogOpen(false)} className="flex-1" disabled={payoutLoading}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSaveSpecialistPayout} disabled={payoutLoading} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium">
                {payoutLoading ? "Saving..." : "Save Payout"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* UPDATE PAYMENT STATUS DIALOG */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-slate-900 text-lg">
              <Activity className="w-5 h-5 text-blue-600" />
              Update Payment Status
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <div className="font-semibold text-slate-800">{appointment.child?.name} (Parent: {appointment.customer?.name})</div>
              <div className="flex justify-between pt-1 text-slate-700 border-t border-slate-200">
                <span>Fee: ₹{appointment.totalAmount}</span>
                <span>Paid: ₹{appointment.advancePaid + appointment.balancePaid}</span>
                <span className="font-bold">Current: {appointment.paymentStatus}</span>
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
                onClick={handleAutoSyncStatus}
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
                  checked={syncAmounts}
                  onChange={(e) => setSyncAmounts(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4 mt-0.5"
                />
                <span>Automatically adjust recorded balance to equal full fee (₹{appointment.totalAmount})</span>
              </label>
            )}

            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatusDialogOpen(false)}
                className="flex-1"
                disabled={statusLoading}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleUpdatePaymentStatus}
                disabled={statusLoading || (newPayStatus === appointment.paymentStatus && !syncAmounts)}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
              >
                {statusLoading ? "Saving..." : "Save Manual Status"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* EDIT APPOINTMENT DIALOG */}
      <Dialog open={editApptOpen} onOpenChange={setEditApptOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="w-4 h-4 text-[#047857]" />
              Edit Appointment Details
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveAppointmentDetails} className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">Specialist *</Label>
                <select
                  required
                  value={editApptForm.specialistId}
                  onChange={(e) => setEditApptForm({ ...editApptForm, specialistId: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  {specialists.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.designation})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">Status *</Label>
                <select
                  value={editApptForm.status}
                  onChange={(e) => setEditApptForm({ ...editApptForm, status: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="PENDING">PENDING</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">Date *</Label>
                <Input
                  type="date"
                  required
                  value={editApptForm.date}
                  onChange={(e) => setEditApptForm({ ...editApptForm, date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">Start Time *</Label>
                <Input
                  type="time"
                  required
                  value={editApptForm.startTime}
                  onChange={(e) => setEditApptForm({ ...editApptForm, startTime: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-600">End Time</Label>
                <Input
                  type="time"
                  value={editApptForm.endTime}
                  onChange={(e) => setEditApptForm({ ...editApptForm, endTime: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600">Reason for Consultation</Label>
              <Input
                value={editApptForm.reason}
                onChange={(e) => setEditApptForm({ ...editApptForm, reason: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-600">Additional Notes</Label>
              <Input
                value={editApptForm.additionalInfo}
                onChange={(e) => setEditApptForm({ ...editApptForm, additionalInfo: e.target.value })}
                placeholder="Optional notes"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditApptOpen(false)} className="flex-1" disabled={editApptLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={editApptLoading} className="flex-1 bg-[#047857] hover:bg-[#065F46] text-white font-medium">
                {editApptLoading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
