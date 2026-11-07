import { getSpecialists } from "@/app/actions/specialists";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Clock, Languages, Award, ChevronRight, Search, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FadeIn, FadeInItem } from "@/components/ui/fade-in";

import { CategoryFilter } from "@/components/specialists/CategoryFilter";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Special Educators, Remedial Teachers & Child Psychologists in Kerala | My Lantern",
  description: "Find and book certified Special Educators, Remedial Teachers, Child Psychologists, and Speech Therapists at My Lantern in Wandoor, Kerala. Specialized learning support for ADHD, autism, dyslexia, and developmental delays.",
  keywords: [
    "Special Educator Kerala", "Special Educator Wandoor", "Remedial Teacher Kerala", "Remedial Teacher Wandoor",
    "Remedial Teaching Malappuram", "Special Education Support", "Learning Support Specialists",
    "Child Psychologists Kerala", "Speech Therapists Kerala", "Child Counselling Wandoor", "My Lantern Specialists"
  ],
  alternates: {
    canonical: "https://www.mylantern.in/specialists",
  },
  openGraph: {
    title: "Special Educators, Remedial Teachers & Child Psychologists in Kerala | My Lantern",
    description: "Book appointments with certified Special Educators, Remedial Teachers, and Child Psychologists at My Lantern in Wandoor, Kerala.",
    url: "https://www.mylantern.in/specialists",
    siteName: "My Lantern",
    locale: "en_IN",
    type: "website",
  },
};

export const dynamic = "force-dynamic"; // Ensure search params and list are always up-to-date

export default async function SpecialistsPage(props: { searchParams: { q?: string; service?: string; category?: string } }) {
  const searchParams = await props.searchParams;
  const specialists = await getSpecialists(searchParams);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "My Lantern Specialists - Special Educators, Remedial Teachers & Psychologists",
    "description": "Directory of certified Special Educators, Remedial Teachers, and Child Psychologists at My Lantern in Wandoor, Kerala.",
    "numberOfItems": specialists.length,
    "itemListElement": specialists.map((s, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "item": {
        "@type": "Person",
        "name": s.name,
        "jobTitle": s.designation,
        "description": s.bio,
        "url": `https://www.mylantern.in/specialists/${s.id}`
      }
    }))
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        
        {/* Header */}
        <FadeIn className="mb-8 text-center max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl tracking-tight">Our Specialists</h1>
          <p className="mt-4 text-base text-slate-600 font-light leading-relaxed">
            Find the right expert for your child's unique needs. Our multidisciplinary team is here to guide you with warmth and professional insight.
          </p>
        </FadeIn>

        {/* Filters & Search */}
        <FadeIn delay={0.1} className="mb-8">
          <form className="relative max-w-3xl mx-auto group">
            <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
            </div>
            <Input 
              type="search" 
              name="q" 
              placeholder="Find a specialist by name, role, or expertise..." 
              defaultValue={searchParams.q}
              className="w-full pl-14 pr-6 py-6 bg-white border-2 border-slate-100 hover:border-slate-200 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 rounded-xl text-base shadow-[0_4px_20px_rgb(0,0,0,0.02)] transition-all duration-300 placeholder:text-slate-400"
            />
            {searchParams.category && <input type="hidden" name="category" value={searchParams.category} />}
          </form>

          <CategoryFilter />
        </FadeIn>

        {/* Listing */}
        {specialists.length === 0 ? (
          <FadeIn delay={0.2} className="text-center py-24 bg-white rounded-xl border border-slate-100 shadow-sm">
            <h3 className="text-lg font-medium text-slate-900">No specialists found</h3>
            <p className="text-sm text-slate-500 mt-2">Try adjusting your filters or search query.</p>
            <Link href="/specialists" className="mt-4 inline-flex items-center text-primary text-sm font-medium hover:text-primary/80">
              Clear filters <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </FadeIn>
        ) : (
          <FadeIn stagger delay={0.2} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {specialists.map((s) => (
              <FadeInItem key={s.id}>
                <Link href={`/specialists/${s.id}`} className="group block h-full">
                  <div className="h-full bg-white rounded-xl border border-slate-100 overflow-hidden transition-all duration-300 hover:shadow-[0_8px_30px_-10px_rgba(0,166,147,0.15)] hover:-translate-y-1 hover:border-primary/20 flex flex-col">
                    {/* Image container - using a more compact aspect ratio */}
                    <div className="relative aspect-[4/5] w-full max-h-[260px] sm:max-h-[320px] overflow-hidden bg-slate-50">
                      {s.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/api/specialists/${s.id}/image`} alt={s.name} className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                          <span className="text-4xl text-slate-300">{s.name.charAt(0)}</span>
                        </div>
                      )}
                      {/* Tags overlay */}
                      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-start justify-between gap-1.5 pointer-events-none">
                        <span className="inline-flex items-center rounded-md bg-[#00A693] text-white px-2.5 py-1 text-[10px] sm:text-[11px] font-bold shadow-md tracking-wide uppercase leading-tight max-w-full">
                          {s.category || s.designation}
                        </span>
                        {s.services && s.services.length > 0 && (
                          <div className="flex flex-wrap gap-1 justify-end ml-auto">
                            {s.services.slice(0, 1).map(srv => (
                              <span key={srv.id} className="inline-flex items-center rounded bg-white/95 backdrop-blur px-2 py-0.5 text-[10px] sm:text-[11px] font-medium text-slate-700 shadow-sm truncate max-w-[110px]">
                                {srv.name}
                              </span>
                            ))}
                            {s.services.length > 1 && (
                              <span className="inline-flex items-center rounded bg-white/95 backdrop-blur px-1.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-slate-500 shadow-sm">
                                +{s.services.length - 1}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Content */}
                    <div className="p-4 flex flex-col flex-grow">
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-primary transition-colors truncate">{s.name}</h3>
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center font-bold text-xs text-[#00A693] bg-[#00A693]/10 px-2 py-0.5 rounded tracking-wide uppercase">
                          {s.designation || s.category}
                        </span>
                      </div>
                      
                      <div className="mt-3 space-y-2 text-[12px] text-slate-600 flex-grow">
                        <div className="flex items-start gap-2">
                          <Award className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                          <span className="leading-relaxed line-clamp-2">{s.qualifications}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                          <span>{s.experience} Years Exp.</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Languages className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                          <span className="truncate">{s.languages}</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Footer CTA */}
                    <div className="p-4 pt-0 mt-auto border-t border-slate-50 space-y-3">
                      <div className="flex items-center justify-between text-[13px]">
                        <div>
                          <span className="font-semibold text-slate-900">₹{s.consultationFee}</span>
                          <span className="text-slate-400 font-medium"> / hr</span>
                        </div>
                        {s.advanceAmount > 0 && (
                          <div className="text-[11px] font-medium text-[#047857] bg-[#D1FAE5] px-2 py-0.5 rounded">
                            Advance: ₹{s.advanceAmount}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[13px] font-medium text-primary">
                        <span>Book Appt.</span>
                        <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </Link>
              </FadeInItem>
            ))}
          </FadeIn>
        )}
      </div>
    </div>
  );
}
