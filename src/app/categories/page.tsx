import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight, FolderHeart } from "lucide-react";
import { getCategoriesCms, getHeroCms } from "@/lib/cms";
import { Button } from "@/components/ui/button";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Consultation Categories & Services | My Lantern, Kerala",
  description:
    "Explore child counselling, special education, remedial teaching, speech therapy, occupational therapy, ADHD, and autism support categories at My Lantern in Wandoor, Kerala.",
  alternates: {
    canonical: "https://www.mylantern.in/categories",
  },
  openGraph: {
    title: "Consultation Categories & Services | My Lantern, Kerala",
    description:
      "Browse all specialized child and family support categories at My Lantern in Wandoor, Kerala.",
    url: "https://www.mylantern.in/categories",
    siteName: "My Lantern",
    locale: "en_IN",
    type: "website",
  },
};

export default async function CategoriesDirectoryPage() {
  const [hero, categories] = await Promise.all([
    getHeroCms(),
    getCategoriesCms(),
  ]);

  const activeCategories = categories.filter((c) => c.isActive);

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs text-slate-500 mb-6"
        >
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-slate-800">Categories</span>
        </nav>

        <div className="max-w-2xl mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider mb-3">
            <FolderHeart className="w-3.5 h-3.5" />
            Specialized Care Categories
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            {hero.categoriesHeading}
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            {hero.categoriesSubheading}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeCategories.map((cat) => {
            const href = cat.redirectUrl?.trim() || `/categories/${cat.slug}`;
            return (
              <Link
                key={cat.id}
                href={href}
                className="group bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-md hover:border-primary/40 hover:-translate-y-0.5 transition-all flex flex-col justify-between"
              >
                <div>
                  <h2 className="text-lg font-bold text-slate-900 group-hover:text-primary transition-colors mb-2">
                    {cat.name}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {cat.shortDescription || cat.description}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-primary">
                  <span>View Specialists &amp; Details</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-14 bg-white rounded-2xl border border-slate-100 p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Not sure which category fits best?
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              View our full specialist directory or explore My Lantern Academy &amp; Agency.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild className="bg-primary hover:bg-primary/90 text-white">
              <Link href="/specialists">All Specialists</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/academy">Academy</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/agency">Agency</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
