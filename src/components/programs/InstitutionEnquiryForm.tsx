"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Building2, CheckCircle2, Loader2, Send } from "lucide-react";

interface ProgramOption {
  id: string;
  title: string;
}

const INSTITUTION_TYPES = [
  "School",
  "Preschool / Kindergarten",
  "College / University",
  "NGO / Community Trust",
  "Coaching / Tuition Centre",
  "Corporate / Organization",
  "Other",
];

const PREFERRED_MODES = [
  "In-Person at Institution",
  "In-Person at My Lantern",
  "Online",
  "Hybrid",
];

export function InstitutionEnquiryForm({
  programs = [],
  defaultProgramId = "",
  defaultProgramTitle = "",
  compact = false,
  onSuccess,
}: {
  programs?: ProgramOption[];
  defaultProgramId?: string;
  defaultProgramTitle?: string;
  compact?: boolean;
  onSuccess?: () => void;
}) {
  const [institutionName, setInstitutionName] = useState("");
  const [institutionType, setInstitutionType] = useState("School");
  const [contactPerson, setContactPerson] = useState("");
  const [designation, setDesignation] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [programId, setProgramId] = useState(defaultProgramId);
  const [programTitle, setProgramTitle] = useState(defaultProgramTitle);
  const [expectedAttendees, setExpectedAttendees] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredMode, setPreferredMode] = useState("In-Person at Institution");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleProgramSelect = (val: string) => {
    setProgramId(val);
    if (val === "CUSTOM" || !val) {
      if (val === "CUSTOM") setProgramTitle("");
      return;
    }
    const found = programs.find((p) => p.id === val);
    if (found) setProgramTitle(found.title);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/programs/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionName,
          institutionType,
          contactPerson,
          designation,
          email,
          phone,
          city,
          programId: programId && programId !== "CUSTOM" ? programId : null,
          programTitle: programTitle.trim() || null,
          expectedAttendees: expectedAttendees || null,
          preferredDate,
          preferredMode,
          message,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit enquiry");

      setSubmittedId(data.enquiry.id);
      toast.success("Institution enquiry submitted successfully!");
      if (onSuccess) onSuccess();
    } catch (err: any) {
      toast.error(err.message || "Error submitting enquiry");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedId) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 sm:p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Enquiry Submitted!</h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Thank you, <strong>{contactPerson}</strong>. We have received the institutional booking enquiry for{" "}
          <strong>{institutionName}</strong>. Our team will get back to you shortly.
        </p>
        <p className="text-xs font-mono text-slate-500">Reference ID: {submittedId}</p>
        <div className="pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSubmittedId(null);
              setInstitutionName("");
              setContactPerson("");
              setEmail("");
              setPhone("");
              setMessage("");
            }}
          >
            Submit Another Enquiry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label>Institution / Organization Name *</Label>
          <Input
            value={institutionName}
            onChange={(e) => setInstitutionName(e.target.value)}
            placeholder="e.g. St. Mary's Public School"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Institution Type</Label>
          <select
            value={institutionType}
            onChange={(e) => setInstitutionType(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
          >
            {INSTITUTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <Label>Contact Person Name *</Label>
          <Input
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            placeholder="Principal / Coordinator Name"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Designation / Role</Label>
          <Input
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="e.g. Principal, Counsellor, HR"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="space-y-1.5">
          <Label>Official Email *</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="info@school.edu"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Phone / WhatsApp *</Label>
          <Input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit number"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>City / Location</Label>
          <Input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Wandoor, Malappuram"
          />
        </div>
      </div>

      {!compact && programs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Label>Select Program / Workshop</Label>
            <select
              value={programId || "CUSTOM"}
              onChange={(e) => handleProgramSelect(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
            >
              <option value="CUSTOM">Custom Institutional Program / Topic</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Program / Custom Topic Title</Label>
            <Input
              value={programTitle}
              onChange={(e) => setProgramTitle(e.target.value)}
              placeholder="e.g. Teacher Sensitization / Student Mental Health"
            />
          </div>
        </div>
      )}

      {(compact || programs.length === 0) && (
        <div className="space-y-1.5">
          <Label>Program / Topic</Label>
          <Input
            value={programTitle}
            onChange={(e) => setProgramTitle(e.target.value)}
            placeholder="Program name or custom topic"
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="space-y-1.5">
          <Label>Expected Participants</Label>
          <Input
            type="number"
            min={1}
            value={expectedAttendees}
            onChange={(e) => setExpectedAttendees(e.target.value)}
            placeholder="e.g. 50"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Preferred Date / Month</Label>
          <Input
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            placeholder="e.g. Jan 2027 / Next Month"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Preferred Mode</Label>
          <select
            value={preferredMode}
            onChange={(e) => setPreferredMode(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-white px-3 text-sm"
          >
            {PREFERRED_MODES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Requirements / Message</Label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about student age group, staff audience, preferred schedule, or specific goals..."
          className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <Button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white h-11 px-6 rounded-xl font-semibold"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Submitting...
          </>
        ) : (
          <>
            <Send className="w-4 h-4 mr-2" />
            Submit Institution Enquiry
          </>
        )}
      </Button>
    </form>
  );
}
