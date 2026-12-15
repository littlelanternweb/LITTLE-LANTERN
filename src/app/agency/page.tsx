import { Metadata } from "next";
import { getAgencyCms } from "@/lib/cms";
import { getActivePrograms } from "@/lib/programs";
import { WingPageView } from "@/components/cms/WingPageView";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getAgencyCms();
  const keywords = cms.seoKeywords
    ? cms.seoKeywords.split(",").map((k) => k.trim()).filter(Boolean)
    : [];

  return {
    title: cms.seoTitle,
    description: cms.seoDescription,
    keywords,
    alternates: {
      canonical: "https://www.mylantern.in/agency",
    },
    openGraph: {
      title: cms.seoTitle,
      description: cms.seoDescription,
      url: "https://www.mylantern.in/agency",
      siteName: "My Lantern",
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: cms.seoTitle,
      description: cms.seoDescription,
    },
  };
}

export default async function AgencyPage() {
  const [cms, programs] = await Promise.all([
    getAgencyCms(),
    agencyProgramsSafe(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        name: "My Lantern Agency",
        url: "https://www.mylantern.in/agency",
        description: cms.seoDescription,
        areaServed: "Kerala, India",
        parentOrganization: {
          "@type": "MedicalClinic",
          name: "My Lantern Child & Family Consultation Centre",
          url: "https://www.mylantern.in",
        },
        address: {
          "@type": "PostalAddress",
          streetAddress: "My Lantern Counselling Hub",
          addressLocality: "Wandoor",
          addressRegion: "Kerala",
          postalCode: "679328",
          addressCountry: "IN",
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
            name: "My Lantern Agency",
            item: "https://www.mylantern.in/agency",
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <WingPageView variant="agency" cms={cms} programs={programs} />
    </>
  );
}

async function agencyProgramsSafe() {
  try {
    return await getActivePrograms();
  } catch {
    return [];
  }
}
