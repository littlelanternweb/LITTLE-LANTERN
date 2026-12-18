"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatISTDateInput } from "@/lib/utils";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export function NewAppointmentButton({
  customers,
  specialists,
}: {
  customers: any[];
  specialists: any[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    customers.length > 0 ? "existing" : "new"
  );

  const firstSpec = specialists[0];
  const firstCustomer = customers[0];

  const [form, setForm] = useState<any>({
    customerId: firstCustomer?.id || "",
    childId: firstCustomer?.children?.[0]?.id || "",
    parentName: "",
    phone: "",
    email: "",
    childName: "",
    age: "",
    gender: "Male",
    specialistId: firstSpec?.id || "",
    date: formatISTDateInput(),
    time: "10:00",
    reason: "General Consultation",
    totalAmount: firstSpec ? firstSpec.consultationFee : "",
    initialPaid: "",
    specialistPayout:
      firstSpec && firstSpec.payoutAmount !== undefined ? firstSpec.payoutAmount : "",
    paymentMethod: "CASH",
  });

  const selectedCustomer = customers.find((c) => c.id === form.customerId);

  const handleOpen = () => {
    const spec = specialists[0];
    const cust = customers[0];
    setCustomerMode(customers.length > 0 ? "existing" : "new");
    setForm({
      customerId: cust?.id || "",
      childId: cust?.children?.[0]?.id || "",
      parentName: "",
      phone: "",
      email: "",
      childName: "",
      age: "",
      gender: "Male",
      specialistId: spec?.id || "",
      date: formatISTDateInput(),
      time: "10:00",
      reason: "General Consultation",
      totalAmount: spec ? spec.consultationFee : "",
      initialPaid: "",
      specialistPayout:
        spec && spec.payoutAmount !== undefined ? spec.payoutAmount : "",
      paymentMethod: "CASH",
    });
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: any = {
        specialistId: form.specialistId,
        date: form.date,
        time: form.time,
        reason: form.reason,
        totalAmount: form.totalAmount,
        initialPaid: form.initialPaid,
        specialistPayout: form.specialistPayout,
        paymentMethod: form.paymentMethod,
      };

      if (customerMode === "existing") {
        payload.customerId = form.customerId;
        payload.childId = form.childId;
      } else {
        payload.newCustomer = {
          parentName: form.parentName,
          phone: form.phone,
          email: form.email,
          childName: form.childName,
          age: form.age,
          gender: form.gender,
          relationship: "Parent",
        };
      }

      const res = await fetch("/api/admin/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to book appointment");

      toast.success("Appointment booked successfully");
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to book appointment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button onClick={handleOpen} className="bg-[#047857] hover:bg-[#065F46] text-white">
        <Plus className="w-4 h-4 mr-2" />
        Book Appointment
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Book Manual Appointment</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xl leading-none"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              <div className="flex gap-2 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setCustomerMode("existing")}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    customerMode === "existing"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  Existing Customer
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode("new")}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                    customerMode === "new"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600"
                  }`}
                >
                  + New Customer
                </button>
              </div>

              {customerMode === "existing" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-700">Customer *</label>
                    <select
                      required
                      value={form.customerId}
                      onChange={(e) => {
                        const cust = customers.find((c) => c.id === e.target.value);
                        setForm({
                          ...form,
                          customerId: e.target.value,
                          childId: cust?.children?.[0]?.id || "",
                        });
                      }}
                      className="w-full px-3 py-2 border rounded-md text-sm"
                    >
                      <option value="">-- Select Customer --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-700">Child *</label>
                    <select
                      required
                      value={form.childId}
                      onChange={(e) => setForm({ ...form, childId: e.target.value })}
                      className="w-full px-3 py-2 border rounded-md text-sm"
                    >
                      {(selectedCustomer?.children || []).map((ch: any) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.name} ({ch.age}y)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Parent Name *</label>
                    <input
                      required
                      value={form.parentName}
                      onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Phone *</label>
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Email (Optional)</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Child Name *</label>
                    <input
                      required
                      value={form.childName}
                      onChange={(e) => setForm({ ...form, childName: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Child Age *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Gender</label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1 text-slate-700">Specialist *</label>
                <select
                  required
                  value={form.specialistId}
                  onChange={(e) => {
                    const spec = specialists.find((s) => s.id === e.target.value);
                    setForm({
                      ...form,
                      specialistId: e.target.value,
                      totalAmount: spec ? spec.consultationFee : form.totalAmount,
                      specialistPayout:
                        spec && spec.payoutAmount !== undefined
                          ? spec.payoutAmount
                          : form.specialistPayout,
                    });
                  }}
                  className="w-full px-3 py-2 border rounded-md text-sm"
                >
                  <option value="">-- Choose Specialist --</option>
                  {specialists.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Fee: ₹{s.consultationFee})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Consultation Fee (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.totalAmount}
                    onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border rounded-md text-sm font-bold"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-xs font-semibold uppercase text-slate-600">
                      Received Now (₹)
                    </label>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, initialPaid: form.totalAmount || 0 })}
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800"
                      >
                        Full
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, initialPaid: 0 })}
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700"
                      >
                        ₹0
                      </button>
                    </div>
                  </div>
                  <input
                    type="number"
                    min="0"
                    placeholder="0 if pay later"
                    value={form.initialPaid}
                    onChange={(e) => setForm({ ...form, initialPaid: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                  />
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-200/80">
                  <label className="block text-xs font-semibold uppercase text-emerald-800 mb-1">
                    Payment Given to Specialist (from My Lantern) (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.specialistPayout}
                    onChange={(e) => setForm({ ...form, specialistPayout: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-md text-sm font-semibold text-emerald-900"
                  />
                </div>
                {Number(form.initialPaid) > 0 && (
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Payment Method
                    </label>
                    <select
                      value={form.paymentMethod}
                      onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm"
                    >
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                      <option value="CARD">Card POS</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700">Date *</label>
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700">Time *</label>
                  <input
                    required
                    type="time"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-slate-700">Reason for Visit</label>
                <input
                  required
                  type="text"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md text-sm"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#047857] hover:bg-[#065F46] text-white"
                >
                  {submitting ? "Booking..." : "Confirm Booking"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
