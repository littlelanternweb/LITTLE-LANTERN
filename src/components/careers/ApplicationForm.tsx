"use client";

import { useState, useEffect, useRef } from "react";
import { X, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const CATEGORY_MAP: Record<string, string[]> = {
  Psychologist: [
    "Clinical Psychologist",
    "Consultant Psychologist",
    "Child Psychologist",
    "Educational Psychologist",
    "Counsellor",
    "Child & Adolescent Counsellor",
    "Career Counsellor",
    "Parent & Family Counsellor",
  ],
  "Special Educator": [
    "Special or Remedial Educator",
    "Learning Support Specialist",
    "Behaviour Therapist",
    "ABA Therapist",
    "Occupational Therapist",
    "Speech & Language Therapist",
    "Audiologist",
  ],
  "Remedial Teacher": ["Remedial Teacher", "Teacher / Faculty", "Consultant"],
};

const SYLLABUS_OPTIONS = [
  "CBSE",
  "ICSE",
  "State Boards",
  "NIOS",
  "International Boards",
];
const CLASSES_OPTIONS = [
  "Pre Primary",
  "Primary",
  "Middle School (Class 6-8)",
  "Secondary (Class 9-10)",
  "Higher Secondary - Science (11-12)",
  "Higher Secondary - Commerce",
  "Higher Secondary - Humanities/Arts",
  "Engineering (B.Tech/Diploma)",
  "Medical & Allied Health",
  "Commerce & Management",
  "Computer & IT Courses",
  "Languages",
  "Professional Certifications",
  "Creative Arts",
  "Skill Development",
  "Competitive Exams",
];

const LANGUAGE_OPTIONS = [
  "Assamese",
  "Bengali",
  "Bodo",
  "Dogri",
  "English",
  "Gujarati",
  "Hindi",
  "Kannada",
  "Kashmiri",
  "Konkani",
  "Maithili",
  "Malayalam",
  "Manipuri",
  "Marathi",
  "Nepali",
  "Odia",
  "Punjabi",
  "Sanskrit",
  "Santali",
  "Sindhi",
  "Tamil",
  "Telugu",
  "Urdu",
  "Other",
];

export function ApplicationForm({ mainCategory }: { mainCategory: string }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    category: "",
    qualifications: "",
    experience: "",
    currentOrg: "",
    specialisation: "",
    message: "",
  });

  // Teacher / Remedial metadata state
  const [teacherData, setTeacherData] = useState({
    teachingMode: "",
    syllabus: [] as string[],
    classes: [] as string[],
    subjects: "",
    languages: [] as string[],
  });

  const isTeacher = mainCategory === "Remedial Teacher";

  useEffect(() => {
    setFormData((prev) => ({ ...prev, category: "" }));
  }, [mainCategory]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("File too large. Maximum size is 10MB.");
        e.target.value = "";
        return;
      }
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const toggleArrayItem = (field: keyof typeof teacherData, item: string) => {
    setTeacherData((prev) => {
      const arr = prev[field] as string[];
      if (arr.includes(item)) {
        return { ...prev, [field]: arr.filter((i) => i !== item) };
      }
      return { ...prev, [field]: [...arr, item] };
    });
  };

  const submitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      let uploadedPhotoUrl: string | null = null;
      if (photoFile) {
        uploadedPhotoUrl = await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(photoFile);
        });
      }

      const metadata = isTeacher ? teacherData : null;

      const payload = {
        ...formData,
        position: mainCategory,
        jobOpeningId: null,
        resumeUrl: isTeacher ? uploadedPhotoUrl || "Not Provided" : "Not Provided",
        photoUrl: !isTeacher ? uploadedPhotoUrl : null,
        metadata,
      };

      const submitRes = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!submitRes.ok) throw new Error("Failed to submit application");

      setIsSuccess(true);
      setFormData({
        name: "",
        email: "",
        phone: "",
        category: "",
        qualifications: "",
        experience: "",
        currentOrg: "",
        specialisation: "",
        message: "",
      });
      setTeacherData({
        teachingMode: "",
        syllabus: [],
        classes: [],
        subjects: "",
        languages: [],
      });
      removePhoto();
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const options = CATEGORY_MAP[mainCategory] || [];

  if (isSuccess) {
    return (
      <div className="text-center py-16 px-6 bg-white rounded-3xl border border-slate-200 shadow-sm max-w-3xl mx-auto mt-8">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h4 className="text-2xl font-bold text-slate-900 mb-2">Application Received!</h4>
        <p className="text-slate-500 max-w-md mx-auto">
          Thank you for your interest. Our team will review your application and get back to you shortly.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsSuccess(false)}
          className="mt-6 rounded-xl"
        >
          Submit Another Application
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm max-w-3xl mx-auto mt-8 overflow-hidden">
      <div className="px-6 sm:px-8 py-6 border-b border-slate-100 bg-slate-50/50">
        <h3 className="text-xl font-semibold text-slate-900">
          Apply as a {mainCategory}
        </h3>
        <p className="text-slate-500 text-sm mt-1">
          Complete the single-page application form below and click Submit Application when ready.
        </p>
      </div>

      <form id="applicationForm" onSubmit={submitApplication}>
        <div className="p-6 sm:p-8 space-y-8">
          {/* Basic & Contact Information */}
          <div className="space-y-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Personal & Contact Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1.5">Full Name *</label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1.5">Email Address *</label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1.5">WhatsApp Number *</label>
                <input
                  required
                  type="tel"
                  placeholder="+91 90000 00000"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1.5">Highest Qualification *</label>
                <input
                  required
                  type="text"
                  value={formData.qualifications}
                  onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-slate-900 mb-1.5">Years of Experience *</label>
                <input
                  required
                  type="text"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                />
              </div>
              {isTeacher ? (
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1.5">Teaching Mode *</label>
                  <select
                    required
                    value={teacherData.teachingMode}
                    onChange={(e) => setTeacherData({ ...teacherData, teachingMode: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none"
                  >
                    <option value="" disabled>Select...</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1.5">Professional Category *</label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all appearance-none"
                  >
                    <option value="" disabled>Select your professional category</option>
                    {options.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Role-Specific Details */}
          <div className="pt-6 border-t border-slate-100 space-y-6">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {isTeacher ? "Teaching Details & Credentials" : "Professional Profile & Credentials"}
            </h4>

            {isTeacher ? (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-3">Syllabus (optional, select all that apply)</label>
                  <div className="flex flex-wrap gap-4">
                    {SYLLABUS_OPTIONS.map((opt) => (
                      <label key={opt} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={teacherData.syllabus.includes(opt)}
                          onChange={() => toggleArrayItem("syllabus", opt)}
                          className="rounded border-slate-300 text-primary focus:ring-primary/20"
                        />
                        <span className="text-sm text-slate-700">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-3">Classes / Standards (select all that apply)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CLASSES_OPTIONS.map((opt) => (
                      <label key={opt} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={teacherData.classes.includes(opt)}
                          onChange={() => toggleArrayItem("classes", opt)}
                          className="rounded border-slate-300 text-primary focus:ring-primary/20"
                        />
                        <span className="text-sm text-slate-700">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1.5">Subjects you teach *</label>
                  <input
                    required
                    type="text"
                    value={teacherData.subjects}
                    onChange={(e) => setTeacherData({ ...teacherData, subjects: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-3">Languages</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <label key={opt} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={teacherData.languages.includes(opt)}
                          onChange={() => toggleArrayItem("languages", opt)}
                          className="rounded border-slate-300 text-primary focus:ring-primary/20"
                        />
                        <span className="text-sm text-slate-700">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1.5">About You (optional)</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1.5">Certificates (optional)</label>
                  <div className="mt-1 flex items-center gap-4">
                    <label className="relative cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-200">
                      <span>Choose files</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        className="sr-only"
                        accept="image/*,application/pdf"
                        onChange={handlePhotoChange}
                      />
                    </label>
                    <span className="text-sm text-slate-500">
                      {photoFile ? photoFile.name : "No file chosen"}
                    </span>
                    {photoFile && (
                      <button
                        type="button"
                        onClick={removePhoto}
                        className="text-rose-500 hover:text-rose-600 text-sm font-medium"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-2">PDF or image files, up to 10MB each.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-900 mb-1.5">Current Organization</label>
                    <input
                      type="text"
                      value={formData.currentOrg}
                      onChange={(e) => setFormData({ ...formData, currentOrg: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-900 mb-1.5">Areas of Specialisation</label>
                    <input
                      type="text"
                      value={formData.specialisation}
                      onChange={(e) => setFormData({ ...formData, specialisation: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1.5">Professional Photo (optional)</label>
                  {!photoPreview ? (
                    <div className="mt-1 flex justify-center rounded-xl border border-dashed border-slate-300 px-6 py-6 bg-slate-50">
                      <div className="text-center">
                        <div className="flex text-sm leading-6 text-slate-600 justify-center">
                          <label
                            htmlFor="photo-upload"
                            className="relative cursor-pointer rounded-md font-semibold text-primary focus-within:outline-none focus-within:ring-2 focus-within:ring-primary hover:text-primary/80"
                          >
                            <span>Upload a file</span>
                            <input
                              ref={fileInputRef}
                              id="photo-upload"
                              name="photo-upload"
                              type="file"
                              className="sr-only"
                              accept="image/jpeg, image/png, image/webp"
                              onChange={handlePhotoChange}
                            />
                          </label>
                          <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs leading-5 text-slate-500">PNG, JPG, WebP up to 10MB</p>
                      </div>
                    </div>
                  ) : (
                    <div className="relative inline-block mt-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreview}
                        alt="Preview"
                        className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md"
                      />
                      <button
                        type="button"
                        onClick={removePhoto}
                        className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-sm hover:bg-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-900 mb-1.5">Cover Letter / Message (optional)</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 sm:px-8 py-5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white rounded-xl px-8 h-11 shadow-sm font-semibold"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit Application"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
