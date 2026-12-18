"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Plus,
  Edit,
  Trash2,
  Sparkles,
  Users,
  Ticket,
  IndianRupee,
  ExternalLink,
  Copy,
  Search,
  Loader2,
  Calendar,
  Upload,
  Building2,
} from "lucide-react";

const CATEGORIES = ["Workshop", "Webinar", "Counselling", "Camp", "Group Session", "Parent Program", "Child Program", "Training"];
const MODES = ["In-Person", "Online", "Hybrid"];

function toDateInputValue(iso?: string | null) {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 10);
}

export function ProgramsAdminClient({
  initialPrograms,
  initialBookings,
  initialEnquiries = [],
}: {
  initialPrograms: any[];
  initialBookings: any[];
  initialEnquiries?: any[];
}) {
  const router = useRouter();
  const [programs, setPrograms] = useState<any[]>(initialPrograms);
  const [bookings, setBookings] = useState<any[]>(initialBookings);
  const [enquiries, setEnquiries] = useState<any[]>(initialEnquiries);
  const [activeTab, setActiveTab] = useState<"programs" | "bookings" | "enquiries">("programs");

  // Filters for bookings & enquiries tabs
  const [bookingSearch, setBookingSearch] = useState("");
  const [programFilter, setProgramFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [enquirySearch, setEnquirySearch] = useState("");
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("ALL");

  // Add/Edit Program Dialog
  const [programDialogOpen, setProgramDialogOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<any | null>(null);
  const [savingProgram, setSavingProgram] = useState(false);

  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState("Workshop");
  const [formMode, setFormMode] = useState("In-Person");
  const [formVenue, setFormVenue] = useState("My Lantern Centre, Wandoor");
  const [formAgeGroup, setFormAgeGroup] = useState("");
  const [formStartDate, setFormStartDate] = useState("");
  const [formEndDate, setFormEndDate] = useState("");
  const [formScheduleText, setFormScheduleText] = useState("");
  const [formFee, setFormFee] = useState("0");
  const [formTotalSeats, setFormTotalSeats] = useState("30");
  const [formDisplayOrder, setFormDisplayOrder] = useState("0");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formDescription, setFormDescription] = useState("");
  const [formHighlights, setFormHighlights] = useState("");
  const [formImageBase64, setFormImageBase64] = useState<string | undefined>(undefined);
  const [formImagePreview, setFormImagePreview] = useState<string | null>(null);

  // Manual Booking Dialog
  const [manualDialogOpen, setManualDialogOpen] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [mProgramId, setMProgramId] = useState(initialPrograms[0]?.id || "");
  const [mParticipant, setMParticipant] = useState("");
  const [mParent, setMParent] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mPhone, setMPhone] = useState("");
  const [mAge, setMAge] = useState("");
  const [mSeats, setMSeats] = useState("1");
  const [mAmount, setMAmount] = useState("");
  const [mPaymentStatus, setMPaymentStatus] = useState("PAID");
  const [mNotes, setMNotes] = useState("");

  // Synced seat counts derived live from bookings
  const seatsByProgram = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) {
      if (b.status === "CONFIRMED" || b.status === "COMPLETED") {
        map.set(b.programId, (map.get(b.programId) || 0) + (b.seatsBooked || 1));
      }
    }
    return map;
  }, [bookings]);

  const metrics = useMemo(() => {
    const activePrograms = programs.filter((p) => p.isActive).length;
    const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED");
    const totalSeatsBooked = confirmedBookings.reduce((sum, b) => sum + (b.seatsBooked || 1), 0);
    const totalRevenue = bookings
      .filter((b) => b.status !== "CANCELLED" && b.paymentStatus === "PAID")
      .reduce((sum, b) => sum + (b.amount || 0), 0);

    return {
      totalPrograms: programs.length,
      activePrograms,
      confirmedCount: confirmedBookings.length,
      totalSeatsBooked,
      totalRevenue,
    };
  }, [programs, bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (programFilter !== "ALL" && b.programId !== programFilter) return false;
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (bookingSearch.trim()) {
        const q = bookingSearch.toLowerCase();
        return (
          b.id.toLowerCase().includes(q) ||
          b.participantName.toLowerCase().includes(q) ||
          (b.parentName || "").toLowerCase().includes(q) ||
          b.email.toLowerCase().includes(q) ||
          b.phone.toLowerCase().includes(q) ||
          (b.program?.title || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, programFilter, statusFilter, bookingSearch]);

  const openCreateProgram = () => {
    setEditingProgram(null);
    setFormTitle("");
    setFormCategory("Workshop");
    setFormMode("In-Person");
    setFormVenue("My Lantern Centre, Wandoor");
    setFormAgeGroup("");
    setFormStartDate(new Date().toISOString().slice(0, 10));
    setFormEndDate("");
    setFormScheduleText("");
    setFormFee("0");
    setFormTotalSeats("30");
    setFormDisplayOrder(String(programs.length));
    setFormIsActive(true);
    setFormDescription("");
    setFormHighlights("");
    setFormImageBase64(undefined);
    setFormImagePreview(null);
    setProgramDialogOpen(true);
  };

  const openEditProgram = (p: any) => {
    setEditingProgram(p);
    setFormTitle(p.title);
    setFormCategory(p.category || "Workshop");
    setFormMode(p.mode || "In-Person");
    setFormVenue(p.venue || "My Lantern Centre, Wandoor");
    setFormAgeGroup(p.ageGroup || "");
    setFormStartDate(toDateInputValue(p.startDate));
    setFormEndDate(toDateInputValue(p.endDate));
    setFormScheduleText(p.scheduleText || "");
    setFormFee(String(p.fee ?? 0));
    setFormTotalSeats(String(p.totalSeats ?? 30));
    setFormDisplayOrder(String(p.displayOrder ?? 0));
    setFormIsActive(Boolean(p.isActive));
    setFormDescription(p.description || "");
    setFormHighlights(p.highlights || "");
    setFormImageBase64(undefined);
    setFormImagePreview(p.imageUrl || null);
    setProgramDialogOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setFormImageBase64(result);
      setFormImagePreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formStartDate || !formDescription.trim()) {
      toast.error("Please fill in title, start date, and description.");
      return;
    }

    setSavingProgram(true);
    try {
      const payload: any = {
        title: formTitle.trim(),
        category: formCategory,
        mode: formMode,
        venue: formVenue.trim(),
        ageGroup: formAgeGroup.trim() || null,
        startDate: formStartDate,
        endDate: formEndDate || null,
        scheduleText: formScheduleText.trim() || null,
        fee: parseFloat(formFee) || 0,
        totalSeats: parseInt(formTotalSeats, 10) || 30,
        displayOrder: parseInt(formDisplayOrder, 10) || 0,
        isActive: formIsActive,
        description: formDescription.trim(),
        highlights: formHighlights.trim() || null,
      };
      if (formImageBase64 !== undefined) {
        payload.imageUrl = formImageBase64;
      }

      const url = editingProgram ? `/api/admin/programs/${editingProgram.id}` : "/api/admin/programs";
      const method = editingProgram ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save program");

      if (editingProgram) {
        setPrograms((prev) => prev.map((item) => (item.id === data.id ? { ...item, ...data } : item)));
        toast.success("Program updated");
      } else {
        setPrograms((prev) => [...prev, data]);
        if (!mProgramId) setMProgramId(data.id);
        toast.success("Program created");
      }

      setProgramDialogOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Error saving program");
    } finally {
      setSavingProgram(false);
    }
  };

  const toggleProgramActive = async (p: any) => {
    try {
      const nextActive = !p.isActive;
      setPrograms((prev) => prev.map((item) => (item.id === p.id ? { ...item, isActive: nextActive } : item)));
      const res = await fetch(`/api/admin/programs/${p.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      if (!res.ok) throw new Error("Update failed");
      toast.success(nextActive ? "Program published" : "Program hidden");
      router.refresh();
    } catch {
      toast.error("Failed to update program visibility");
    }
  };

  const deleteProgram = async (id: string) => {
    if (!confirm("Delete this program and all its bookings?")) return;
    try {
      const res = await fetch(`/api/admin/programs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      setPrograms((prev) => prev.filter((p) => p.id !== id));
      setBookings((prev) => prev.filter((b) => b.programId !== id));
      toast.success("Program deleted");
      router.refresh();
    } catch {
      toast.error("Failed to delete program");
    }
  };

  const openManualDialog = () => {
    const firstProg = programs[0];
    setMProgramId(firstProg?.id || "");
    setMParticipant("");
    setMParent("");
    setMEmail("");
    setMPhone("");
    setMAge("");
    setMSeats("1");
    setMAmount(firstProg ? String(firstProg.fee || 0) : "0");
    setMPaymentStatus(firstProg?.fee === 0 ? "FREE" : "PAID");
    setMNotes("");
    setManualDialogOpen(true);
  };

  const handleManualProgramChange = (id: string) => {
    setMProgramId(id);
    const prog = programs.find((p) => p.id === id);
    if (prog) {
      const seatsNum = parseInt(mSeats, 10) || 1;
      const calc = (prog.fee || 0) * seatsNum;
      setMAmount(String(calc));
      setMPaymentStatus(calc === 0 ? "FREE" : "PAID");
    }
  };

  const handleCreateManualBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mProgramId || !mParticipant.trim() || !mEmail.trim() || !mPhone.trim()) {
      toast.error("Program, participant name, email, and phone are required.");
      return;
    }

    setSavingManual(true);
    try {
      const res = await fetch("/api/admin/program-bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: mProgramId,
          participantName: mParticipant.trim(),
          parentName: mParent.trim(),
          email: mEmail.trim(),
          phone: mPhone.trim(),
          age: mAge.trim() || null,
          seatsBooked: parseInt(mSeats, 10) || 1,
          amount: mAmount === "" ? undefined : parseFloat(mAmount),
          paymentStatus: mPaymentStatus,
          status: "CONFIRMED",
          notes: mNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add registration");

      setBookings((prev) => [data, ...prev]);
      toast.success("Manual registration added");
      setManualDialogOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Error creating registration");
    } finally {
      setSavingManual(false);
    }
  };

  const updateBooking = async (id: string, updates: { status?: string; paymentStatus?: string }) => {
    try {
      const res = await fetch(`/api/admin/program-bookings/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setBookings((prev) => prev.map((b) => (b.id === id ? data : b)));
      toast.success("Registration updated");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update registration");
    }
  };

  const deleteBooking = async (id: string) => {
    if (!confirm("Delete this program registration?")) return;
    try {
      const res = await fetch(`/api/admin/program-bookings/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setBookings((prev) => prev.filter((b) => b.id !== id));
      toast.success("Registration deleted");
      router.refresh();
    } catch {
      toast.error("Failed to delete registration");
    }
  };

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((eq) => {
      if (enquiryStatusFilter !== "ALL" && eq.status !== enquiryStatusFilter) return false;
      if (enquirySearch.trim()) {
        const q = enquirySearch.toLowerCase();
        return (
          eq.institutionName.toLowerCase().includes(q) ||
          eq.contactPerson.toLowerCase().includes(q) ||
          eq.email.toLowerCase().includes(q) ||
          eq.phone.toLowerCase().includes(q) ||
          (eq.programTitle || "").toLowerCase().includes(q) ||
          (eq.city || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [enquiries, enquiryStatusFilter, enquirySearch]);

  const newEnquiryCount = useMemo(
    () => enquiries.filter((eq) => eq.status === "NEW").length,
    [enquiries]
  );

  const updateEnquiry = async (id: string, updates: { status?: string; adminNotes?: string }) => {
    try {
      const res = await fetch(`/api/admin/program-enquiries/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setEnquiries((prev) => prev.map((eq) => (eq.id === id ? data : eq)));
      toast.success("Enquiry updated");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update enquiry");
    }
  };

  const deleteEnquiry = async (id: string) => {
    if (!confirm("Delete this institution enquiry?")) return;
    try {
      const res = await fetch(`/api/admin/program-enquiries/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setEnquiries((prev) => prev.filter((eq) => eq.id !== id));
      toast.success("Enquiry deleted");
      router.refresh();
    } catch {
      toast.error("Failed to delete enquiry");
    }
  };

  const copyShareUrl = (id: string) => {
    const url = `${window.location.origin}/programs/${id}`;
    navigator.clipboard.writeText(url);
    toast.success("Public booking link copied!");
  };

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-medium text-slate-900 tracking-tight">Programs &amp; Bookings</h1>
          <p className="text-slate-500 mt-1">Manage workshops, camps, seat capacities, and participant registrations.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={openManualDialog} disabled={programs.length === 0}>
            <Plus className="w-4 h-4 mr-1.5" />
            Add Manual Booking
          </Button>
          <Button onClick={openCreateProgram} className="bg-primary hover:bg-primary/90 text-white">
            <Plus className="w-4 h-4 mr-1.5" />
            Add New Program
          </Button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-slate-100 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Programs</CardTitle>
            <Sparkles className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{metrics.totalPrograms}</div>
            <p className="text-xs text-slate-500 mt-1">{metrics.activePrograms} active on website</p>
          </CardContent>
        </Card>

        <Card className="border-slate-100 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Confirmed Bookings</CardTitle>
            <Ticket className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{metrics.confirmedCount}</div>
            <p className="text-xs text-slate-500 mt-1">{bookings.length} total records</p>
          </CardContent>
        </Card>

        <Card className="border-slate-100 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Seats Reserved</CardTitle>
            <Users className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{metrics.totalSeatsBooked}</div>
            <p className="text-xs text-slate-500 mt-1">Across active &amp; completed bookings</p>
          </CardContent>
        </Card>

        <Card className="border-slate-100 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Program Revenue</CardTitle>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-700">₹{metrics.totalRevenue}</div>
            <p className="text-xs text-slate-500 mt-1">Paid online &amp; manual registrations</p>
          </CardContent>
        </Card>

        <Card
          className="border-slate-100 shadow-sm cursor-pointer hover:border-primary/30 transition-colors"
          onClick={() => setActiveTab("enquiries")}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Institution Enquiries</CardTitle>
            <Building2 className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{enquiries.length}</div>
            <p className="text-xs text-slate-500 mt-1">
              {newEnquiryCount > 0 ? `${newEnquiryCount} new pending` : "Schools & organizations"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("programs")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "programs"
              ? "border-primary text-primary"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Programs ({programs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "bookings"
              ? "border-primary text-primary"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Registrations &amp; Bookings ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("enquiries")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-2 ${
            activeTab === "enquiries"
              ? "border-primary text-primary"
              : "border-transparent text-slate-500 hover:text-slate-900"
          }`}
        >
          Institution Enquiries ({enquiries.length})
          {newEnquiryCount > 0 && (
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800">
              {newEnquiryCount} NEW
            </span>
          )}
        </button>
      </div>

      {/* PROGRAMS TAB */}
      {activeTab === "programs" && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="px-5 py-3.5">Program</th>
                  <th className="px-5 py-3.5">Schedule &amp; Mode</th>
                  <th className="px-5 py-3.5">Fee</th>
                  <th className="px-5 py-3.5">Seats</th>
                  <th className="px-5 py-3.5">Visible</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {programs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      <Sparkles className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p>No programs added yet. Click &quot;Add New Program&quot; to publish one.</p>
                    </td>
                  </tr>
                )}
                {programs.map((p) => {
                  const booked = seatsByProgram.get(p.id) || 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                            {p.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                            ) : (
                              <Sparkles className="w-5 h-5 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">{p.title}</div>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[11px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded">
                                {p.category}
                              </span>
                              {p.ageGroup && <span className="text-xs text-slate-500">{p.ageGroup}</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 space-y-1">
                        <div className="font-medium text-slate-800 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          {new Date(p.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          {p.endDate &&
                            ` – ${new Date(p.endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`}
                        </div>
                        {p.scheduleText && <div>{p.scheduleText}</div>}
                        <div className="text-slate-400">{p.mode} • {p.venue}</div>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {p.fee === 0 ? "Free" : `₹${p.fee}`}
                      </td>
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => {
                            setProgramFilter(p.id);
                            setActiveTab("bookings");
                          }}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          {booked} / {p.totalSeats} booked
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <input
                          type="checkbox"
                          checked={Boolean(p.isActive)}
                          onChange={() => toggleProgramActive(p)}
                          className="w-5 h-5 cursor-pointer accent-primary"
                          title="Show on website"
                        />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button variant="ghost" size="sm" onClick={() => copyShareUrl(p.id)} title="Copy booking URL">
                            <Copy className="w-4 h-4 text-slate-500" />
                          </Button>
                          <Button asChild variant="ghost" size="sm" title="Preview on website">
                            <a href={`/programs/${p.id}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="w-4 h-4 text-slate-500" />
                            </a>
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEditProgram(p)} title="Edit program">
                            <Edit className="w-4 h-4 text-slate-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteProgram(p.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            title="Delete program"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BOOKINGS TAB */}
      {activeTab === "bookings" && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Search participant, parent, email, phone, booking ID..."
                className="pl-9"
              />
            </div>
            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-white px-3 text-sm"
            >
              <option value="ALL">All Programs</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-white px-3 text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-5 py-3.5">Participant</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Program</th>
                    <th className="px-5 py-3.5">Seats &amp; Fee</th>
                    <th className="px-5 py-3.5">Payment</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredBookings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                        No program registrations found.
                      </td>
                    </tr>
                  )}
                  {filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{b.participantName}</div>
                        <div className="text-xs text-slate-500">
                          {b.parentName ? `Guardian: ${b.parentName}` : ""}
                          {b.age ? ` • Age ${b.age}` : ""}
                        </div>
                        {b.notes && <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{b.notes}</div>}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        <div>{b.email}</div>
                        <div className="font-medium text-slate-800">{b.phone}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-900 text-xs">{b.program?.title}</div>
                        <div className="text-[11px] text-slate-400">
                          Booked {new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <div className="font-semibold text-slate-900">{b.seatsBooked} seat(s)</div>
                        <div className="text-slate-600">{b.amount === 0 ? "Free" : `₹${b.amount}`}</div>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          value={b.paymentStatus}
                          onChange={(e) => updateBooking(b.id, { paymentStatus: e.target.value })}
                          className={`text-xs font-semibold rounded-md px-2 py-1 border ${
                            b.paymentStatus === "PAID" || b.paymentStatus === "FREE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          <option value="FREE">FREE</option>
                          <option value="PAID">PAID</option>
                          <option value="PENDING">PENDING</option>
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <select
                          value={b.status}
                          onChange={(e) => updateBooking(b.id, { status: e.target.value })}
                          className={`text-xs font-semibold rounded-md px-2 py-1 border ${
                            b.status === "CONFIRMED" || b.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : b.status === "CANCELLED"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          <option value="CONFIRMED">CONFIRMED</option>
                          <option value="COMPLETED">COMPLETED</option>
                          <option value="PENDING">PENDING</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteBooking(b.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          title="Delete registration"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INSTITUTION ENQUIRIES TAB */}
      {activeTab === "enquiries" && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={enquirySearch}
                onChange={(e) => setEnquirySearch(e.target.value)}
                placeholder="Search institution, contact person, email, phone, program..."
                className="pl-9"
              />
            </div>
            <select
              value={enquiryStatusFilter}
              onChange={(e) => setEnquiryStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-white px-3 text-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="PROPOSAL_SENT">Proposal Sent</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    <th className="px-5 py-3.5">Institution</th>
                    <th className="px-5 py-3.5">Contact Person</th>
                    <th className="px-5 py-3.5">Program &amp; Details</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Admin Notes</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredEnquiries.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                        <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <p>No institution enquiries received yet.</p>
                      </td>
                    </tr>
                  )}
                  {filteredEnquiries.map((eq) => (
                    <tr key={eq.id} className="hover:bg-slate-50/60 align-top">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{eq.institutionName}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span className="bg-primary/10 text-primary px-2 py-0.5 rounded font-medium">
                            {eq.institutionType}
                          </span>
                          {eq.city ? ` • ${eq.city}` : ""}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {new Date(eq.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 space-y-0.5">
                        <div className="font-semibold text-slate-900">{eq.contactPerson}</div>
                        {eq.designation && <div className="text-slate-500">{eq.designation}</div>}
                        <div>{eq.email}</div>
                        <div className="font-medium text-slate-800">{eq.phone}</div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600 space-y-1 max-w-xs">
                        <div className="font-semibold text-slate-900">
                          {eq.programTitle || "Custom Institutional Program"}
                        </div>
                        <div>
                          Mode: <span className="font-medium">{eq.preferredMode}</span>
                          {eq.expectedAttendees ? ` • ~${eq.expectedAttendees} participants` : ""}
                        </div>
                        {eq.preferredDate && <div>Preferred: {eq.preferredDate}</div>}
                        {eq.message && (
                          <p className="text-slate-500 italic bg-slate-50 p-2 rounded border border-slate-100 mt-1">
                            {eq.message}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          value={eq.status}
                          onChange={(e) => updateEnquiry(eq.id, { status: e.target.value })}
                          className={`text-xs font-semibold rounded-md px-2 py-1 border ${
                            eq.status === "CONFIRMED"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : eq.status === "NEW"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : eq.status === "CLOSED"
                              ? "bg-slate-100 text-slate-600 border-slate-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="PROPOSAL_SENT">PROPOSAL SENT</option>
                          <option value="CONFIRMED">CONFIRMED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </td>
                      <td className="px-5 py-4">
                        <Input
                          defaultValue={eq.adminNotes || ""}
                          placeholder="Add internal note & press Enter"
                          className="h-8 text-xs min-w-[160px]"
                          onBlur={(e) => {
                            if (e.target.value !== (eq.adminNotes || "")) {
                              updateEnquiry(eq.id, { adminNotes: e.target.value });
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.currentTarget.blur();
                            }
                          }}
                        />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteEnquiry(eq.id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          title="Delete enquiry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT PROGRAM DIALOG */}
      <Dialog open={programDialogOpen} onOpenChange={setProgramDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProgram ? "Edit Program" : "Add New Program"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveProgram} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Program Title *</Label>
              <Input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g. Summer Social Skills & Confidence Camp"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Mode</Label>
                <select
                  value={formMode}
                  onChange={(e) => setFormMode(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  {MODES.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Age / Target Group</Label>
                <Input
                  value={formAgeGroup}
                  onChange={(e) => setFormAgeGroup(e.target.value)}
                  placeholder="e.g. 6–12 years"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date *</Label>
                <Input
                  type="date"
                  value={formStartDate}
                  onChange={(e) => setFormStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Date (Optional)</Label>
                <Input
                  type="date"
                  value={formEndDate}
                  onChange={(e) => setFormEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Schedule / Timings</Label>
                <Input
                  value={formScheduleText}
                  onChange={(e) => setFormScheduleText(e.target.value)}
                  placeholder="e.g. 10:00 AM – 1:00 PM"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Venue</Label>
                <Input
                  value={formVenue}
                  onChange={(e) => setFormVenue(e.target.value)}
                  placeholder="My Lantern Centre, Wandoor"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Fee (₹, 0 for Free)</Label>
                <Input
                  type="number"
                  min={0}
                  value={formFee}
                  onChange={(e) => setFormFee(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Total Seats</Label>
                <Input
                  type="number"
                  min={1}
                  value={formTotalSeats}
                  onChange={(e) => setFormTotalSeats(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Display Order</Label>
                <Input
                  type="number"
                  value={formDisplayOrder}
                  onChange={(e) => setFormDisplayOrder(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Cover Banner Image (Optional, max 2MB)</Label>
              <div className="flex items-center gap-4">
                {formImagePreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={formImagePreview} alt="Preview" className="w-24 h-16 object-cover rounded-lg border" />
                )}
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 text-xs font-medium cursor-pointer hover:bg-slate-50">
                  <Upload className="w-4 h-4" />
                  Choose Image
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
                {formImagePreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-xs text-red-500"
                    onClick={() => {
                      setFormImageBase64("");
                      setFormImagePreview(null);
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description *</Label>
              <textarea
                rows={4}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Describe what participants will learn and experience..."
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Key Highlights (One per line, optional)</Label>
              <textarea
                rows={3}
                value={formHighlights}
                onChange={(e) => setFormHighlights(e.target.value)}
                placeholder={"Hands-on group activities\nCertificate of participation\nParent feedback session"}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="prog-active"
                type="checkbox"
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <Label htmlFor="prog-active" className="cursor-pointer">
                Publish immediately on website
              </Label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setProgramDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingProgram} className="bg-primary hover:bg-primary/90 text-white">
                {savingProgram && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editingProgram ? "Save Changes" : "Create Program"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MANUAL BOOKING DIALOG */}
      <Dialog open={manualDialogOpen} onOpenChange={setManualDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Manual Program Registration</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateManualBooking} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Program *</Label>
              <select
                value={mProgramId}
                onChange={(e) => handleManualProgramChange(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                required
              >
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.fee === 0 ? "Free" : `₹${p.fee}`})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Participant Name *</Label>
                <Input value={mParticipant} onChange={(e) => setMParticipant(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Parent / Guardian</Label>
                <Input value={mParent} onChange={(e) => setMParent(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Email *</Label>
                <Input type="email" value={mEmail} onChange={(e) => setMEmail(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Age</Label>
                <Input type="number" min={1} max={99} value={mAge} onChange={(e) => setMAge(e.target.value)} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Phone *</Label>
                <Input value={mPhone} onChange={(e) => setMPhone(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Seats</Label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={mSeats}
                  onChange={(e) => {
                    setMSeats(e.target.value);
                    const prog = programs.find((p) => p.id === mProgramId);
                    if (prog) {
                      const calc = (prog.fee || 0) * (parseInt(e.target.value, 10) || 1);
                      setMAmount(String(calc));
                    }
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Amount (₹)</Label>
                <Input type="number" min={0} value={mAmount} onChange={(e) => setMAmount(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Payment Status</Label>
              <select
                value={mPaymentStatus}
                onChange={(e) => setMPaymentStatus(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                <option value="PAID">PAID (Cash / UPI / Offline)</option>
                <option value="PENDING">PENDING</option>
                <option value="FREE">FREE</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input value={mNotes} onChange={(e) => setMNotes(e.target.value)} placeholder="Receipt no. or remarks" />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setManualDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingManual} className="bg-primary hover:bg-primary/90 text-white">
                {savingManual && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Registration
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
