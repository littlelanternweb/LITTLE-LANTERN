"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Plus,
  Search,
  Phone,
  Mail,
  Trash2,
  Edit,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  Download,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const LEAD_STATUSES = [
  { value: "NEW", label: "New Lead", badge: "bg-blue-100 text-blue-800" },
  { value: "CONTACTED", label: "Contacted", badge: "bg-indigo-100 text-indigo-800" },
  { value: "FOLLOW_UP", label: "Follow Up", badge: "bg-amber-100 text-amber-800" },
  { value: "BOOKED", label: "Booked", badge: "bg-purple-100 text-purple-800" },
  { value: "CONVERTED", label: "Converted", badge: "bg-emerald-100 text-emerald-800" },
  { value: "LOST", label: "Lost / Closed", badge: "bg-rose-100 text-rose-800" },
];

const INTEREST_OPTIONS = [
  "Consultation",
  "Counselling",
  "Special Education",
  "Remedial Teaching",
  "Program Booking",
  "Webinar",
  "Workshop / Camp",
  "Speech Therapy",
  "Occupational Therapy",
  "Other",
];

const SOURCE_OPTIONS = [
  "Walk-In",
  "Phone Call",
  "WhatsApp",
  "Instagram",
  "Facebook",
  "Website",
  "Referral",
  "Other",
];

function getStatusBadge(status: string) {
  return (
    LEAD_STATUSES.find((s) => s.value === status)?.badge ||
    "bg-slate-100 text-slate-700"
  );
}

export function CrmClient({ initialLeads }: { initialLeads: any[] }) {
  const router = useRouter();
  const [leads, setLeads] = useState<any[]>(initialLeads);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    childName: "",
    childAge: "",
    interest: "Consultation",
    source: "Walk-In",
    status: "NEW",
    followUpDate: "",
    notes: "",
    assignedToName: "",
  });

  const openAddModal = () => {
    setEditingLead(null);
    setForm({
      name: "",
      phone: "",
      email: "",
      childName: "",
      childAge: "",
      interest: "Consultation",
      source: "Walk-In",
      status: "NEW",
      followUpDate: "",
      notes: "",
      assignedToName: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (lead: any) => {
    setEditingLead(lead);
    setForm({
      name: lead.name || "",
      phone: lead.phone || "",
      email: lead.email || "",
      childName: lead.childName || "",
      childAge: lead.childAge !== null && lead.childAge !== undefined ? String(lead.childAge) : "",
      interest: lead.interest || "Consultation",
      source: lead.source || "Walk-In",
      status: lead.status || "NEW",
      followUpDate: lead.followUpDate
        ? new Date(lead.followUpDate).toISOString().slice(0, 10)
        : "",
      notes: lead.notes || "",
      assignedToName: lead.assignedToName || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = editingLead
        ? `/api/admin/leads/${editingLead.id}`
        : "/api/admin/leads";
      const method = editingLead ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save lead");

      if (editingLead) {
        setLeads((prev) => prev.map((l) => (l.id === data.id ? data : l)));
        toast.success("Lead updated");
      } else {
        setLeads((prev) => [data, ...prev]);
        toast.success("Lead added to CRM");
      }
      setModalOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save lead");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusChange = async (leadId: string, newStatus: string) => {
    const previous = leads;
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l))
    );
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      toast.success("Lead status updated");
      router.refresh();
    } catch {
      setLeads(previous);
      toast.error("Failed to update lead status");
    }
  };

  const handleDelete = async (leadId: string) => {
    if (!confirm("Delete this lead permanently?")) return;
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete lead");
      setLeads((prev) => prev.filter((l) => l.id !== leadId));
      toast.success("Lead deleted");
      router.refresh();
    } catch {
      toast.error("Failed to delete lead");
    }
  };

  const filteredLeads = leads.filter((lead) => {
    const matchesStatus = statusFilter === "ALL" || lead.status === statusFilter;
    const q = search.toLowerCase();
    const matchesQuery =
      !q ||
      (lead.name || "").toLowerCase().includes(q) ||
      (lead.phone || "").toLowerCase().includes(q) ||
      (lead.email || "").toLowerCase().includes(q) ||
      (lead.childName || "").toLowerCase().includes(q) ||
      (lead.interest || "").toLowerCase().includes(q) ||
      (lead.notes || "").toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const newCount = leads.filter((l) => l.status === "NEW").length;
  const activeCount = leads.filter(
    (l) => l.status === "CONTACTED" || l.status === "FOLLOW_UP"
  ).length;
  const convertedCount = leads.filter(
    (l) => l.status === "BOOKED" || l.status === "CONVERTED"
  ).length;

  const downloadCrmPdf = () => {
    try {
      const doc = new jsPDF("landscape");
      doc.setFontSize(18);
      doc.setTextColor(4, 120, 87);
      doc.text("My Lantern - CRM & Leads Report", 14, 18);

      doc.setFontSize(10);
      doc.setTextColor(90, 90, 90);
      doc.text(
        `Status Filter: ${statusFilter}${search ? ` | Search: "${search}"` : ""} | Total Shown: ${filteredLeads.length}`,
        14,
        25
      );
      doc.text(`Generated: ${format(new Date(), "dd MMM yyyy, hh:mm a")}`, 14, 30);

      autoTable(doc, {
        startY: 36,
        head: [["Summary", "Count"]],
        body: [
          ["Total Leads (All)", String(leads.length)],
          ["New Leads", String(newCount)],
          ["Contacted / Follow Up", String(activeCount)],
          ["Booked / Converted", String(convertedCount)],
          ["Filtered Rows Exported", String(filteredLeads.length)],
        ],
        theme: "grid",
        headStyles: { fillColor: [4, 120, 87] },
        styles: { fontSize: 8.5 },
        tableWidth: 110,
      });

      const afterSummaryY = (doc as any).lastAutoTable.finalY + 8;
      doc.setFontSize(12);
      doc.setTextColor(28, 25, 23);
      doc.text("Leads Directory", 14, afterSummaryY);

      autoTable(doc, {
        startY: afterSummaryY + 4,
        head: [["Name", "Phone", "Email", "Child", "Interest", "Source", "Follow-Up", "Owner", "Status", "Notes", "Created"]],
        body:
          filteredLeads.length > 0
            ? filteredLeads.map((l) => [
                l.name,
                l.phone,
                l.email || "-",
                l.childName ? `${l.childName}${l.childAge ? ` (${l.childAge}y)` : ""}` : "-",
                l.interest || "-",
                l.source || "-",
                l.followUpDate ? format(new Date(l.followUpDate), "dd MMM yyyy") : "-",
                l.assignedToName || "-",
                LEAD_STATUSES.find((s) => s.value === l.status)?.label || l.status,
                l.notes || "-",
                format(new Date(l.createdAt), "dd MMM yyyy"),
              ])
            : [["No leads match the selected filter", "", "", "", "", "", "", "", "", "", ""]],
        theme: "grid",
        headStyles: { fillColor: [4, 120, 87] },
        styles: { fontSize: 7.5 },
      });

      doc.save(`My_Lantern_CRM_Leads_${format(new Date(), "yyyyMMdd")}.pdf`);
      toast.success("CRM leads PDF downloaded");
    } catch (err) {
      console.error("Failed to generate CRM PDF:", err);
      toast.error("Failed to generate PDF");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-medium text-[#1C1917]">
            Manual CRM &amp; Leads
          </h1>
          <p className="text-[#78716C] mt-1 font-light">
            Track walk-in, phone, WhatsApp, and online enquiries from lead to booking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={downloadCrmPdf}
            className="border-emerald-200 text-emerald-800 hover:bg-emerald-50"
          >
            <Download className="w-4 h-4 mr-1.5" />
            Download PDF
          </Button>
          <Button
            onClick={openAddModal}
            className="bg-[#047857] hover:bg-[#065F46] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Lead
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-500">Total Leads</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{leads.length}</p>
            </div>
            <Users className="w-6 h-6 text-slate-400" />
          </CardContent>
        </Card>
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-blue-600">New</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">{newCount}</p>
            </div>
            <Sparkles className="w-6 h-6 text-blue-500" />
          </CardContent>
        </Card>
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-amber-600">Follow Up</p>
              <p className="text-2xl font-bold text-amber-900 mt-1">{activeCount}</p>
            </div>
            <Clock className="w-6 h-6 text-amber-500" />
          </CardContent>
        </Card>
        <Card className="border-slate-100 shadow-sm">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-emerald-600">Booked / Converted</p>
              <p className="text-2xl font-bold text-emerald-800 mt-1">{convertedCount}</p>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
          </CardContent>
        </Card>
      </div>

      {/* Filters & Table */}
      <Card className="border-slate-100 shadow-sm rounded-2xl overflow-hidden bg-white">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
          <div className="flex items-center gap-2 w-full lg:max-w-sm bg-white border border-slate-200 rounded-md px-3 py-2">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search lead by name, phone, interest..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-sm outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                statusFilter === "ALL"
                  ? "bg-[#047857] text-white border-[#047857]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              All ({leads.length})
            </button>
            {LEAD_STATUSES.map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setStatusFilter(st.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  statusFilter === st.value
                    ? "bg-[#047857] text-white border-[#047857]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-100 text-xs uppercase">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Lead &amp; Contact</th>
                <th className="px-4 py-3.5 font-semibold">Child &amp; Interest</th>
                <th className="px-4 py-3.5 font-semibold">Source &amp; Follow-Up</th>
                <th className="px-4 py-3.5 font-semibold">Status</th>
                <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    No leads found. Click &ldquo;Add Lead&rdquo; to create your first CRM entry.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{lead.name}</p>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1">
                        <Phone className="w-3 h-3" /> {lead.phone}
                      </div>
                      {lead.email && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                          <Mail className="w-3 h-3" /> {lead.email}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 text-xs font-medium">
                        {lead.interest}
                      </span>
                      {lead.childName && (
                        <p className="text-xs text-slate-600 mt-1">
                          Child: {lead.childName}
                          {lead.childAge ? ` (${lead.childAge}y)` : ""}
                        </p>
                      )}
                      {lead.notes && (
                        <p className="text-xs text-slate-500 mt-1 max-w-xs truncate" title={lead.notes}>
                          {lead.notes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-xs font-medium text-slate-700">{lead.source}</p>
                      {lead.followUpDate && (
                        <p className="text-xs text-amber-700 mt-1 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Follow-up: {format(new Date(lead.followUpDate), "dd MMM yyyy")}
                        </p>
                      )}
                      {lead.assignedToName && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Owner: {lead.assignedToName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={lead.status}
                        onChange={(e) => handleQuickStatusChange(lead.id, e.target.value)}
                        className={`h-8 rounded-full px-3 text-xs font-bold border-0 cursor-pointer outline-none ${getStatusBadge(
                          lead.status
                        )}`}
                      >
                        {LEAD_STATUSES.map((st) => (
                          <option key={st.value} value={st.value} className="bg-white text-slate-900">
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditModal(lead)}
                        className="h-8 w-8 text-slate-500 hover:text-slate-900"
                        title="Edit Lead"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(lead.id)}
                        className="h-8 w-8 text-red-400 hover:text-red-600"
                        title="Delete Lead"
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

      {/* ADD / EDIT LEAD DIALOG */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingLead ? "Edit CRM Lead" : "Add New Lead"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Lead / Parent Name *</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Phone Number *</Label>
                <Input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Enter phone number"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Email (Optional)</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Optional email"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  {LEAD_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Child Name (Optional)</Label>
                <Input
                  value={form.childName}
                  onChange={(e) => setForm({ ...form, childName: e.target.value })}
                  placeholder="Child's name"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Child Age (Optional)</Label>
                <Input
                  type="number"
                  min="0"
                  value={form.childAge}
                  onChange={(e) => setForm({ ...form, childAge: e.target.value })}
                  placeholder="Age in years"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Interest / Service</Label>
                <select
                  value={form.interest}
                  onChange={(e) => setForm({ ...form, interest: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  {INTEREST_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Lead Source</Label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                >
                  {SOURCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Follow-Up Date</Label>
                <Input
                  type="date"
                  value={form.followUpDate}
                  onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Assigned Staff (Optional)</Label>
                <Input
                  value={form.assignedToName}
                  onChange={(e) => setForm({ ...form, assignedToName: e.target.value })}
                  placeholder="Staff member name"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Notes / Remarks</Label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Notes about enquiry or follow-up"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#00A693]"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-[#047857] hover:bg-[#065F46] text-white"
              >
                {submitting ? "Saving..." : editingLead ? "Update Lead" : "Save Lead"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
