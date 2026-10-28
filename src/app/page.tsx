import { HomeClient } from "@/components/home/HomeClient";
import { prisma } from "@/lib/db";

export const revalidate = 60; // ISR for homepage

export default async function Home() {
  // Fetch active specialists for the homepage scrollable showcase
  const specialistsRaw = await prisma.specialist.findMany({
    where: { isActive: true },
    include: { services: true },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
  });

  // Strip massive Base64 strings to prevent client-side JSON serialization hang
  const specialists = specialistsRaw.map(s => ({
    ...s,
    imageUrl: s.imageUrl ? `/api/specialists/${s.id}/image` : null
  }));

  const postersRaw = await prisma.poster.findMany({
    where: { isActive: true },
    orderBy: { displayOrder: 'asc' },
  });
  
  const posters = postersRaw.map(p => ({
    ...p,
    imageUrl: p.imageUrl ? `/api/posters/${p.id}/image` : null
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    name: "My Lantern",
    image: "https://www.mylantern.in/logo.jpg",
    "@id": "https://www.mylantern.in",
    url: "https://www.mylantern.in",
    telephone: "+919061757373",
    address: {
      "@type": "PostalAddress",
      streetAddress: "My Lantern",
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
      "Speech Therapy",
      "Psychiatric Testing"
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
