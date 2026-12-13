"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Plus, Upload, Trash2 } from "lucide-react";

function canvasToCompressedBlob(file: File, maxDim = 720, quality = 0.82): Promise<Blob | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (!width || !height) {
        resolve(null);
        return;
      }
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      // White background prevents transparent PNG/WebP cutouts from turning black in JPEG
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
    };
    img.src = objectUrl;
  });
}

export async function compressImageToBlob(file: File): Promise<Blob> {
  const firstPass = await canvasToCompressedBlob(file, 720, 0.82);
  if (firstPass && firstPass.size > 0) {
    if (firstPass.size <= 350 * 1024) return firstPass;
    const secondPass = await canvasToCompressedBlob(file, 560, 0.72);
    if (secondPass && secondPass.size > 0) return secondPass;
    return firstPass;
  }
  return file;
}

export async function compressImageFile(file: File, maxDim = 720, quality = 0.82): Promise<string> {
  const blob = (await canvasToCompressedBlob(file, maxDim, quality)) || file;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const result = reader.result as string;
      if (!result || !result.startsWith("data:image/")) {
        reject(new Error("Invalid image file"));
        return;
      }
      resolve(result);
    };
    reader.readAsDataURL(blob);
  });
}

export function SpecialistDialog({
  specialist,
  services,
  children,
}: {
  specialist?: any;
  services: any[];
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedBlob, setSelectedBlob] = useState<Blob | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string>("");

  const [formData, setFormData] = useState({
    name: specialist?.name || "",
    category: specialist?.category || "Clinical Psychologist",
    designation: specialist?.designation || "Clinical Director",
    qualifications: specialist?.qualifications || "",
    experience: specialist?.experience || 0,
    specialization: specialist?.specialization || "",
    languages: specialist?.languages || "",
    bio: specialist?.bio || "",
    consultationFee: specialist?.consultationFee || 0,
    consultationType: specialist?.consultationType || "In-Person",
    imageUrl: specialist?.imageUrl || "",
    services: specialist?.services?.map((s: any) => s.id) || [],
    email: specialist?.email || "",
    advanceAmount: specialist?.advanceAmount || 500,
    payoutAmount: specialist?.payoutAmount || 0,
    status: specialist?.status || "ACTIVE",
  });

  useEffect(() => {
    if (open) {
      setSelectedBlob(null);
      setRemovePhoto(false);
      setLocalPreviewUrl((prev) => {
        if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return "";
      });
      setFormData({
        name: specialist?.name || "",
        category: specialist?.category || "Clinical Psychologist",
        designation: specialist?.designation || "Clinical Director",
        qualifications: specialist?.qualifications || "",
        experience: specialist?.experience || 0,
        specialization: specialist?.specialization || "",
        languages: specialist?.languages || "",
        bio: specialist?.bio || "",
        consultationFee: specialist?.consultationFee || 0,
        consultationType: specialist?.consultationType || "In-Person",
        imageUrl: specialist?.imageUrl || "",
        services: specialist?.services?.map((s: any) => s.id) || [],
        email: specialist?.email || "",
        advanceAmount: specialist?.advanceAmount || 500,
        payoutAmount: specialist?.payoutAmount || 0,
        status: specialist?.status || "ACTIVE",
      });
    }
  }, [open, specialist]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: ["experience", "consultationFee", "advanceAmount", "payoutAmount"].includes(name)
        ? value === "" ? 0 : Number(value)
        : value,
    }));
  };

  const handleServiceToggle = (serviceId: string) => {
    setFormData((prev) => ({
      ...prev,
      services: prev.services.includes(serviceId)
        ? prev.services.filter((id: string) => id !== serviceId)
        : [...prev.services, serviceId],
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error("Image must be less than 15MB");
      input.value = "";
      return;
    }
    try {
      const compressedBlob = await compressImageToBlob(file);
      const preview = URL.createObjectURL(compressedBlob);
      setLocalPreviewUrl((prev) => {
        if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return preview;
      });
      setSelectedBlob(compressedBlob);
      setRemovePhoto(false);
      toast.success("Photo ready to save");
    } catch {
      toast.error("Failed to process selected image");
    } finally {
      input.value = "";
    }
  };

  const handleRemovePhoto = () => {
    setSelectedBlob(null);
    setRemovePhoto(true);
    setLocalPreviewUrl((prev) => {
      if (prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return "";
    });
    setFormData((prev) => ({ ...prev, imageUrl: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload: any = { ...formData };
      if (payload.imageUrl && payload.imageUrl.startsWith("/api/specialists/")) {
        delete payload.imageUrl;
      }
      if (removePhoto) {
        payload.removePhoto = true;
        payload.imageUrl = null;
      }

      const fd = new FormData();
      fd.append("payload", JSON.stringify(payload));
      if (selectedBlob) {
        fd.append("file", selectedBlob, "photo.jpg");
      } else if (removePhoto) {
        fd.append("removePhoto", "true");
      }

      const endpoint = specialist?.id
        ? `/api/admin/specialists/${specialist.id}`
        : "/api/admin/specialists";
      const method = specialist?.id ? "PUT" : "POST";

      const res = await fetch(endpoint, { method, body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to save specialist");
      }

      toast.success(specialist ? "Specialist updated" : "Specialist created");
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save specialist");
    } finally {
      setLoading(false);
    }
  };

  const activePreviewUrl = removePhoto ? "" : localPreviewUrl || formData.imageUrl;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button className="bg-amber-500 text-slate-950 hover:bg-amber-400">
            <Plus className="w-4 h-4 mr-2" /> Add Specialist
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{specialist ? "Edit Specialist" : "Add New Specialist"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input name="name" value={formData.name} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label>Photograph</Label>
              <div className="flex items-center gap-3 flex-wrap">
                {activePreviewUrl ? (
                  <div className="h-12 w-12 shrink-0 rounded-full overflow-hidden border border-slate-200 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={activePreviewUrl} alt="Preview" className="h-full w-full object-cover" />
                  </div>
                ) : (
                  <div className="h-12 w-12 shrink-0 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-400">
                    {formData.name ? formData.name.charAt(0).toUpperCase() : "?"}
                  </div>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {activePreviewUrl ? "Change Photo" : "Upload Photo"}
                  <input type="file" accept="image/*,.jpg,.jpeg,.png,.webp" onChange={handleImageUpload} className="hidden" />
                </label>
                {activePreviewUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemovePhoto}
                    className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 px-2"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Professional Category</Label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <optgroup label="Counselling">
                  <option value="General Counsellor">General Counsellor</option>
                  <option value="Child & Adolescent Counsellor">Child &amp; Adolescent Counsellor</option>
                  <option value="Parent & Family Counsellor">Parent &amp; Family Counsellor</option>
                  <option value="Career Counsellor">Career Counsellor</option>
                </optgroup>
                <optgroup label="Psychology">
                  <option value="Clinical Psychologist">Clinical Psychologist</option>
                  <option value="Consultant Psychologist">Consultant Psychologist</option>
                  <option value="Child Psychologist">Child Psychologist</option>
                  <option value="Educational Psychologist">Educational Psychologist</option>
                </optgroup>
                <optgroup label="Special Education & Therapy">
                  <option value="Special / Remedial Educator">Special / Remedial Educator</option>
                  <option value="Learning Support Specialist">Learning Support Specialist</option>
                  <option value="Behaviour Therapist">Behaviour Therapist</option>
                  <option value="ABA Therapist">ABA Therapist</option>
                </optgroup>
                <optgroup label="Education">
                  <option value="Teacher / Faculty ( KG to 10)">Teacher / Faculty ( KG to 10)</option>
                </optgroup>
                <optgroup label="Administration">
                  <option value="Clinical Director">Clinical Director</option>
                  <option value="Intake Coordinator">Intake Coordinator</option>
                </optgroup>
                <optgroup label="Allied Therapies">
                  <option value="Occupational Therapist">Occupational Therapist</option>
                  <option value="Speech & Language Therapist">Speech &amp; Language Therapist</option>
                  <option value="Audiologist">Audiologist</option>
                </optgroup>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Designation (Main Subscription Category)</Label>
              <select
                name="designation"
                value={formData.designation}
                onChange={handleChange}
                required
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <option value="Clinical Director">Clinical Director</option>
                <option value="Intake Coordinator">Intake Coordinator</option>
                <option value="Psychologist">Psychologist</option>
                <option value="Special Educator">Special Educator</option>
                <option value="Remedial Teacher">Remedial Teacher</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Faculty Email (Login ID)</Label>
              <Input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="faculty@example.com" />
            </div>
            <div className="space-y-2">
              <Label>Account Status</Label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <option value="ACTIVE">Active</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="INACTIVE">Inactive</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Qualifications</Label>
              <Input name="qualifications" value={formData.qualifications} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label>Experience (Years)</Label>
              <Input name="experience" type="number" min="0" value={formData.experience} onChange={handleChange} required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Specialization</Label>
              <Input name="specialization" value={formData.specialization} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <Label>Languages</Label>
              <Input name="languages" value={formData.languages} onChange={handleChange} placeholder="English, Malayalam..." />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Consultation Type</Label>
              <select
                name="consultationType"
                value={formData.consultationType}
                onChange={handleChange}
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                <option value="In-Person">In-Person</option>
                <option value="Online">Online</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Consultation Fee (₹)</Label>
              <Input name="consultationFee" type="number" min="0" value={formData.consultationFee} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label>Advance Amount (₹)</Label>
              <Input name="advanceAmount" type="number" min="0" value={formData.advanceAmount} onChange={handleChange} required />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
            <Label className="text-emerald-950 font-semibold">Amount Given to Specialist (₹ per Appointment)</Label>
            <Input
              name="payoutAmount"
              type="number"
              min="0"
              value={formData.payoutAmount}
              onChange={handleChange}
              placeholder="0"
              className="bg-white"
            />
            <p className="text-xs text-emerald-800/80">
              Payout/share amount given to this specialist per completed/confirmed appointment. Used in Super Admin Accounting to calculate centre net profit.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Biography</Label>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              className="w-full min-h-[100px] p-3 rounded-md border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Assign Services</Label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {services.map((service) => (
                <label key={service.id} className="flex items-center space-x-2 text-sm border p-2 rounded-md hover:bg-slate-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.services.includes(service.id)}
                    onChange={() => handleServiceToggle(service.id)}
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-600"
                  />
                  <span>{service.name}</span>
                </label>
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full bg-slate-900 text-white hover:bg-slate-800" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            {specialist ? "Save Changes" : "Create Specialist"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
