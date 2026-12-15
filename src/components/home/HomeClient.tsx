"use client";

import { motion, useInView } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ArrowRight, MapPin, CheckCircle2, Clock, Star, Phone, ShieldCheck, Users, Heart, BookOpen, ChevronLeft, ChevronRight, GraduationCap, Building2 } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { CategoryItemCms, DEFAULT_CATEGORIES_CMS, DEFAULT_HERO_CMS, HeroCms } from "@/lib/cms";

// Reusable scroll-triggered section wrapper
function AnimatedSection({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Animation Variants
const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { // @ts-ignore
 duration: 0.6, ease: [0.22, 1, 0.36, 1] } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { // @ts-ignore
 staggerChildren: 0.12, delayChildren: 0.05 }
  }
};

import { PosterCarousel } from "./PosterCarousel";

export function HomeClient({
  specialists,
  posters,
  heroCms,
  categories,
}: {
  specialists: any[];
  posters?: any[];
  heroCms?: HeroCms;
  categories?: CategoryItemCms[];
}) {
  const hero = heroCms || DEFAULT_HERO_CMS;
  const activeCategories = (categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES_CMS)
    .filter((c) => c.isActive !== false)
    .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));

  const specialistScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (specialistScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = specialistScrollRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    const el = specialistScrollRef.current;
    if (el) {
      el.addEventListener("scroll", checkScroll, { passive: true });
      window.addEventListener("resize", checkScroll);
      return () => {
        el.removeEventListener("scroll", checkScroll);
        window.removeEventListener("resize", checkScroll);
      };
    }
  }, [specialists]);

  const scrollSpecialists = (direction: "left" | "right") => {
    if (specialistScrollRef.current) {
      const scrollAmount = 320;
      specialistScrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth"
      });
    }
  };

  return (
    <div className="bg-white text-slate-800 selection:bg-primary/20 selection:text-primary">
      
      {/* 1. HERO SECTION */}
      <section id="home" className="relative pt-24 pb-12 lg:pt-32 lg:pb-16 overflow-hidden">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-8 items-center">
            
            <motion.div 
              initial="hidden" animate="visible" variants={staggerContainer}
              className="max-w-xl"
            >
              <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[13px] font-medium mb-4">
                <ShieldCheck className="w-3.5 h-3.5" />
                {hero.badgeText}
              </motion.div>
              
              <motion.h1 variants={fadeUp} className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 mb-4 leading-[1.15]">
                {hero.headingPrefix} <span className="text-primary">{hero.headingHighlight}</span>
              </motion.h1>
              
              <motion.p variants={fadeUp} className="text-base text-slate-600 mb-6 leading-relaxed max-w-md">
                {hero.description}
              </motion.p>
              
              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-3">
                <motion.div whileHover={{ y: -2, boxShadow: "0 6px 16px rgba(0,166,147,0.2)" }} whileTap={{ scale: 0.98 }}>
                  <Button asChild className="w-full sm:w-auto bg-primary hover:bg-primary/95 text-white rounded-md h-11 px-6 text-sm font-medium shadow-[0_2px_8px_rgba(0,166,147,0.1)] transition-colors">
                    <Link href={hero.consultationHref || "/specialists"}>{hero.consultationLabel}</Link>
                  </Button>
                </motion.div>
                <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Button asChild variant="outline" className="w-full sm:w-auto rounded-md h-11 px-6 text-sm font-medium border-slate-200 hover:bg-slate-50 transition-colors">
                    <Link href={hero.facultyHref || "/careers"}>{hero.facultyLabel}</Link>
                  </Button>
                </motion.div>
              </motion.div>

              {(hero.showAcademyButton || hero.showAgencyButton) && (
                <motion.div variants={fadeUp} className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {hero.showAcademyButton && (
                    <Link
                      href={hero.academyHref || "/academy"}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 hover:border-primary px-4 py-3 transition-all shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                          <GraduationCap className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 group-hover:text-primary truncate transition-colors">
                            {hero.academyLabel}
                          </p>
                          <p className="text-[11px] font-medium text-emerald-800/80 truncate">
                            {hero.academyTag}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-primary shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  )}
                  {hero.showAgencyButton && (
                    <Link
                      href={hero.agencyHref || "/agency"}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-50 hover:border-amber-400 px-4 py-3 transition-all shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 group-hover:text-amber-800 truncate transition-colors">
                            {hero.agencyLabel}
                          </p>
                          <p className="text-[11px] font-medium text-amber-800/80 truncate">
                            {hero.agencyTag}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-amber-700 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  )}
                </motion.div>
              )}
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
              className={`relative lg:ml-auto w-full ${posters && posters.length > 0 ? '' : 'max-w-sm aspect-[5/4]'}`}
            >
              <div className="absolute inset-0 bg-secondary rounded-2xl -rotate-2 scale-105 origin-bottom-right transition-transform" />
              <div className="relative h-full w-full rounded-2xl overflow-hidden shadow-sm border border-slate-100 bg-slate-50">
                {posters && posters.length > 0 ? (
                  <PosterCarousel posters={posters} />
                ) : (
                  <Image 
                    src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=800&auto=format&fit=crop" 
                    alt="Therapist helping child" 
                    fill 
                    className="object-cover object-top"
                    priority
                  />
                )}
              </div>
              
              {/* Floating trust badge - conditionally hide if using posters, or keep it? The user said "replace the image in hero section showing truted care". Let's hide it if posters are present, or keep it. I'll hide it. */}
              {(!posters || posters.length === 0) && (
                <div className="absolute -bottom-4 -left-4 bg-white p-3 rounded-xl shadow-[0_4px_20px_rgb(0,0,0,0.06)] border border-slate-50 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Star className="w-5 h-5 fill-current" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">4.9/5</div>
                    <div className="text-xs text-slate-500 font-medium">Trusted Care</div>
                  </div>
                </div>
              )}
            </motion.div>
            
          </div>
        </div>
      </section>

      {/* 2. TRUST BANNER */}
      <section className="border-y border-slate-100 bg-slate-50/50 py-8">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <AnimatedSection className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 text-center sm:text-left">
            <div className="flex items-center gap-3 text-slate-600">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium">RCI-Approved<br/>Professionals</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Star className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium">Personalized<br/>Treatment</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium">Safe &<br/>Confidential</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium">Child-Centred<br/>Care</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <span className="text-sm font-medium">Evidence-Based<br/>Support</span>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* 3. SPECIALISTS SECTION */}
      <section id="specialists" className="py-16 bg-slate-50/50 border-t border-slate-100">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <AnimatedSection className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-8">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Meet our specialists</h2>
              <p className="mt-2 text-sm text-slate-600">
                Experienced Child Psychologists, certified Special Educators, and dedicated Remedial Teachers guiding your child's growth.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Left / Right scroll arrows */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollSpecialists("left")}
                  disabled={!canScrollLeft}
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-30 disabled:cursor-not-allowed shadow-sm transition-all"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSpecialists("right")}
                  disabled={!canScrollRight}
                  className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-30 disabled:cursor-not-allowed shadow-sm transition-all"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <Button asChild variant="outline" className="shrink-0 h-9 px-4 text-sm border-slate-200">
                <Link href="/specialists">View All</Link>
              </Button>
            </div>
          </AnimatedSection>

          <div 
            ref={specialistScrollRef}
            className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-6 px-6 lg:-mx-8 lg:px-8"
          >
            {specialists.map((spec, i) => (
              <motion.div
                key={spec.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.3, delay: Math.min(i * 0.05, 0.3), ease: "easeOut" }}
                className="w-[260px] sm:w-[280px] md:w-[295px] shrink-0 snap-start group bg-white border border-slate-100 rounded-xl overflow-hidden hover:shadow-[0_4px_16px_rgb(0,0,0,0.04)] hover:border-primary/20 transition-all duration-300 flex flex-col"
              >
                <div className="h-[200px] relative bg-slate-50 overflow-hidden">
                  {spec.imageUrl ? (
                    <Image src={spec.imageUrl} alt={spec.name} fill unoptimized className="object-cover object-top group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300 bg-gradient-to-br from-slate-50 to-slate-100">
                      <Users className="w-8 h-8" />
                    </div>
                  )}
                  {/* Category overlay */}
                  <div className="absolute top-3 left-3 right-3 z-10 flex items-start">
                    <span className="inline-flex items-center rounded-md bg-[#00A693] text-white px-2.5 py-1 text-[10px] sm:text-[11px] font-bold shadow-md tracking-wide uppercase leading-tight max-w-full">
                      {spec.category || spec.designation}
                    </span>
                  </div>
                </div>
                <div className="p-4 flex flex-col flex-grow">
                  <h3 className="text-base font-bold text-slate-900 mb-1 truncate">{spec.name}</h3>
                  <div className="inline-block bg-primary/10 text-primary text-[11px] font-bold px-2.5 py-0.5 rounded-md mb-4 self-start tracking-wider uppercase">
                    {spec.designation || spec.category}
                  </div>
                  
                  <div className="mt-auto flex flex-col pt-3 border-t border-slate-100 gap-2">
                    <div className="flex items-center justify-between">
                      <div className="text-[12px] text-slate-600 font-medium">₹{spec.consultationFee} / hr</div>
                      <Link 
                        href={`/specialists/${spec.id}`} 
                        className="text-[12px] font-bold text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                      >
                        Book <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                    {spec.advanceAmount > 0 && (
                      <div className="text-[10px] font-medium text-[#047857] bg-[#D1FAE5] px-2 py-0.5 rounded self-start">
                        Advance: ₹{spec.advanceAmount}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            
            {specialists.length === 0 && (
              <div className="w-full py-10 text-center text-sm text-slate-500 bg-white border border-slate-100 rounded-xl">
                Specialists directory is currently being updated.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. SERVICES & CATEGORIES SECTION */}
      <section id="services" className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <AnimatedSection className="max-w-2xl mb-10 text-center mx-auto">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{hero.categoriesHeading}</h2>
            <p className="mt-2 text-sm text-slate-500">{hero.categoriesSubheading}</p>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 max-w-5xl mx-auto">
            {activeCategories.map((cat, i) => {
              const targetHref = cat.redirectUrl?.trim() || `/categories/${cat.slug}`;
              return (
                <motion.div
                  key={cat.id || cat.slug || i}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: Math.min(i * 0.03, 0.35), ease: "easeOut" }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Link 
                    href={targetHref} 
                    className="group flex items-center justify-between bg-primary/10 border border-primary/30 rounded-xl px-5 py-4 transition-all duration-250 ease-out hover:shadow-[0_4px_20px_rgba(0,166,147,0.2)] hover:border-primary/50 hover:-translate-y-0.5 hover:bg-primary/20"
                  >
                    <span className="text-[15px] font-bold text-slate-800 group-hover:text-primary transition-colors">{cat.name}</span>
                    <ArrowRight className="w-5 h-5 text-primary transform transition-transform duration-250 ease-out group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <Button asChild variant="outline" className="rounded-md border-slate-200 hover:bg-slate-50">
              <Link href="/categories">
                Explore All Category Pages <ArrowRight className="w-4 h-4 ml-1.5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 5. ABOUT / APPROACH */}
      <section id="about" className="py-16 bg-white border-y border-slate-100">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="relative aspect-[5/4] max-w-md mx-auto lg:mx-0 w-full rounded-2xl overflow-hidden shadow-sm bg-slate-100"
            >
              <Image 
                src="https://images.unsplash.com/photo-1587654780291-39c9404d746b?q=80&w=800&auto=format&fit=crop" 
                alt="Child playing with wooden blocks" 
                fill 
                className="object-cover"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
            >
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl mb-4">Our approach to care</h2>
              <div className="space-y-4 text-sm sm:text-base text-slate-600">
                <p>
                  We provide a warm, welcoming space where children can feel entirely comfortable. Rather than focusing solely on challenges, we look at your child's unique strengths and build from there.
                </p>
                <p>
                  We work closely with parents to understand what's happening at home and school, creating practical, step-by-step plans that make a real difference in daily life.
                </p>
              </div>
              <ul className="mt-6 space-y-3">
                {['Practical, step-by-step guidance', 'Close partnership with parents', 'Comfortable, non-clinical environment', 'Focus on real-world results'].map((item, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: 10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: 0.2 + i * 0.05, ease: "easeOut" }}
                    className="flex items-center gap-3 text-sm font-medium text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                    <span>{item}</span>
                  </motion.li>
                ))}
              </ul>

              {/* Special Education & Remedial Support Highlight */}
              <div className="mt-8 pt-6 border-t border-slate-100 grid sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100 hover:border-primary/20 transition-all">
                  <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2 mb-1">
                    <BookOpen className="w-4 h-4 text-primary" />
                    Special Education
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Personalized learning plans (IEP) for neurodivergent learners, autism spectrum, ADHD, and developmental milestones.
                  </p>
                  <Link href="/categories/special-education" className="inline-flex items-center text-xs font-semibold text-primary hover:underline mt-2">
                    Special Educators <ArrowRight className="w-3 h-3 ml-1" />
                  </Link>
                </div>
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-100 hover:border-primary/20 transition-all">
                  <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2 mb-1">
                    <GraduationCap className="w-4 h-4 text-primary" />
                    Remedial Teaching
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Targeted one-on-one academic support to bridge foundational gaps in reading, writing, math, and school curriculum.
                  </p>
                  <Link href="/categories/remedial-education" className="inline-flex items-center text-xs font-semibold text-primary hover:underline mt-2">
                    Remedial Teachers <ArrowRight className="w-3 h-3 ml-1" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 6. LOCATION & CONTACT */}
      <section id="contact" className="py-16 bg-slate-50/50 border-t border-slate-100">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_4px_20px_rgb(0,0,0,0.02)] overflow-hidden">
            <div className="grid md:grid-cols-2">
              <div className="p-8 sm:p-10 flex flex-col justify-center">
                <h2 className="text-2xl font-bold text-slate-900 mb-6">Visit our centre</h2>
                
                <div className="space-y-6">
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-0.5">Location</h3>
                      <a 
                        href="https://maps.app.goo.gl/8APbA9sZBULQ66iP6?g_st=ac" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-[13px] text-slate-600 hover:text-primary transition-colors block"
                      >
                        My Lantern Counselling Hub<br/>Wandoor, Kerala 679328
                      </a>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-0.5">Contact</h3>
                      <p className="text-[13px] text-slate-600">Phone: 90617 57373<br/>WhatsApp: +91 90617 57373</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-0.5">Hours</h3>
                      <p className="text-[13px] text-slate-600">Mon - Sat: 9:00 AM - 6:00 PM<br/>Sunday: Closed</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-8 flex flex-wrap gap-3">
                  <Button asChild className="bg-primary hover:bg-primary/90 text-white rounded-md h-10 px-5 text-sm">
                    <a href="tel:+919061757373">Call Us</a>
                  </Button>
                  <Button asChild variant="outline" className="rounded-md border-slate-200 h-10 px-5 text-sm hover:bg-slate-50">
                    <a href="https://wa.me/919061757373" target="_blank" rel="noopener noreferrer">WhatsApp</a>
                  </Button>
                  <Button asChild variant="outline" className="rounded-md border-slate-200 h-10 px-5 text-sm hover:bg-slate-50 text-slate-700">
                    <a href="https://maps.app.goo.gl/8APbA9sZBULQ66iP6?g_st=ac" target="_blank" rel="noopener noreferrer">
                      Get Directions
                    </a>
                  </Button>
                </div>
              </div>
              <div className="bg-slate-100 min-h-[250px] md:min-h-full relative overflow-hidden">
                 <iframe 
                   src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3915.9329762142413!2d76.231608!3d11.196188!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3ba631001d786837%3A0xcabf1a3a02bd9e6a!2sMy%20Lantern%20Counselling%20hub!5e0!3m2!1sen!2sin!4v1730135000000!5m2!1sen!2sin" 
                   width="100%" 
                   height="100%" 
                   style={{ border: 0, position: 'absolute', inset: 0 }} 
                   allowFullScreen 
                   loading="lazy" 
                   referrerPolicy="no-referrer-when-downgrade"
                   title="My Lantern Location Map"
                 />
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
