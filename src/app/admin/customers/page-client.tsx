"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Search, Eye, Mail, Phone, Plus, Calendar, Trash2, Edit } from "lucide-react";
import { formatISTDateInput } from "@/lib/utils";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { deleteCustomer } from "@/app/actions/admin-customers";

export function CustomersClient({ initialCustomers, specialists }: { initialCustomers: any[], specialists: any[] }) {
  const router = useRouter();
  const [customers, setCustomers] = useState(initialCustomers);
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [editCForm, setEditCForm] = useState<any>({
    name: "",
    phone: "",
    email: "",
    children: [],
    newChildName: "",
    newChildAge: "",
    newChildGender: "Male",
  });
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [search, setSearch] = useState("");

  // Add Customer Form State
  const [cForm, setCForm] = useState({ parentName: "", email: "", phone: "", childName: "", age: "", gender: "Male", relationship: "Parent" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Book Appointment Form State
  const [aForm, setAForm] = useState<any>({
    specialistId: "",
    childId: "",
    date: "",
    time: "",
    reason: "",
    totalAmount: "",
    initialPaid: "",
    specialistPayout: "",
    paymentMethod: "CASH",
    paymentStatus: "PENDING",
  });

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this customer? This will also delete all their children and appointments.")) return;
    try {
      const res = await deleteCustomer(id);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Customer deleted successfully.");
        setCustomers(customers.filter(c => c.id !== id));
      }
    } catch {
      toast.error("Failed to delete customer");
    }
  };

  const filteredCustomers = customers.filter(c => 
    (c.name || "").toLowerCase().includes(search.toLowerCase()) || 
    (c.email || "").toLowerCase().includes(search.toLowerCase()) || 
    (c.phone || "").includes(search)
  );

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cForm),
      });
      if (!res.ok) throw new Error("Failed to create customer");
      const newCustomer = await res.json();
      setCustomers([newCustomer, ...customers]);
      setIsAddCustomerOpen(false);
      setCForm({ parentName: "", email: "", phone: "", childName: "", age: "", gender: "Male", relationship: "Parent" });
    } catch (error) {
      alert("Error adding customer. Make sure email doesn't already exist.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...aForm, customerId: selectedCustomer.id }),
      });
      if (!res.ok) throw new Error("Failed to book appointment");
      // Increment booking count optimistically
      setCustomers(customers.map(c => c.id === selectedCustomer.id ? { ...c, _count: { appointments: c._count.appointments + 1 } } : c));
      setIsBookOpen(false);
      setAForm({
        specialistId: "",
        childId: "",
        date: "",
        time: "",
        reason: "",
        totalAmount: "",
        initialPaid: "",
        specialistPayout: "",
        paymentMethod: "CASH",
        paymentStatus: "PENDING",
      });
      alert("Appointment booked successfully!");
    } catch (error) {
      alert("Error booking appointment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openBookModal = (customer: any) => {
    setSelectedCustomer(customer);
    const firstSpec = specialists[0];
    setAForm({
      specialistId: firstSpec?.id || "",
      childId: customer.children[0]?.id || "",
      date: formatISTDateInput(),
      time: "10:00",
      reason: "General Consultation",
      totalAmount: firstSpec ? firstSpec.consultationFee : "",
      initialPaid: "",
      specialistPayout: firstSpec && firstSpec.payoutAmount !== undefined ? firstSpec.payoutAmount : "",
      paymentMethod: "CASH",
      paymentStatus: "PENDING",
    });
    setIsBookOpen(true);
  };

  const openEditCustomer = (customer: any) => {
    setEditingCustomer(customer);
    setEditCForm({
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      children: (customer.children || []).map((ch: any) => ({
        id: ch.id,
        name: ch.name || "",
        age: ch.age ?? "",
        gender: ch.gender || "Male",
        relationship: ch.relationship || "Parent",
      })),
      newChildName: "",
      newChildAge: "",
      newChildGender: "Male",
    });
    setIsEditCustomerOpen(true);
  };

  const handleEditCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setIsSubmitting(true);
    try {
      const payload: any = {
        name: editCForm.name,
        phone: editCForm.phone,
        email: editCForm.email,
        children: editCForm.children,
      };
      if (editCForm.newChildName.trim()) {
        payload.newChild = {
          name: editCForm.newChildName.trim(),
          age: editCForm.newChildAge,
          gender: editCForm.newChildGender,
          relationship: "Parent",
        };
      }
      const res = await fetch(`/api/admin/customers/${editingCustomer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update customer");
      setCustomers(customers.map((c) => (c.id === data.id ? data : c)));
      toast.success("Customer updated successfully");
      setIsEditCustomerOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update customer");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Card className="border-slate-100 shadow-sm">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 rounded-t-xl flex flex-col sm:flex-row justify-between gap-4">
          <div className="flex items-center gap-2 w-full sm:max-w-md bg-white border border-slate-200 rounded-md px-3 py-2 focus-within:ring-2 ring-[#00A693]">
            <Search className="w-4 h-4 text-slate-400" />
            <input type="text" placeholder="Search by name, email, phone..." value={search} onChange={e => setSearch(e.target.value)} className="w-full text-sm outline-none" />
          </div>
          <Button onClick={() => setIsAddCustomerOpen(true)} className="bg-[#047857] hover:bg-[#065F46] text-white">
            <Plus className="w-4 h-4 mr-2" /> Add Customer
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-white text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 font-medium">Parent Name</th>
                <th className="px-6 py-4 font-medium">Contact</th>
                <th className="px-6 py-4 font-medium">Children</th>
                <th className="px-6 py-4 font-medium text-center">Total Bookings</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map(customer => (
                  <tr key={customer.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 font-medium text-slate-900">{customer.name}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-600 mb-1">
                        <Mail className="w-3 h-3" /> {customer.email || <span className="text-slate-400 italic text-xs">No email</span>}
                      </div>
                      <div className="flex items-center gap-2 text-slate-500 text-xs">
                        <Phone className="w-3 h-3" /> {customer.phone}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {customer.children.map((child: any) => (
                          <span key={child.id} className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded-md inline-block w-max border border-slate-200">
                            {child.name} ({child.age}y, {child.gender})
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-medium text-xs">
                        {customer._count?.appointments || 0}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button onClick={() => openBookModal(customer)} variant="outline" size="sm" className="mr-2 border-[#00A693] text-[#047857] hover:bg-[#F0FDF4]">
                        <Calendar className="w-4 h-4 mr-1.5" /> Book
                      </Button>
                      <Button onClick={() => openEditCustomer(customer)} variant="ghost" size="icon" className="h-8 w-8 text-slate-500 hover:text-slate-900" title="Edit Customer">
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-900">
                        <Link href={`/admin/customers/${customer.id}`}>
                          <Eye className="w-4 h-4" />
                        </Link>
                      </Button>
                      <Button onClick={() => handleDelete(customer.id)} variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-600">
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

      {/* ADD CUSTOMER MODAL */}
      {isAddCustomerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Add New Customer</h2>
              <button onClick={() => setIsAddCustomerOpen(false)} className="text-slate-400 hover:text-slate-600">×</button>
            </div>
            <form onSubmit={handleAddCustomer} className="p-6 overflow-y-auto space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-slate-700">Parent Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-700">Full Name</label>
                    <input required type="text" value={cForm.parentName} onChange={e => setCForm({...cForm, parentName: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-700">Phone</label>
                    <input required type="text" value={cForm.phone} onChange={e => setCForm({...cForm, phone: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1 text-slate-700">Email (Optional)</label>
                    <input type="email" placeholder="Optional email address" value={cForm.email} onChange={e => setCForm({...cForm, email: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="font-semibold text-slate-700">Child Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1 text-slate-700">Child's Name</label>
                    <input required type="text" value={cForm.childName} onChange={e => setCForm({...cForm, childName: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-700">Age</label>
                    <input required type="number" value={cForm.age} onChange={e => setCForm({...cForm, age: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-slate-700">Gender</label>
                    <select value={cForm.gender} onChange={e => setCForm({...cForm, gender: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]">
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setIsAddCustomerOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting} className="bg-[#047857] hover:bg-[#065F46] text-white">Save Customer</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOOK APPOINTMENT MODAL */}
      {isBookOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Book Appointment</h2>
              <button onClick={() => setIsBookOpen(false)} className="text-slate-400 hover:text-slate-600">×</button>
            </div>
            <form onSubmit={handleBookAppointment} className="p-6 space-y-4 overflow-y-auto">
              <p className="text-sm text-slate-500 mb-2">Booking for parent: <strong>{selectedCustomer.name}</strong></p>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-slate-700">Select Child</label>
                <select required value={aForm.childId} onChange={e => setAForm({...aForm, childId: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]">
                  {selectedCustomer.children.map((child: any) => (
                    <option key={child.id} value={child.id}>{child.name} ({child.age}y)</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-slate-700">Select Specialist</label>
                <select 
                  required 
                  value={aForm.specialistId} 
                  onChange={e => {
                    const spec = specialists.find((s: any) => s.id === e.target.value);
                    setAForm({
                      ...aForm, 
                      specialistId: e.target.value,
                      totalAmount: spec ? spec.consultationFee : aForm.totalAmount,
                      specialistPayout: spec && spec.payoutAmount !== undefined ? spec.payoutAmount : aForm.specialistPayout
                    });
                  }} 
                  className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]"
                >
                  <option value="">-- Choose Specialist --</option>
                  {specialists.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} (Fee: ₹{s.consultationFee})</option>
                  ))}
                </select>
              </div>

              {/* Consultation Fee, Upfront Payment & Specialist Payout */}
              <div className="grid grid-cols-2 gap-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Consultation Fee (₹) *</label>
                  <input 
                    required 
                    type="number" 
                    min="0"
                    placeholder="Fee in ₹" 
                    value={aForm.totalAmount} 
                    onChange={e => setAForm({...aForm, totalAmount: e.target.value})} 
                    className="w-full px-3 py-1.5 bg-white border rounded-md text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-[#00A693]" 
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-xs font-semibold uppercase text-slate-600">Payment Received Now (₹)</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setAForm({ ...aForm, initialPaid: aForm.totalAmount || 0 })}
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      >
                        Full
                      </button>
                      <button
                        type="button"
                        onClick={() => setAForm({ ...aForm, initialPaid: 0 })}
                        className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                      >
                        ₹0
                      </button>
                    </div>
                  </div>
                  <input 
                    type="number" 
                    min="0"
                    placeholder="0 if pay later" 
                    value={aForm.initialPaid} 
                    onChange={e => setAForm({...aForm, initialPaid: e.target.value})} 
                    className="w-full px-3 py-1.5 bg-white border rounded-md text-sm text-slate-900 outline-none focus:ring-2 focus:ring-[#00A693]" 
                  />
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-200/80">
                  <label className="block text-xs font-semibold uppercase text-emerald-800 mb-1">
                    Payment Given to Specialist (from My Lantern) (₹)
                  </label>
                  <input 
                    type="number" 
                    min="0"
                    placeholder="Enter amount given to specialist" 
                    value={aForm.specialistPayout} 
                    onChange={e => setAForm({...aForm, specialistPayout: e.target.value})} 
                    className="w-full px-3 py-1.5 bg-white border border-emerald-200 rounded-md text-sm font-semibold text-emerald-900 outline-none focus:ring-2 focus:ring-[#00A693]" 
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 mt-1.5">
                    <span>
                      Collected: <strong>₹{Number(aForm.initialPaid || 0)}</strong> • Pending: <strong>₹{Math.max(0, Number(aForm.totalAmount || 0) - Number(aForm.initialPaid || 0))}</strong>
                    </span>
                    <span className="text-emerald-800 font-semibold">
                      Centre Net (on fee): ₹{Number(aForm.totalAmount || 0) - Number(aForm.specialistPayout || 0)}
                    </span>
                  </div>
                </div>
                {Number(aForm.initialPaid) > 0 && (
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Payment Method</label>
                    <select 
                      value={aForm.paymentMethod} 
                      onChange={e => setAForm({...aForm, paymentMethod: e.target.value})} 
                      className="w-full px-3 py-1.5 bg-white border rounded-md text-sm outline-none focus:ring-2 focus:ring-[#00A693]"
                    >
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                      <option value="CARD">Card POS</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="CHEQUE">Cheque</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700">Date</label>
                  <input required type="date" value={aForm.date} onChange={e => setAForm({...aForm, date: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700">Time</label>
                  <input required type="time" value={aForm.time} onChange={e => setAForm({...aForm, time: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1 text-slate-700">Reason for Visit</label>
                <input required type="text" value={aForm.reason} onChange={e => setAForm({...aForm, reason: e.target.value})} className="w-full px-3 py-2 border rounded-md outline-none focus:ring-2 focus:ring-[#00A693]" />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-6">
                <Button type="button" variant="outline" onClick={() => setIsBookOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting} className="bg-[#047857] hover:bg-[#065F46] text-white">Confirm Booking</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CUSTOMER MODAL */}
      {isEditCustomerOpen && editingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Edit Customer Details</h2>
              <button onClick={() => setIsEditCustomerOpen(false)} className="text-slate-400 hover:text-slate-600">×</button>
            </div>
            <form onSubmit={handleEditCustomerSubmit} className="p-6 overflow-y-auto space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700">Parent Name *</label>
                  <input required type="text" value={editCForm.name} onChange={(e) => setEditCForm({ ...editCForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-slate-700">Phone *</label>
                  <input required type="text" value={editCForm.phone} onChange={(e) => setEditCForm({ ...editCForm, phone: e.target.value })} className="w-full px-3 py-2 border rounded-md" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium mb-1 text-slate-700">Email (Optional)</label>
                  <input type="email" value={editCForm.email} onChange={(e) => setEditCForm({ ...editCForm, email: e.target.value })} placeholder="Optional email address" className="w-full px-3 py-2 border rounded-md" />
                </div>
              </div>

              {editCForm.children.length > 0 && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-semibold uppercase text-slate-500">Children</h3>
                  {editCForm.children.map((ch: any, idx: number) => (
                    <div key={ch.id} className="grid grid-cols-3 gap-2">
                      <input
                        required
                        type="text"
                        value={ch.name}
                        onChange={(e) => {
                          const next = [...editCForm.children];
                          next[idx] = { ...ch, name: e.target.value };
                          setEditCForm({ ...editCForm, children: next });
                        }}
                        placeholder="Child name"
                        className="px-3 py-2 border rounded-md text-sm"
                      />
                      <input
                        type="number"
                        value={ch.age}
                        onChange={(e) => {
                          const next = [...editCForm.children];
                          next[idx] = { ...ch, age: e.target.value };
                          setEditCForm({ ...editCForm, children: next });
                        }}
                        placeholder="Age"
                        className="px-3 py-2 border rounded-md text-sm"
                      />
                      <select
                        value={ch.gender}
                        onChange={(e) => {
                          const next = [...editCForm.children];
                          next[idx] = { ...ch, gender: e.target.value };
                          setEditCForm({ ...editCForm, children: next });
                        }}
                        className="px-3 py-2 border rounded-md text-sm"
                      >
                        <option>Male</option>
                        <option>Female</option>
                        <option>Other</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 pt-3 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase text-slate-500">Add Another Child (Optional)</h3>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={editCForm.newChildName}
                    onChange={(e) => setEditCForm({ ...editCForm, newChildName: e.target.value })}
                    placeholder="Child name"
                    className="px-3 py-2 border rounded-md text-sm"
                  />
                  <input
                    type="number"
                    value={editCForm.newChildAge}
                    onChange={(e) => setEditCForm({ ...editCForm, newChildAge: e.target.value })}
                    placeholder="Age"
                    className="px-3 py-2 border rounded-md text-sm"
                  />
                  <select
                    value={editCForm.newChildGender}
                    onChange={(e) => setEditCForm({ ...editCForm, newChildGender: e.target.value })}
                    className="px-3 py-2 border rounded-md text-sm"
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
                <Button type="button" variant="outline" onClick={() => setIsEditCustomerOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting} className="bg-[#047857] hover:bg-[#065F46] text-white">Save Changes</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
