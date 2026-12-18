"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Calendar, Clock, MapPin, Users, Search, ArrowRight, Sparkles, Building2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InstitutionEnquiryForm } from "./InstitutionEnquiryForm";

export interface PublicProgram {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  highlights: string | null;
  ageGroup: string | null;
  mode: string;
  venue: string;
  startDate: string | Date;
  endDate: string | Date | null;
  scheduleText: string | null;
  fee: number;
  totalSeats: number;
  imageUrl: string | null;
  bookedSeats: number;
  availableSeats: number;
}

const CATEGORIES = ["All", "Workshop", "Webinar", "Counselling", "Camp", "Group Session", "Parent Program", "Child Program", "Training"];

function formatDateRange(start: string | Date, end?: string | Date | null) {
  const s = new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  if (!end) return s;
  const e = new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return s === e ? s : `${s} – ${e}`;
}

export function ProgramsClient({ initialPrograms }: { initialPrograms: PublicProgram[] }) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categoriesPresent = useMemo(() => {
    const dynamic = Array.from(new Set(initialPrograms.map((p) => p.category).filter(Boolean)));
    const merged = ["All", ...new Set([...CATEGORIES.slice(1), ...dynamic])];
    return merged.filter((cat) => cat === "All" || initialPrograms.some((p) => p.category === cat));
  }, [initialPrograms]);

  const filtered = useMemo(() => {
    return initialPrograms.filter((p) => {
      if (selectedCategory !== "All" && p.category !== selectedCategory) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.ageGroup || "").toLowerCase().includes(q) ||
          p.venue.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [initialPrograms, selectedCategory, search]);

  return (
    <div>
      {/* Search & Category Filter */}
      <div className="mb-10 space-y-5">
        <div className="relative max-w-2xl mx-auto">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Search className="w-5 h-5 text-slate-400" />
          </div>
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search programs, camps, workshops, age group..."
            className="w-full pl-12 pr-5 py-6 bg-white border-2 border-slate-100 hover:border-slate-200 focus-visible:border-primary rounded-xl text-base shadow-sm"
          />
        </div>

        {categoriesPresent.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {categoriesPresent.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                  selectedCategory === cat
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white text-slate-600 border border-slate-200 hover:border-primary/40 hover:text-primary"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Program Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 shadow-sm max-w-2xl mx-auto px-6">
          <Sparkles className="w-10 h-10 text-primary/40 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-900">
            {initialPrograms.length === 0 ? "Upcoming programs will be announced soon" : "No matching programs found"}
          </h3>
          <p className="text-sm text-slate-500 mt-2">
            {initialPrograms.length === 0
              ? "Check back shortly for our upcoming workshops, skill camps, and parent guidance sessions, or book an individual consultation."
              : "Try clearing your search filter or selecting a different category."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {initialPrograms.length > 0 ? (
              <Button variant="outline" onClick={() => { setSearch(""); setSelectedCategory("All"); }}>
                Show All Programs
              </Button>
            ) : (
              <Button asChild className="bg-primary hover:bg-primary/90 text-white">
                <Link href="/specialists">Book Individual Consultation</Link>
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((program) => {
            const isFull = program.availableSeats <= 0;
            return (
              <div
                key={program.id}
                className="group bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-[0_10px_30px_-10px_rgba(0,166,147,0.18)] hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
                {/* Banner */}
                <div className="relative h-48 w-full bg-gradient-to-br from-primary/15 via-emerald-50 to-slate-100 overflow-hidden">
                  {program.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={program.imageUrl}
                      alt={program.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                      <Sparkles className="w-10 h-10 text-primary/60 mb-2" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-primary/80">
                        My Lantern Program
                      </span>
                    </div>
                  )}

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md bg-[#00A693] text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide shadow">
                      {program.category}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-white/95 backdrop-blur text-slate-700 px-2.5 py-1 text-[11px] font-semibold shadow-sm">
                      {program.mode}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-6 flex flex-col flex-grow">
                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors line-clamp-2">
                    {program.title}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {program.description}
                  </p>

                  <div className="mt-4 space-y-2 text-xs text-slate-600 flex-grow">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-primary shrink-0" />
                      <span>{formatDateRange(program.startDate, program.endDate)}</span>
                    </div>
                    {program.scheduleText && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary shrink-0" />
                        <span>{program.scheduleText}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary shrink-0" />
                      <span className="truncate">{program.venue}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-primary shrink-0" />
                        {program.ageGroup ? program.ageGroup : "Open to All"}
                      </span>
                      <span
                        className={`font-semibold px-2 py-0.5 rounded-full text-[11px] ${
                          isFull
                            ? "bg-red-50 text-red-600"
                            : program.availableSeats <= 5
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {isFull ? "Sold Out" : `${program.availableSeats} seats left`}
                      </span>
                    </div>
                  </div>

                  {/* Footer CTA */}
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">Fee</div>
                      <div className="text-lg font-bold text-slate-900">
                        {program.fee === 0 ? "Free" : `₹${program.fee}`}
                      </div>
                    </div>

                    <Button asChild className="bg-primary hover:bg-primary/90 text-white rounded-lg px-4 h-10 text-sm font-medium">
                      <Link href={`/programs/${program.id}`}>
                        {isFull ? "View Details" : "Book Seat"}
                        <ArrowRight className="w-4 h-4 ml-1.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Institution Program Booking Enquiry Section */}
      <section id="institution-enquiry" className="mt-16 pt-12 border-t border-slate-200/80">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="grid lg:grid-cols-12">
            <div className="lg:col-span-5 bg-gradient-to-br from-primary/10 via-emerald-50/70 to-white p-8 sm:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-100">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 text-primary text-xs font-semibold uppercase tracking-wider">
                  <Building2 className="w-3.5 h-3.5" />
                  For Schools &amp; Institutions
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Program Booking Enquiry for Institutions
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Looking to organize a group workshop, teacher sensitization session, remedial learning screening, student counselling camp, or parenting seminar at your school, college, or organization?
                </p>
                <ul className="space-y-2.5 text-sm text-slate-700 pt-2">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Customized curriculum for students, teachers &amp; parents
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    On-campus, centre-based, or online sessions
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Led by RCI-approved psychologists &amp; special educators
                  </li>
                </ul>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-200/60 text-xs text-slate-500">
                Direct Coordination Desk: <strong className="text-slate-800">+91 90617 57373</strong>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-10">
              <InstitutionEnquiryForm
                programs={initialPrograms.map((p) => ({ id: p.id, title: p.title }))}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
