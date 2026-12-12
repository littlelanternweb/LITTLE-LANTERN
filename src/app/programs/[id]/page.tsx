import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Calendar, Clock, MapPin, Users, ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import { getProgramByIdOrSlug } from "@/lib/programs";
import { ProgramBookingWidget } from "@/components/programs/ProgramBookingWidget";
import { ProgramInstitutionEnquiryButton } from "@/components/programs/ProgramInstitutionEnquiryButton";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const params = await props.params;
  const program = await getProgramByIdOrSlug(params.id);
  if (!program) return { title: "Program Not Found | My Lantern" };

  return {
    title: `${program.title} | Programs at My Lantern`,
    description: program.description.slice(0, 160),
    openGraph: {
      title: `${program.title} | My Lantern`,
      description: program.description.slice(0, 160),
      images: program.imageUrl ? [{ url: `https://www.mylantern.in${program.imageUrl}` }] : [],
    },
  };
}

function formatDateRange(start: string | Date, end?: string | Date | null) {
  const s = new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  if (!end) return s;
  const e = new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  return s === e ? s : `${s} – ${e}`;
}

export default async function ProgramDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const program = await getProgramByIdOrSlug(params.id);

  if (!program) {
    notFound();
  }

  const highlightLines = (program.highlights || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="mb-8">
          <Link
            href="/programs"
            className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to All Programs
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Info Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
              {program.imageUrl ? (
                <div className="w-full max-h-[380px] overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={program.imageUrl}
                    alt={program.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-44 bg-gradient-to-br from-primary/15 via-emerald-50 to-slate-100 flex items-center justify-center">
                  <Sparkles className="w-12 h-12 text-primary/50" />
                </div>
              )}

              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-[#00A693] text-white px-3 py-1 text-xs font-bold uppercase tracking-wide">
                    {program.category}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-slate-100 text-slate-700 px-3 py-1 text-xs font-semibold">
                    {program.mode}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-md px-3 py-1 text-xs font-semibold ${
                      program.availableSeats <= 0
                        ? "bg-red-50 text-red-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {program.availableSeats <= 0
                      ? "Sold Out"
                      : `${program.availableSeats} of ${program.totalSeats} seats open`}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  {program.title}
                </h1>

                <div className="grid sm:grid-cols-2 gap-4 bg-slate-50/80 rounded-xl p-4 border border-slate-100 text-sm text-slate-700">
                  <div className="flex items-start gap-3">
                    <Calendar className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Dates</div>
                      <div className="font-medium">{formatDateRange(program.startDate, program.endDate)}</div>
                    </div>
                  </div>
                  {program.scheduleText && (
                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Schedule</div>
                        <div className="font-medium">{program.scheduleText}</div>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Venue</div>
                      <div className="font-medium">{program.venue}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Target Group</div>
                      <div className="font-medium">{program.ageGroup || "Open to All"}</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-slate-900">About This Program</h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                    {program.description}
                  </p>
                </div>

                {highlightLines.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <h2 className="text-lg font-bold text-slate-900">Key Highlights</h2>
                    <ul className="space-y-2.5">
                      {highlightLines.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Booking Form Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
            <ProgramBookingWidget
              programId={program.id}
              title={program.title}
              fee={program.fee}
              availableSeats={program.availableSeats}
            />
            <ProgramInstitutionEnquiryButton
              programId={program.id}
              programTitle={program.title}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
