import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Toaster } from "@/components/ui/sonner";
import { FloatingActions } from "@/components/layout/FloatingActions";

const inter = Inter({ 
  subsets: ["latin"],
  variable: "--font-inter", 
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.mylantern.in"),
  title: {
    default: "My Lantern | Child Consultation, Remedial Teacher & Special Educator in Kerala",
    template: "%s | My Lantern",
  },
  description: "Premier Child & Family Consultation Centre in Wandoor, Kerala. Expert support by certified Special Educators, Remedial Teachers, Child Psychologists, and Speech Therapists for learning disabilities, ADHD, autism & academic remediation.",
  keywords: [
    "Remedial Teacher", "Remedial Teacher in Kerala", "Remedial Teacher Wandoor", "Remedial Teaching", "Remedial Education",
    "Special Educator", "Special Educator in Kerala", "Special Educator Wandoor", "Special Education Teacher",
    "Special / Remedial Educator", "Learning Support Specialist", "Learning Disability Support",
    "Child & Family Consultation Centre", "Child Consultation Centre", "Child Psychology", 
    "Speech Therapy", "Child Counselling", "Psychometric Testing", 
    "Career Counselling", "Wandoor", "Kerala", "My Lantern"
  ],
  authors: [{ name: "My Lantern" }],
  creator: "My Lantern",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://www.mylantern.in",
    title: "My Lantern | Child Consultation, Remedial Teacher & Special Educator in Kerala",
    description: "Expert guidance by certified Child Psychologists, Special Educators, and Remedial Teachers in Wandoor, Kerala.",
    siteName: "My Lantern",
  },
  twitter: {
    card: "summary_large_image",
    title: "My Lantern | Child Consultation, Remedial Teacher & Special Educator in Kerala",
    description: "Expert guidance by certified Child Psychologists, Special Educators, and Remedial Teachers in Wandoor, Kerala.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.jpg", type: "image/jpeg" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full scroll-smooth ${inter.variable}`}>
      <body className={`${inter.className} min-h-full flex flex-col bg-background text-foreground antialiased`}>
        <Navbar />
        <FloatingActions />
        <main className="flex-grow w-full overflow-x-hidden">
          {children}
        </main>
        <Footer />
        <Toaster />
      </body>
    </html>
  );
}
