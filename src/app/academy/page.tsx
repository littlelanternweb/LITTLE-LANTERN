import { Metadata } from "next";
import { getAcademyCms } from "@/lib/cms";
import { getActivePrograms } from "@/lib/programs";
import { WingPageView } from "@/components/cms/WingPageView";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getAcademyCms();
  const keywords = cms.seoKeywords
    ? cms.seoKeywords.split(",").map((k) => k.trim()).filter(Boolean)
    : [];

  return {
    title: cms.seoTitle,
    description: cms.seoDescription,
    keywords,
    alternates: {
      canonical: "https://www.mylantern.in/academy",
    },
    openGraph: {
      title: cms.seoTitle,
      description: cms.seoDescription,
      url: "https://www.mylantern.in/academy",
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

export default async function AcademyPage() {
  const [cms, programs] = await Promise.all([
    getAcademyCms(),
    cmsProgramsSafe(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        name: "My Lantern Academy",
        url: "https://www.mylantern.in/academy",
        description: cms.seoDescription,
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
            name: "My Lantern Academy",
            item: "https://www.mylantern.in/academy",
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
      <WingPageView variant="academy" cms={cms} programs={programs} />
    </>
  );
}

async function cmsProgramsSafe() {
  try {
    return await getActivePrograms();
  } catch {
    return [];
  }
}
