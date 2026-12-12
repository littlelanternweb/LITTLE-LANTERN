import { Metadata } from "next";
import { getActivePrograms } from "@/lib/programs";
import { ProgramsClient } from "@/components/programs/ProgramsClient";

export const metadata: Metadata = {
  title: "Programs, Workshops & Camps | My Lantern, Kerala",
  description:
    "Explore and book child development camps, remedial learning workshops, social skills groups, and parent guidance programs at My Lantern in Wandoor, Kerala.",
  keywords: [
    "My Lantern Programs",
    "Child Development Workshops Kerala",
    "Remedial Learning Camp Wandoor",
    "Parenting Workshop Kerala",
    "Social Skills Group Therapy",
  ],
};

export const dynamic = "force-dynamic";

export default async function ProgramsPage() {
  const programs = await getActivePrograms();

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider mb-3">
            Programs & Workshops
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Upcoming Programs &amp; Camps
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Join structured workshops, skill-building camps, and parent sessions led by our psychologists, special educators, and therapists.
          </p>
          <div className="mt-5">
            <a
              href="#institution-enquiry"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              Representing a School or Institution? Submit a Group Program Enquiry ↓
            </a>
          </div>
        </div>

        <ProgramsClient initialPrograms={programs} />
      </div>
    </div>
  );
}
