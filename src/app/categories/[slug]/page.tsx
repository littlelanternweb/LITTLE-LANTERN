import { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getCategoriesCms, getCategoryBySlug } from "@/lib/cms";
import { getSpecialists } from "@/app/actions/specialists";
import { Button } from "@/components/ui/button";

export const revalidate = 60;

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: "Category Not Found | My Lantern",
    };
  }

  const keywords = category.seoKeywords
    ? category.seoKeywords.split(",").map((k) => k.trim()).filter(Boolean)
    : [];

  return {
    title: category.seoTitle || `${category.name} in Kerala | My Lantern`,
    description:
      category.seoDescription || category.shortDescription || category.description,
    keywords,
    alternates: {
      canonical: `https://www.mylantern.in/categories/${category.slug}`,
    },
    openGraph: {
      title: category.seoTitle || `${category.name} | My Lantern`,
      description:
        category.seoDescription || category.shortDescription || category.description,
      url: `https://www.mylantern.in/categories/${category.slug}`,
      siteName: "My Lantern",
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: category.seoTitle || `${category.name} | My Lantern`,
      description:
        category.seoDescription || category.shortDescription || category.description,
    },
  };
}

export default async function CategoryDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const [category, allCategories] = await Promise.all([
    getCategoryBySlug(slug),
    getCategoriesCms(),
  ]);

  if (!category) {
    notFound();
  }

  // Respect CMS custom redirect URL if configured
  if (category.redirectUrl && category.redirectUrl.trim()) {
    redirect(category.redirectUrl.trim());
  }

  // Fetch matching specialists by linked service slug or category keyword
  let matchedSpecialists = await getSpecialists({
    service: category.serviceSlug || category.slug,
  });

  if (matchedSpecialists.length === 0 && category.categoryFilter) {
    matchedSpecialists = await getSpecialists({
      category: category.categoryFilter,
    });
  }

  if (matchedSpecialists.length === 0) {
    matchedSpecialists = await getSpecialists({ q: category.name.split(" ")[0] });
  }

  const relatedCategories = allCategories
    .filter((c) => c.isActive && c.slug !== category.slug)
    .slice(0, 6);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: category.name,
        serviceType: category.name,
        description:
          category.seoDescription || category.description || category.shortDescription,
        url: `https://www.mylantern.in/categories/${category.slug}`,
        provider: {
          "@type": "MedicalClinic",
          name: "My Lantern Child & Family Consultation Centre",
          url: "https://www.mylantern.in",
          address: {
            "@type": "PostalAddress",
            streetAddress: "My Lantern Counselling Hub",
            addressLocality: "Wandoor",
            addressRegion: "Kerala",
            postalCode: "679328",
            addressCountry: "IN",
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://www.mylantern.in",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Categories",
            item: "https://www.mylantern.in/categories",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: category.name,
            item: `https://www.mylantern.in/categories/${category.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500"
        >
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link href="/categories" className="hover:text-primary transition-colors">
            Categories
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-800">{category.name}</span>
        </nav>

        {/* Hero / Overview Card */}
        <section className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 sm:p-10 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              My Lantern Care Category
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              {category.name}
            </h1>
            {category.shortDescription && (
              <p className="text-lg text-slate-700 font-medium leading-relaxed">
                {category.shortDescription}
              </p>
            )}
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {category.description}
            </p>

            <div className="pt-3 flex flex-wrap gap-3">
              <Button asChild className="bg-primary hover:bg-primary/90 text-white h-11 px-6">
                <Link href={`/specialists?service=${category.serviceSlug || category.slug}`}>
                  Book {category.name}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 px-6">
                <Link href="/specialists">Browse All Specialists</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50/80 border border-slate-100 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-primary">
              What to Expect
            </h2>
            <ul className="space-y-3">
              {(category.highlights && category.highlights.length > 0
                ? category.highlights
                : [
                    "Personalized initial intake and assessment",
                    "Dedicated specialist guidance and follow-up plan",
                    "Available In-Person at Wandoor & Online",
                  ]
              ).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Matching Specialists */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Specialists for {category.name}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Book an appointment directly with our verified team.
              </p>
            </div>
            <Link
              href="/specialists"
              className="text-sm font-semibold text-primary hover:underline flex items-center gap-1"
            >
              View All Specialists <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {matchedSpecialists.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center space-y-3">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-lg font-semibold text-slate-900">
                All specialists are available via our directory
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Our intake coordinator can match you with the right specialist for {category.name}.
              </p>
              <Button asChild className="bg-primary text-white">
                <Link href="/specialists">Open Specialist Directory</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {matchedSpecialists.map((s) => (
                <Link
                  key={s.id}
                  href={`/specialists/${s.id}`}
                  className="group bg-white rounded-xl border border-slate-100 overflow-hidden hover:shadow-md hover:border-primary/30 transition-all flex flex-col"
                >
                  <div className="relative aspect-[4/5] max-h-[240px] bg-slate-50 overflow-hidden">
                    {s.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.imageUrl}
                        alt={s.name}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-slate-300 bg-slate-100">
                        {s.name.charAt(0)}
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded-md bg-[#00A693] text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide shadow">
                      {s.category || s.designation}
                    </span>
                  </div>

                  <div className="p-4 flex flex-col flex-grow">
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {s.name}
                    </h3>
                    <p className="text-xs font-semibold text-primary uppercase mt-0.5 mb-3">
                      {s.designation || s.category}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mb-4">
                      <span className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 text-slate-400" />
                        {s.experience} yrs
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {s.consultationType}
                      </span>
                    </div>
                    <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-700">₹{s.consultationFee} / session</span>
                      <span className="text-primary flex items-center gap-1">
                        Book <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Related Categories */}
        {relatedCategories.length > 0 && (
          <section className="pt-4">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Explore Other Categories
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {relatedCategories.map((rel) => (
                <Link
                  key={rel.id}
                  href={rel.redirectUrl?.trim() || `/categories/${rel.slug}`}
                  className="px-4 py-2 rounded-full bg-white border border-slate-200 text-sm font-medium text-slate-700 hover:border-primary hover:text-primary transition-colors"
                >
                  {rel.name}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
