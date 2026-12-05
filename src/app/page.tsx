import { HomeClient } from "@/components/home/HomeClient";
import { prisma } from "@/lib/db";
import { Metadata } from "next";

export const revalidate = 60; // ISR for homepage

export const metadata: Metadata = {
  title: "My Lantern | Child Consultation, Remedial Teacher & Special Educator in Kerala",
  description: "Certified Child Psychologists, Remedial Teachers, and Special Educators at My Lantern Child & Family Consultation Centre in Wandoor, Kerala. Expert guidance for learning disabilities, ADHD, autism & academic remediation.",
  keywords: [
    "Remedial Teacher", "Remedial Teacher Kerala", "Remedial Teacher Wandoor", "Remedial Teaching",
    "Special Educator", "Special Educator Kerala", "Special Educator Wandoor", "Special Education Centre Kerala",
    "Child & Family Consultation Centre", "Child Psychology", "Speech Therapy", "Learning Support Specialist",
    "Learning Disability Support", "ADHD Special Educator", "Wandoor", "Kerala", "My Lantern"
  ],
  alternates: {
    canonical: "https://www.mylantern.in",
  },
  openGraph: {
    title: "My Lantern | Child Consultation, Remedial Teacher & Special Educator in Kerala",
    description: "Expert guidance by certified Child Psychologists, Remedial Teachers, and Special Educators at My Lantern in Wandoor, Kerala.",
    url: "https://www.mylantern.in",
    siteName: "My Lantern",
    locale: "en_IN",
    type: "website",
  },
};

export default async function Home() {
  // Fetch active specialists and posters without loading multi-MB Base64 image blobs
  const [specialistsRaw, specialistImageIds, postersRaw] = await Promise.all([
    prisma.specialist.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        designation: true,
        qualifications: true,
        experience: true,
        languages: true,
        bio: true,
        category: true,
        specialization: true,
        consultationType: true,
        consultationFee: true,
        isActive: true,
        advanceAmount: true,
        status: true,
        displayOrder: true,
        services: {
          select: { id: true, name: true, slug: true, description: true }
        },
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.specialist.findMany({
      where: { isActive: true, imageUrl: { not: null } },
      select: { id: true },
    }),
    prisma.poster.findMany({
      where: { isActive: true },
      select: {
        id: true,
        title: true,
        isActive: true,
        displayOrder: true,
        duration: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { displayOrder: 'asc' },
    }),
  ]);

  const hasSpecImage = new Set(specialistImageIds.map((s) => s.id));
  const specialists = specialistsRaw.map((s) => ({
    ...s,
    imageUrl: hasSpecImage.has(s.id) ? `/api/specialists/${s.id}/image` : null,
  }));

  const posters = postersRaw.map((p) => ({
    ...p,
    imageUrl: `/api/posters/${p.id}/image`,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MedicalClinic",
        "@id": "https://www.mylantern.in/#clinic",
        name: "My Lantern Child & Family Consultation Centre",
        alternateName: "My Lantern Counselling Hub",
        image: "https://www.mylantern.in/logo.jpg",
        url: "https://www.mylantern.in",
        telephone: "+919061757373",
        address: {
          "@type": "PostalAddress",
          streetAddress: "My Lantern Counselling Hub",
          addressLocality: "Wandoor",
          addressRegion: "Kerala",
          postalCode: "679328",
          addressCountry: "IN"
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: 11.196188,
          longitude: 76.234188
        },
        hasMap: "https://maps.app.goo.gl/8APbA9sZBULQ66iP6?g_st=ac",
        medicalSpecialty: [
          "Child Psychology",
          "Special Education",
          "Remedial Teaching",
          "Speech Therapy",
          "Psychometric Testing",
          "Behavioral Therapy",
          "Learning Support"
        ],
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Child Development & Education Services",
          itemListElement: [
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Special Education",
                description: "Individualized educational intervention and support for children with learning disabilities, ADHD, autism, and developmental delays by certified Special Educators."
              }
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Remedial Teaching & Academic Support",
                description: "Targeted one-on-one remedial teaching to bridge academic learning gaps in reading, writing, mathematics, and foundational concepts."
              }
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Child & Adolescent Counselling",
                description: "Professional psychological counselling and emotional support for children and teenagers."
              }
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Speech & Language Therapy",
                description: "Clinical articulation, communication, and language development therapy."
              }
            }
          ]
        }
      },
      {
        "@type": "FAQPage",
        "@id": "https://www.mylantern.in/#faq",
        mainEntity: [
          {
            "@type": "Question",
            name: "What does a Special Educator at My Lantern do?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "A certified Special Educator at My Lantern designs individualized learning strategies (IEPs) tailored to children with autism spectrum conditions, ADHD, dyslexia, dyscalculia, and developmental delays, helping them build academic confidence and life skills."
            }
          },
          {
            "@type": "Question",
            name: "How does a Remedial Teacher help children with academic challenges?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Our Remedial Teachers provide structured, one-on-one academic remediation to strengthen foundational concepts in reading, writing, science, and math, empowering students to overcome school difficulties at their own pace."
            }
          },
          {
            "@type": "Question",
            name: "How can I book a consultation with a Special Educator or Remedial Teacher in Kerala?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "You can easily book an in-person consultation at our centre in Wandoor, Kerala, or an online session by visiting our Specialists directory at https://www.mylantern.in/specialists or calling +91 90617 57373."
            }
          }
        ]
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClient specialists={specialists} posters={posters} />
    </>
  );
}
