import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WingPageCms } from "@/lib/cms";
import { InstitutionEnquiryForm } from "@/components/programs/InstitutionEnquiryForm";

export interface LiveProgramSummary {
  id: string;
  title: string;
  category: string;
  mode: string;
  venue: string;
  startDate: string;
  fee: number;
  seatsLeft: number;
  imageUrl?: string | null;
}

export function WingPageView({
  variant,
  cms,
  programs = [],
}: {
  variant: "academy" | "agency";
  cms: WingPageCms;
  programs?: LiveProgramSummary[];
}) {
  const isAcademy = variant === "academy";
  const BadgeIcon = isAcademy ? GraduationCap : Building2;
  const siblingHref = isAcademy ? "/agency" : "/academy";
  const siblingLabel = isAcademy ? "Explore My Lantern Agency" : "Explore My Lantern Academy";

  return (
    <div className="min-h-screen bg-white text-slate-800 pt-24 pb-20">
      {/* Breadcrumb + Hero */}
      <section className="relative pt-6 pb-14 lg:pb-16 bg-gradient-to-b from-slate-50/90 to-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-500 mb-6"
          >
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-slate-800">{cms.heroBadge}</span>
          </nav>

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider mb-5">
              <BadgeIcon className="w-4 h-4" />
              {cms.heroBadge}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15] mb-5">
              {cms.heroTitle}{" "}
              <span className="text-primary">{cms.heroHighlight}</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8">
              {cms.heroSubtitle}
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3">
              <Button
                asChild
                className="bg-primary hover:bg-primary/95 text-white rounded-lg h-11 px-6 text-sm font-semibold shadow-sm"
              >
                <Link href={cms.primaryCtaHref || "/programs"}>
                  {cms.primaryCtaLabel}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="rounded-lg h-11 px-6 text-sm font-semibold border-slate-200 hover:bg-slate-50"
              >
                <Link href={cms.secondaryCtaHref || "/careers"}>
                  {cms.secondaryCtaLabel}
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="rounded-lg h-11 px-4 text-sm font-medium text-primary hover:bg-primary/5"
              >
                <Link href={siblingHref}>
                  {siblingLabel}
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Metrics Strip */}
          {cms.stats && cms.stats.length > 0 && (
            <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
              {cms.stats.map((stat, i) => (
                <div
                  key={i}
                  className="bg-white rounded-xl border border-slate-100 p-5 shadow-[0_4px_20px_rgb(0,0,0,0.03)]"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </p>
                  <p className="text-lg font-bold text-slate-900 mt-1">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Overview & Highlights */}
      <section className="py-16 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {cms.overviewHeading}
              </h2>
              <p className="text-slate-600 leading-relaxed">
                {cms.overviewParagraph1}
              </p>
              <p className="text-slate-600 leading-relaxed">
                {cms.overviewParagraph2}
              </p>
            </div>

            <div className="lg:col-span-6 bg-slate-50/80 border border-slate-100 rounded-2xl p-6 sm:p-8">
              <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4">
                Key Highlights
              </h3>
              <ul className="space-y-3.5">
                {(cms.highlights || []).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm sm:text-base text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Offerings Cards */}
      <section className="py-16 bg-slate-50/50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {cms.offeringsHeading}
            </h2>
            <p className="mt-2 text-slate-600">{cms.offeringsSubheading}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {(cms.offerings || []).map((card) => (
              <div
                key={card.id || card.title}
                className="bg-white rounded-2xl border border-slate-100 p-6 sm:p-7 shadow-[0_4px_20px_rgb(0,0,0,0.03)] hover:border-primary/30 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="inline-flex px-2.5 py-1 rounded-md bg-primary/10 text-primary text-xs font-bold uppercase tracking-wide">
                      {card.badge}
                    </span>
                    {card.meta && (
                      <span className="text-xs font-medium text-slate-500">
                        {card.meta}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    {card.description}
                  </p>
                </div>

                <div>
                  <Link
                    href={card.ctaHref || "/specialists"}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    {card.ctaLabel || "Learn More"}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Upcoming Programs (Optional, typically Academy) */}
      {cms.showLivePrograms && programs.length > 0 && (
        <section className="py-16 border-b border-slate-100">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary mb-2">
                  <Sparkles className="w-4 h-4" /> Open Enrollments
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  Upcoming Cohorts &amp; Workshops
                </h2>
              </div>
              <Button asChild variant="outline">
                <Link href="/programs">
                  All Programs <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              </Button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs.slice(0, 6).map((prog) => (
                <Link
                  key={prog.id}
                  href={`/programs/${prog.id}`}
                  className="group bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:border-primary/30 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded bg-primary/10 text-primary">
                        {prog.category}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {prog.mode}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors mb-2">
                      {prog.title}
                    </h3>
                    <div className="space-y-1 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-primary" />
                        {new Date(prog.startDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        {prog.venue}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
                    <span className="font-bold text-slate-900">
                      {prog.fee > 0 ? `₹${prog.fee}` : "Free"}
                    </span>
                    <span className="text-xs font-semibold text-primary flex items-center gap-1">
                      Book Seat <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Institutional / Agency Enquiry Section (Optional, typically Agency) */}
      {cms.showEnquiryForm && (
        <section id="agency-enquiry" className="py-16 bg-slate-50/70 border-b border-slate-100">
          <div className="max-w-4xl mx-auto px-6 lg:px-8">
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-10">
              <div className="mb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-3">
                  <Users className="w-3.5 h-3.5" /> Agency Partner Desk
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  {cms.enquiryHeading || "Request Staffing or Institutional Partnership"}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {cms.enquirySubheading ||
                    "Submit your requirements and our team will connect with you shortly."}
                </p>
              </div>
              <InstitutionEnquiryForm
                programs={programs.map((p) => ({ id: p.id, title: p.title }))}
                defaultProgramTitle={`${cms.heroBadge} Enquiry`}
              />
            </div>
          </div>
        </section>
      )}

      {/* Bottom Consultation & Cross-Wing CTA */}
      <section className="pt-14">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="bg-gradient-to-r from-[#064E3B] to-[#047857] rounded-3xl p-8 sm:p-12 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-bold mb-2">
                Looking for Child Consultation or Categories?
              </h2>
              <p className="text-emerald-100/90 text-sm sm:text-base">
                Browse our certified psychologists, special educators, remedial teachers, or explore specialized consultation categories.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                asChild
                className="bg-white text-[#064E3B] hover:bg-emerald-50 font-semibold h-11 px-6"
              >
                <Link href="/specialists">Book Consultation</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="border-emerald-300/60 bg-transparent text-white hover:bg-white/10 font-semibold h-11 px-6"
              >
                <Link href="/categories">Explore Categories</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
