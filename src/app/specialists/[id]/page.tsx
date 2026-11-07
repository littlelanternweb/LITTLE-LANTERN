import { getSpecialistById } from "@/app/actions/specialists";
import { notFound } from "next/navigation";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { Award, Clock, Languages, MapPin, GraduationCap } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Metadata } from "next";

export const revalidate = 60;

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const params = await props.params;
  const specialist = await getSpecialistById(params.id);
  if (!specialist) return { title: "Specialist Not Found | My Lantern" };

  const isRemedial = specialist.designation?.toLowerCase().includes("remedial") || specialist.category?.toLowerCase().includes("remedial");
  const isSpecialEducator = specialist.designation?.toLowerCase().includes("special educator") || specialist.category?.toLowerCase().includes("special educator");

  let pageTitle = `${specialist.name} - ${specialist.designation} | My Lantern, Kerala`;
  let pageDesc = `Book a consultation with ${specialist.name}, ${specialist.designation} at My Lantern Child & Family Consultation Centre in Wandoor, Kerala. Expertise: ${specialist.specialization}.`;
  let keywords = [specialist.name, specialist.designation, specialist.category, "Wandoor", "Kerala", "My Lantern"];

  if (isRemedial) {
    pageTitle = `${specialist.name} | Certified Remedial Teacher in Kerala - My Lantern`;
    pageDesc = `Book a consultation with ${specialist.name}, qualified Remedial Teacher at My Lantern in Wandoor, Kerala. Specializing in ${specialist.specialization}, individualized remedial education, and foundational academic support.`;
    keywords = [
      specialist.name, "Remedial Teacher", "Remedial Teacher Kerala", "Remedial Teacher Wandoor",
      "Remedial Teaching", "Remedial Education", "Academic Support", "Learning Disability Support",
      specialist.category, "Wandoor", "Kerala", "My Lantern"
    ];
  } else if (isSpecialEducator) {
    pageTitle = `${specialist.name} | Certified Special Educator in Kerala - My Lantern`;
    pageDesc = `Book a consultation with ${specialist.name}, certified Special Educator at My Lantern in Wandoor, Kerala. Expert support for ${specialist.specialization}, ADHD, autism, dyslexia & neurodivergent learners.`;
    keywords = [
      specialist.name, "Special Educator", "Special Educator Kerala", "Special Educator Wandoor",
      "Special Education Teacher", "Learning Support Specialist", "ADHD Special Educator", "Autism Support",
      specialist.category, "Wandoor", "Kerala", "My Lantern"
    ];
  }

  return {
    title: pageTitle,
    description: pageDesc,
    keywords,
    alternates: {
      canonical: `https://www.mylantern.in/specialists/${specialist.id}`,
    },
    openGraph: {
      title: pageTitle,
      description: pageDesc,
      url: `https://www.mylantern.in/specialists/${specialist.id}`,
      siteName: "My Lantern",
      locale: "en_IN",
      images: specialist.imageUrl ? [{ url: `https://www.mylantern.in/api/specialists/${specialist.id}/image` }] : [],
    }
  };
}

export default async function SpecialistProfilePage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const specialist = await getSpecialistById(params.id);

  if (!specialist) {
    notFound();
  }

  const isRemedial = specialist.designation?.toLowerCase().includes("remedial") || specialist.category?.toLowerCase().includes("remedial");
  const isSpecialEducator = specialist.designation?.toLowerCase().includes("special educator") || specialist.category?.toLowerCase().includes("special educator");

  const schemaType = isRemedial || isSpecialEducator ? "Person" : "Physician";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": schemaType,
        "@id": `https://www.mylantern.in/specialists/${specialist.id}#profile`,
        "name": specialist.name,
        "jobTitle": specialist.designation,
        "description": specialist.bio,
        "image": specialist.imageUrl ? `https://www.mylantern.in/api/specialists/${specialist.id}/image` : "https://www.mylantern.in/logo.jpg",
        "url": `https://www.mylantern.in/specialists/${specialist.id}`,
        ...(isRemedial || isSpecialEducator ? {
          "hasOccupation": {
            "@type": "Occupation",
            "name": specialist.designation,
            "description": specialist.specialization || specialist.bio
          },
          "knowsAbout": [
            "Special Education",
            "Remedial Teaching",
            "Individualized Learning Support",
            "Learning Disabilities",
            "ADHD & Autism Support",
            specialist.specialization
          ]
        } : {
          "medicalSpecialty": specialist.category
        }),
        "worksFor": {
          "@type": "MedicalClinic",
          "name": "My Lantern Child & Family Consultation Centre",
          "url": "https://www.mylantern.in",
          "telephone": "+919061757373",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Wandoor",
            "addressRegion": "Kerala",
            "postalCode": "679328",
            "addressCountry": "IN"
          }
        }
      },
      {
        "@type": "BreadcrumbList",
        "@id": `https://www.mylantern.in/specialists/${specialist.id}#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://www.mylantern.in"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Specialists",
            "item": "https://www.mylantern.in/specialists"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": `${specialist.name} (${specialist.designation})`,
            "item": `https://www.mylantern.in/specialists/${specialist.id}`
          }
        ]
      }
    ]
  };

  return (
    <div className="min-h-screen bg-[#FCFBF9] pt-32 pb-32">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        
        {/* Breadcrumb */}
        <div className="mb-10 text-[13px] font-medium text-[#A8A29E] flex items-center gap-3">
          <Link href="/" className="hover:text-[#1C1917] transition-colors">Home</Link>
          <span>/</span>
          <Link href="/specialists" className="hover:text-[#1C1917] transition-colors">Specialists</Link>
          <span>/</span>
          <span className="text-[#1C1917] font-semibold">{specialist.name} ({specialist.designation || specialist.category})</span>
        </div>

        {/* Row 1: Specialist profile info + sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 mb-12">
          
          {/* Main Info Column */}
          <div className="lg:col-span-8 space-y-10">
            
            {/* Header Profile */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#F5F5F4] shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col sm:flex-row gap-10 items-start">
              <div className="relative h-32 w-32 sm:h-48 sm:w-48 rounded-2xl bg-[#FCFBF9] flex-shrink-0 flex items-center justify-center overflow-hidden border border-[#E7E5E4] shadow-inner">
                {specialist.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/specialists/${specialist.id}/image`} alt={specialist.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-6xl font-display font-medium text-[#D6D3D1]">{specialist.name.charAt(0)}</span>
                )}
              </div>
              <div className="flex-1 pt-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00A693]/10 text-[#00A693] text-xs font-bold tracking-wider uppercase mb-3">
                  {specialist.category || specialist.designation}
                </div>
                <h1 className="text-4xl sm:text-5xl font-display font-medium text-[#1C1917] tracking-tight">{specialist.name}</h1>
                <p className="text-xl sm:text-2xl text-[#9A3412] font-semibold mt-2">{specialist.designation || specialist.category}</p>
                
                <div className="flex flex-wrap gap-2 mt-6">
                  {specialist.services.map(srv => (
                    <span key={srv.id} className="inline-flex items-center rounded-lg bg-[#FCFBF9] border border-[#E7E5E4] px-3.5 py-1.5 text-xs font-medium text-[#57534E]">
                      {srv.name}
                    </span>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap gap-6 text-[15px] text-[#78716C]">
                  <div className="flex items-center gap-3">
                    <Award className="w-5 h-5 text-[#D6D3D1]" />
                    <span>{specialist.experience} Years Experience</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Languages className="w-5 h-5 text-[#D6D3D1]" />
                    <span>{specialist.languages}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* About & Bio */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 border border-[#F5F5F4] shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <h2 className="text-2xl font-display font-medium text-[#1C1917] mb-6">About {specialist.name.split(' ')[0]} • <span className="text-[#9A3412] font-normal text-xl">{specialist.designation}</span></h2>
              <div className="prose prose-stone max-w-none">
                <p className="text-[#57534E] text-lg leading-relaxed font-light">{specialist.bio}</p>
              </div>

              <div className="mt-12 pt-10 border-t border-[#F5F5F4]">
                <h3 className="text-xl font-display font-medium text-[#1C1917] mb-5 flex items-center gap-3">
                  <GraduationCap className="w-6 h-6 text-[#9A3412]" />
                  Qualifications
                </h3>
                <p className="text-[#57534E] text-[17px] font-light leading-relaxed">{specialist.qualifications}</p>
              </div>
            </div>

          </div>

          {/* Right sidebar: help card */}
          <div className="lg:col-span-4">
            <div className="sticky top-32 bg-[#FCFBF9] border border-[#F5F5F4] rounded-2xl p-8 text-[15px] text-[#78716C] shadow-sm">
              <h4 className="font-display text-xl font-medium text-[#1C1917] mb-3">Need help booking?</h4>
              <p className="font-light leading-relaxed">If you face any issues while booking, please contact our support desk.</p>
              <div className="mt-6 pt-6 border-t border-[#E7E5E4] space-y-2">
                <p className="font-medium text-[#292524] flex items-center gap-2">
                  <span className="text-[#9A3412]">+91 90617 57373</span>
                </p>
                <p className="font-medium text-[#292524]">littlelanternweb@gmail.com</p>
              </div>
            </div>
          </div>

        </div>

        {/* Row 2: Full-width Booking Widget */}
        <div className="bg-white rounded-3xl border border-[#F5F5F4] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
          <div className="px-8 pt-8 pb-2 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-slate-900">Book a Consultation</h2>
              <p className="text-slate-500 text-sm mt-1">with <span className="font-semibold text-slate-800">{specialist.name}</span> • <span className="text-[#00A693] font-medium">{specialist.designation}</span></p>
            </div>
            <div className="flex items-center gap-3">
              {specialist.advanceAmount > 0 && (
                <span className="text-[#047857] bg-[#D1FAE5] px-4 py-2 rounded-xl text-sm font-medium">
                  Advance: ₹{specialist.advanceAmount}
                </span>
              )}
              <span className="text-primary bg-primary/10 px-4 py-2 rounded-xl text-base font-semibold">Total Fee: ₹{specialist.consultationFee}</span>
            </div>
          </div>
          <div className="p-8">
            <BookingWidget specialistId={specialist.id} fee={specialist.consultationFee} advanceAmount={specialist.advanceAmount} />
          </div>
        </div>

      </div>
    </div>
  );
}
