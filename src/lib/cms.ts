import { prisma } from "@/lib/db";

export interface HeroCms {
  badgeText: string;
  headingPrefix: string;
  headingHighlight: string;
  description: string;
  consultationLabel: string;
  consultationHref: string;
  facultyLabel: string;
  facultyHref: string;
  showAcademyButton: boolean;
  academyLabel: string;
  academyTag: string;
  academyHref: string;
  showAgencyButton: boolean;
  agencyLabel: string;
  agencyTag: string;
  agencyHref: string;
  categoriesHeading: string;
  categoriesSubheading: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
}

export interface WingStatItem {
  label: string;
  value: string;
}

export interface WingOfferingCard {
  id: string;
  badge: string;
  title: string;
  meta: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface WingPageCms {
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  overviewHeading: string;
  overviewParagraph1: string;
  overviewParagraph2: string;
  highlights: string[];
  stats: WingStatItem[];
  offeringsHeading: string;
  offeringsSubheading: string;
  offerings: WingOfferingCard[];
  showLivePrograms?: boolean;
  showEnquiryForm?: boolean;
  enquiryHeading?: string;
  enquirySubheading?: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
}

export interface CategoryItemCms {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  highlights: string[];
  redirectUrl: string;
  serviceSlug: string;
  categoryFilter: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  displayOrder: number;
  isActive: boolean;
}

export interface SiteCmsData {
  hero: HeroCms;
  academy: WingPageCms;
  agency: WingPageCms;
  categories: CategoryItemCms[];
}

export const CMS_SETTING_KEYS = {
  HERO: "cms_hero",
  ACADEMY: "cms_academy",
  AGENCY: "cms_agency",
  CATEGORIES: "cms_categories",
} as const;

export const DEFAULT_HERO_CMS: HeroCms = {
  badgeText: "Child & Family Consultation Centre",
  headingPrefix: "Helping People grow with",
  headingHighlight: "confidence",
  description:
    "Expert guidance by certified Child Psychologists, Special Educators, and Remedial Teachers. A warm, supportive environment for individualized learning, therapy, and child development in Wandoor, Kerala.",
  consultationLabel: "Book Consultation",
  consultationHref: "/specialists",
  facultyLabel: "Become Our Faculty",
  facultyHref: "/careers",
  showAcademyButton: true,
  academyLabel: "My Lantern Academy",
  academyTag: "Training & Courses",
  academyHref: "/academy",
  showAgencyButton: true,
  agencyLabel: "My Lantern Agency",
  agencyTag: "School & Care Placement",
  agencyHref: "/agency",
  categoriesHeading: "Support designed around your child",
  categoriesSubheading: "Explore a specialized category or book a consultation directly",
  seoTitle: "My Lantern | Child Consultation, Remedial Teacher & Special Educator in Kerala",
  seoDescription:
    "Certified Child Psychologists, Remedial Teachers, and Special Educators at My Lantern Child & Family Consultation Centre in Wandoor, Kerala.",
  seoKeywords:
    "Remedial Teacher Kerala, Special Educator Kerala, Child Consultation Centre Wandoor, My Lantern Academy, My Lantern Agency",
};

export const DEFAULT_ACADEMY_CMS: WingPageCms = {
  heroBadge: "My Lantern Academy",
  heroTitle: "Empowering Educators, Psychologists &",
  heroHighlight: "Future Specialists",
  heroSubtitle:
    "Practical training programs, hands-on internships, remedial education certifications, and faculty development workshops built on real clinical and classroom experience in Kerala.",
  primaryCtaLabel: "Explore Live Programs",
  primaryCtaHref: "/programs",
  secondaryCtaLabel: "Apply as Faculty / Trainee",
  secondaryCtaHref: "/careers",
  overviewHeading: "Practical, Mentored Training Beyond Textbooks",
  overviewParagraph1:
    "My Lantern Academy equips aspiring special educators, remedial teachers, psychology graduates, and school faculty with evidence-based intervention frameworks and guided case observation.",
  overviewParagraph2:
    "Every cohort combines structured workshops, IEP planning drills, assessment walkthroughs, and mentorship from RCI-registered psychologists and senior educators at our Wandoor hub and online.",
  highlights: [
    "Hands-on Special Education & IEP preparation modules",
    "Structured Remedial Teaching methodologies for reading, writing & math",
    "Guided Child Psychology & Counselling internship tracks",
    "School teacher sensitization & classroom inclusion workshops",
    "Online and in-person flexible cohort schedules",
  ],
  stats: [
    { label: "Training Format", value: "Online & In-Person" },
    { label: "Practical Focus", value: "Case-Based Learning" },
    { label: "Mentorship", value: "RCI & Senior Faculty" },
    { label: "Certification", value: "Verified Completion" },
  ],
  offeringsHeading: "Academy Programs & Training Tracks",
  offeringsSubheading:
    "Choose a skill development track or enroll in an upcoming live workshop cohort.",
  offerings: [
    {
      id: "acad-special-ed",
      badge: "Certification Track",
      title: "Special Education & IEP Mastery",
      meta: "Educators & Caregivers",
      description:
        "Learn developmental screening, individualized education planning (IEP), sensory-friendly classroom strategies, and autism/ADHD instructional adaptations.",
      ctaLabel: "View Upcoming Cohorts",
      ctaHref: "/programs",
    },
    {
      id: "acad-remedial",
      badge: "Skill Intensive",
      title: "Remedial Teaching & Phonics Intervention",
      meta: "Teachers & Tutors",
      description:
        "Practical methods to assess learning gaps and build fluency in dyslexia, dysgraphia, dyscalculia, reading comprehension, and foundational numeracy.",
      ctaLabel: "View Upcoming Cohorts",
      ctaHref: "/programs",
    },
    {
      id: "acad-psych",
      badge: "Clinical Practice",
      title: "Child & Adolescent Counselling Internship",
      meta: "Psychology Students",
      description:
        "Supervised clinical exposure covering intake interviewing, behavioural observation, play-based engagement, and parent psychoeducation.",
      ctaLabel: "Apply Through Careers",
      ctaHref: "/careers",
    },
    {
      id: "acad-school",
      badge: "Campus Workshop",
      title: "School Faculty Sensitization & Inclusion",
      meta: "Schools & Colleges",
      description:
        "Custom campus training equipping classroom teachers to spot early learning red flags, manage classroom behaviour empathetically, and partner with parents.",
      ctaLabel: "Book Institutional Workshop",
      ctaHref: "/programs#institution-enquiry",
    },
  ],
  showLivePrograms: true,
  showEnquiryForm: false,
  seoTitle: "My Lantern Academy | Special Education, Remedial Teaching & Psychology Training in Kerala",
  seoDescription:
    "Join My Lantern Academy for practical training in Special Education, Remedial Teaching, Child Counselling internships, and school faculty development workshops in Kerala.",
  seoKeywords:
    "My Lantern Academy, Special Education Training Kerala, Remedial Teaching Course Kerala, Psychology Internship Malappuram, Teacher Training Wandoor",
};

export const DEFAULT_AGENCY_CMS: WingPageCms = {
  heroBadge: "My Lantern Agency",
  heroTitle: "Connecting Institutions & Families with",
  heroHighlight: "Trusted Specialists",
  heroSubtitle:
    "Dedicated placement and deployment of vetted Special Educators, Remedial Teachers, School Counsellors, and Allied Therapists for schools, NGOs, and home-based support across Kerala.",
  primaryCtaLabel: "Request Specialist Placement",
  primaryCtaHref: "#agency-enquiry",
  secondaryCtaLabel: "Join Our Specialist Network",
  secondaryCtaHref: "/careers",
  overviewHeading: "Structured Staffing & Inclusion Support You Can Rely On",
  overviewParagraph1:
    "Finding qualified special educators, remedial teachers, and counsellors is one of the biggest challenges for schools and families. My Lantern Agency bridges this gap with trained, mentored professionals.",
  overviewParagraph2:
    "Whether your institution needs an in-campus resource room setup, visiting psychological consultations, or ongoing student screening drives, our agency coordinates placement, supervision, and quality assurance.",
  highlights: [
    "Pre-vetted Special Educators, Remedial Teachers & Psychologists",
    "Full-time, part-time, and visiting campus deployment models",
    "Dedicated school resource room & IEP program setup",
    "Ongoing clinical supervision by senior My Lantern mentors",
    "Transparent institutional agreements & fast onboarding",
  ],
  stats: [
    { label: "Deployment Models", value: "On-Campus & Hybrid" },
    { label: "Specialists", value: "Vetted & Trained" },
    { label: "Supervision", value: "Clinical Oversight" },
    { label: "Coverage", value: "Schools & Families" },
  ],
  offeringsHeading: "Agency Staffing & Institutional Services",
  offeringsSubheading:
    "Tailored talent placement and clinical partnerships for educational institutions and families.",
  offerings: [
    {
      id: "agency-school-staff",
      badge: "Schools & Colleges",
      title: "Campus Counsellor & Educator Placement",
      meta: "Full-Time / Visiting",
      description:
        "Deploy qualified school counsellors, special educators, and remedial teachers to support student wellbeing, academic inclusion, and parent guidance on campus.",
      ctaLabel: "Request Placement",
      ctaHref: "#agency-enquiry",
    },
    {
      id: "agency-resource-room",
      badge: "Turnkey Setup",
      title: "School Inclusion & Resource Room Setup",
      meta: "End-to-End Consulting",
      description:
        "Establish a complete remedial and special education wing at your school, including screening tools, IEP workflows, staff orientation, and periodic audits.",
      ctaLabel: "Enquire for Your School",
      ctaHref: "#agency-enquiry",
    },
    {
      id: "agency-home-care",
      badge: "Family Support",
      title: "Home-Based Remedial & Shadow Support",
      meta: "1-on-1 Matched Care",
      description:
        "Connect with vetted shadow teachers, remedial educators, and behavioural support facilitators guided by a senior My Lantern case supervisor.",
      ctaLabel: "Browse Specialists",
      ctaHref: "/specialists",
    },
    {
      id: "agency-talent",
      badge: "For Professionals",
      title: "Join the My Lantern Agency Roster",
      meta: "Career Opportunities",
      description:
        "Are you a special educator, remedial teacher, psychologist, or therapist looking for meaningful school or centre placements across Kerala?",
      ctaLabel: "Apply Now",
      ctaHref: "/careers",
    },
  ],
  showLivePrograms: false,
  showEnquiryForm: true,
  enquiryHeading: "Request Staffing or Institutional Partnership",
  enquirySubheading:
    "Tell us your school, college, or organization requirements and our agency coordinator will respond within 24 hours.",
  seoTitle: "My Lantern Agency | Special Educator, Remedial Teacher & Counsellor Placement in Kerala",
  seoDescription:
    "Partner with My Lantern Agency for vetted Special Educators, Remedial Teachers, School Counsellors, and school inclusion resource room setups across Kerala.",
  seoKeywords:
    "My Lantern Agency, School Counsellor Placement Kerala, Hire Special Educator Kerala, Remedial Teacher Recruitment Malappuram, School Inclusion Consulting",
};

const SEED_CATEGORY_BASES: Array<{
  name: string;
  slug: string;
  shortDescription: string;
  categoryFilter?: string;
}> = [
  {
    name: "Child Counselling",
    slug: "child-counselling",
    shortDescription: "Gentle, age-appropriate emotional and behavioural guidance for children.",
  },
  {
    name: "Adolescent Counselling",
    slug: "adolescent-counselling",
    shortDescription: "Supportive mental health care for teens navigating academic stress, peer pressure, and identity.",
  },
  {
    name: "Parent Counselling",
    slug: "parent-counselling",
    shortDescription: "Practical parenting strategies to build calm communication and positive routines at home.",
  },
  {
    name: "Family Counselling",
    slug: "family-counselling",
    shortDescription: "Collaborative sessions helping families strengthen relationships and resolve conflicts.",
  },
  {
    name: "Behaviour Therapy",
    slug: "behaviour-therapy",
    shortDescription: "Structured behavioural interventions to encourage emotional regulation and adaptive habits.",
  },
  {
    name: "Psychological Assessment",
    slug: "psychological-assessment",
    shortDescription: "Standardized cognitive, emotional, and behavioural evaluations with clear actionable reports.",
  },
  {
    name: "Developmental Assessment",
    slug: "developmental-assessment",
    shortDescription: "Early milestone screening across speech, motor, social, and cognitive domains.",
  },
  {
    name: "Learning Assessment",
    slug: "learning-assessment",
    shortDescription: "Comprehensive academic screening for reading, writing, spelling, and numeracy difficulties.",
    categoryFilter: "Special Educator",
  },
  {
    name: "Special Education",
    slug: "special-education",
    shortDescription: "Individualized Education Plans (IEP) tailored for neurodivergent learners and diverse needs.",
    categoryFilter: "Special Educator",
  },
  {
    name: "Remedial Education",
    slug: "remedial-education",
    shortDescription: "Targeted one-on-one academic remediation in reading, phonics, writing, and mathematics.",
    categoryFilter: "Remedial Teacher",
  },
  {
    name: "Speech & Language Support",
    slug: "speech-language-support",
    shortDescription: "Evidence-based speech clarity, expressive language, and social communication therapy.",
    categoryFilter: "Speech & Language Therapist",
  },
  {
    name: "Occupational Therapy",
    slug: "occupational-therapy",
    shortDescription: "Fine motor, sensory integration, handwriting, and daily living independence support.",
    categoryFilter: "Occupational Therapist",
  },
  {
    name: "ABA Therapy",
    slug: "aba-therapy",
    shortDescription: "Applied Behaviour Analysis supporting skill acquisition, communication, and independence.",
    categoryFilter: "ABA Therapist",
  },
  {
    name: "Play Therapy",
    slug: "play-therapy",
    shortDescription: "Therapeutic play helping young children express feelings and build coping confidence.",
  },
  {
    name: "Social Skills Training",
    slug: "social-skills-training",
    shortDescription: "Guided peer interaction, conversation turn-taking, empathy, and group confidence.",
  },
  {
    name: "Life Skills Training",
    slug: "life-skills-training",
    shortDescription: "Practical executive functioning, organization, emotional awareness, and everyday independence.",
  },
  {
    name: "ADHD Support",
    slug: "adhd-support",
    shortDescription: "Focus, impulse regulation, classroom strategy, and study-routine support for ADHD.",
  },
  {
    name: "Autism Support",
    slug: "autism-support",
    shortDescription: "Neuro-affirming, family-centred communication, sensory, and learning support for autism.",
  },
  {
    name: "Learning Disability Support",
    slug: "learning-disability-support",
    shortDescription: "Dedicated guidance for dyslexia, dysgraphia, dyscalculia, and school accommodations.",
    categoryFilter: "Special Educator",
  },
  {
    name: "Career Counselling",
    slug: "career-counselling",
    shortDescription: "Aptitude-driven stream selection, career clarity, and future planning for students.",
    categoryFilter: "Career Counsellor",
  },
];

export const DEFAULT_CATEGORIES_CMS: CategoryItemCms[] = SEED_CATEGORY_BASES.map((base, idx) => ({
  id: `cat-${base.slug}`,
  name: base.name,
  slug: base.slug,
  shortDescription: base.shortDescription,
  description: `${base.shortDescription} At My Lantern Child & Family Consultation Centre in Wandoor, Kerala, our specialists partner closely with parents and schools to deliver individualized, compassionate, and measurable support.`,
  highlights: [
    "Personalized one-on-one initial intake and assessment",
    "Clear goal setting with regular parent progress reviews",
    "Available both In-Person at Wandoor and Online",
  ],
  redirectUrl: "",
  serviceSlug: base.slug,
  categoryFilter: base.categoryFilter || "",
  seoTitle: `${base.name} in Kerala | My Lantern Wandoor`,
  seoDescription: `${base.shortDescription} Book a session with certified specialists at My Lantern Child & Family Consultation Centre in Wandoor, Kerala.`,
  seoKeywords: `${base.name}, ${base.name} Kerala, ${base.name} Wandoor, Child Consultation Malappuram, My Lantern`,
  displayOrder: idx + 1,
  isActive: true,
}));

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(fallback)) {
      return (Array.isArray(parsed) ? parsed : fallback) as T;
    }
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export async function getHeroCms(): Promise<HeroCms> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: CMS_SETTING_KEYS.HERO } });
    return safeParseJson(row?.value, DEFAULT_HERO_CMS);
  } catch {
    return DEFAULT_HERO_CMS;
  }
}

export async function getAcademyCms(): Promise<WingPageCms> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: CMS_SETTING_KEYS.ACADEMY } });
    return safeParseJson(row?.value, DEFAULT_ACADEMY_CMS);
  } catch {
    return DEFAULT_ACADEMY_CMS;
  }
}

export async function getAgencyCms(): Promise<WingPageCms> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: CMS_SETTING_KEYS.AGENCY } });
    return safeParseJson(row?.value, DEFAULT_AGENCY_CMS);
  } catch {
    return DEFAULT_AGENCY_CMS;
  }
}

export async function getCategoriesCms(): Promise<CategoryItemCms[]> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: CMS_SETTING_KEYS.CATEGORIES } });
    const list = safeParseJson<CategoryItemCms[]>(row?.value, DEFAULT_CATEGORIES_CMS);
    return [...list].sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  } catch {
    return DEFAULT_CATEGORIES_CMS;
  }
}

export async function getAllCmsData(): Promise<SiteCmsData> {
  try {
    const rows = await prisma.setting.findMany({
      where: {
        key: {
          in: [
            CMS_SETTING_KEYS.HERO,
            CMS_SETTING_KEYS.ACADEMY,
            CMS_SETTING_KEYS.AGENCY,
            CMS_SETTING_KEYS.CATEGORIES,
          ],
        },
      },
    });
    const byKey = new Map(rows.map((r) => [r.key, r.value]));
    const categories = safeParseJson<CategoryItemCms[]>(
      byKey.get(CMS_SETTING_KEYS.CATEGORIES),
      DEFAULT_CATEGORIES_CMS
    ).sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));

    return {
      hero: safeParseJson(byKey.get(CMS_SETTING_KEYS.HERO), DEFAULT_HERO_CMS),
      academy: safeParseJson(byKey.get(CMS_SETTING_KEYS.ACADEMY), DEFAULT_ACADEMY_CMS),
      agency: safeParseJson(byKey.get(CMS_SETTING_KEYS.AGENCY), DEFAULT_AGENCY_CMS),
      categories,
    };
  } catch {
    return {
      hero: DEFAULT_HERO_CMS,
      academy: DEFAULT_ACADEMY_CMS,
      agency: DEFAULT_AGENCY_CMS,
      categories: DEFAULT_CATEGORIES_CMS,
    };
  }
}

export async function getCategoryBySlug(slug: string): Promise<CategoryItemCms | null> {
  const categories = await getCategoriesCms();
  const normalized = slug.trim().toLowerCase();
  return (
    categories.find(
      (c) => c.isActive && (c.slug.toLowerCase() === normalized || c.serviceSlug?.toLowerCase() === normalized)
    ) ?? null
  );
}

export function slugifyCategory(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
