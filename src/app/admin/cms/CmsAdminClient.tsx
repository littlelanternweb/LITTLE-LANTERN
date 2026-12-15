"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Globe,
  GraduationCap,
  Building2,
  FolderKanban,
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Search,
  CheckCircle2,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CategoryItemCms,
  HeroCms,
  SiteCmsData,
  WingOfferingCard,
  WingPageCms,
  slugifyCategory,
} from "@/lib/cms";

type TabKey = "hero" | "academy" | "agency" | "categories";

function WingCmsEditor({
  title,
  subtitle,
  previewHref,
  value,
  onChange,
  onSave,
  saving,
}: {
  title: string;
  subtitle: string;
  previewHref: string;
  value: WingPageCms;
  onChange: (next: WingPageCms) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const updateField = <K extends keyof WingPageCms>(key: K, fieldVal: WingPageCms[K]) => {
    onChange({ ...value, [key]: fieldVal });
  };

  const updateHighlight = (index: number, text: string) => {
    const next = [...(value.highlights || [])];
    next[index] = text;
    updateField("highlights", next);
  };

  const addHighlight = () => {
    updateField("highlights", [...(value.highlights || []), ""]);
  };

  const removeHighlight = (index: number) => {
    updateField(
      "highlights",
      (value.highlights || []).filter((_, i) => i !== index)
    );
  };

  const updateStat = (index: number, field: "label" | "value", text: string) => {
    const next = [...(value.stats || [])];
    next[index] = { ...next[index], [field]: text };
    updateField("stats", next);
  };

  const addOffering = () => {
    const nextCard: WingOfferingCard = {
      id: `card-${Date.now()}`,
      badge: "Program",
      title: "New Program / Service",
      meta: "All Levels",
      description: "",
      ctaLabel: "Learn More",
      ctaHref: "/programs",
    };
    updateField("offerings", [...(value.offerings || []), nextCard]);
  };

  const updateOffering = (
    index: number,
    field: keyof WingOfferingCard,
    text: string
  ) => {
    const next = [...(value.offerings || [])];
    next[index] = { ...next[index], [field]: text };
    updateField("offerings", next);
  };

  const removeOffering = (index: number) => {
    updateField(
      "offerings",
      (value.offerings || []).filter((_, i) => i !== index)
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={previewHref} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-4 h-4 mr-1.5" />
              View Live Page
            </a>
          </Button>
          <Button
            onClick={onSave}
            disabled={saving}
            className="bg-[#047857] hover:bg-[#065F46] text-white"
          >
            {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Save className="w-4 h-4 mr-1.5" />}
            Save Changes
          </Button>
        </div>
      </div>

      {/* Hero Section */}
      <Card className="border-slate-100 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50">
          <CardTitle className="text-base font-bold text-slate-900">Hero Banner Content</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>Hero Badge</Label>
              <Input
                value={value.heroBadge}
                onChange={(e) => updateField("heroBadge", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Hero Heading Prefix</Label>
              <Input
                value={value.heroTitle}
                onChange={(e) => updateField("heroTitle", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Highlighted Word(s)</Label>
              <Input
                value={value.heroHighlight}
                onChange={(e) => updateField("heroHighlight", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Hero Subtitle / Intro</Label>
            <textarea
              rows={3}
              value={value.heroSubtitle}
              onChange={(e) => updateField("heroSubtitle", e.target.value)}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label>Primary CTA Label</Label>
              <Input
                value={value.primaryCtaLabel}
                onChange={(e) => updateField("primaryCtaLabel", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Primary CTA Link</Label>
              <Input
                value={value.primaryCtaHref}
                onChange={(e) => updateField("primaryCtaHref", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Secondary CTA Label</Label>
              <Input
                value={value.secondaryCtaLabel}
                onChange={(e) => updateField("secondaryCtaLabel", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Secondary CTA Link</Label>
              <Input
                value={value.secondaryCtaHref}
                onChange={(e) => updateField("secondaryCtaHref", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <Card className="border-slate-100 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50">
          <CardTitle className="text-base font-bold text-slate-900">Key Metrics Bar</CardTitle>
        </CardHeader>
        <CardContent className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(value.stats || []).map((stat, idx) => (
            <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <Input
                placeholder="Label"
                value={stat.label}
                onChange={(e) => updateStat(idx, "label", e.target.value)}
                className="bg-white h-8 text-xs"
              />
              <Input
                placeholder="Value"
                value={stat.value}
                onChange={(e) => updateStat(idx, "value", e.target.value)}
                className="bg-white h-9 font-semibold text-sm"
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Overview & Highlights */}
      <Card className="border-slate-100 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50">
          <CardTitle className="text-base font-bold text-slate-900">Overview &amp; Highlights</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label>Overview Section Heading</Label>
            <Input
              value={value.overviewHeading}
              onChange={(e) => updateField("overviewHeading", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Paragraph 1</Label>
              <textarea
                rows={4}
                value={value.overviewParagraph1}
                onChange={(e) => updateField("overviewParagraph1", e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Paragraph 2</Label>
              <textarea
                rows={4}
                value={value.overviewParagraph2}
                onChange={(e) => updateField("overviewParagraph2", e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <Label>Key Highlights (Bullet List)</Label>
              <Button type="button" variant="outline" size="sm" onClick={addHighlight}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Bullet
              </Button>
            </div>
            <div className="space-y-2">
              {(value.highlights || []).map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    value={item}
                    onChange={(e) => updateHighlight(idx, e.target.value)}
                    placeholder="Highlight point..."
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeHighlight(idx)}
                    className="text-red-500 hover:text-red-700 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Offerings Cards */}
      <Card className="border-slate-100 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">Featured Cards / Tracks</CardTitle>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addOffering}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Card
          </Button>
        </CardHeader>
        <CardContent className="p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Offerings Section Title</Label>
              <Input
                value={value.offeringsHeading}
                onChange={(e) => updateField("offeringsHeading", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Offerings Section Subtitle</Label>
              <Input
                value={value.offeringsSubheading}
                onChange={(e) => updateField("offeringsSubheading", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {(value.offerings || []).map((card, idx) => (
              <div key={card.id || idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Card #{idx + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeOffering(idx)}
                    className="text-red-500 hover:text-red-700 h-7 px-2"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Badge (e.g. Certification)"
                    value={card.badge}
                    onChange={(e) => updateOffering(idx, "badge", e.target.value)}
                    className="bg-white text-xs"
                  />
                  <Input
                    placeholder="Audience / Meta"
                    value={card.meta}
                    onChange={(e) => updateOffering(idx, "meta", e.target.value)}
                    className="bg-white text-xs"
                  />
                </div>
                <Input
                  placeholder="Card Title"
                  value={card.title}
                  onChange={(e) => updateOffering(idx, "title", e.target.value)}
                  className="bg-white font-semibold"
                />
                <textarea
                  rows={2}
                  placeholder="Card description..."
                  value={card.description}
                  onChange={(e) => updateOffering(idx, "description", e.target.value)}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Button Label"
                    value={card.ctaLabel}
                    onChange={(e) => updateOffering(idx, "ctaLabel", e.target.value)}
                    className="bg-white text-xs"
                  />
                  <Input
                    placeholder="Button URL (e.g. /programs)"
                    value={card.ctaHref}
                    onChange={(e) => updateOffering(idx, "ctaHref", e.target.value)}
                    className="bg-white text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Section Integrations */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={!!value.showLivePrograms}
                onChange={(e) => updateField("showLivePrograms", e.target.checked)}
                className="rounded border-slate-300"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Show Active Programs From Database</p>
                <p className="text-xs text-slate-500">Automatically lists active upcoming cohorts from Programs</p>
              </div>
            </label>
            <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
              <input
                type="checkbox"
                checked={!!value.showEnquiryForm}
                onChange={(e) => updateField("showEnquiryForm", e.target.checked)}
                className="rounded border-slate-300"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">Show Institution / Partner Enquiry Form</p>
                <p className="text-xs text-slate-500">Embeds live enquiry form synced to Programs &rarr; Enquiries</p>
              </div>
            </label>
          </div>

          {value.showEnquiryForm && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <Label>Enquiry Section Heading</Label>
                <Input
                  value={value.enquiryHeading || ""}
                  onChange={(e) => updateField("enquiryHeading", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Enquiry Section Subheading</Label>
                <Input
                  value={value.enquirySubheading || ""}
                  onChange={(e) => updateField("enquirySubheading", e.target.value)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* SEO Metadata */}
      <Card className="border-slate-100 shadow-sm rounded-2xl">
        <CardHeader className="border-b border-slate-100 bg-emerald-50/40">
          <CardTitle className="text-base font-bold text-emerald-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-700" />
            SEO Metadata Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label>SEO Page Title</Label>
            <Input
              value={value.seoTitle}
              onChange={(e) => updateField("seoTitle", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>SEO Meta Description</Label>
            <textarea
              rows={2}
              value={value.seoDescription}
              onChange={(e) => updateField("seoDescription", e.target.value)}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label>SEO Keywords (comma separated)</Label>
            <Input
              value={value.seoKeywords}
              onChange={(e) => updateField("seoKeywords", e.target.value)}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function CmsAdminClient({ initialData }: { initialData: SiteCmsData }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("hero");
  const [hero, setHero] = useState<HeroCms>(initialData.hero);
  const [academy, setAcademy] = useState<WingPageCms>(initialData.academy);
  const [agency, setAgency] = useState<WingPageCms>(initialData.agency);
  const [categories, setCategories] = useState<CategoryItemCms[]>(initialData.categories);
  const [savingSection, setSavingSection] = useState<string | null>(null);

  // Category Editor Modal State
  const [catSearch, setCatSearch] = useState("");
  const [editingCat, setEditingCat] = useState<CategoryItemCms | null>(null);
  const [isNewCat, setIsNewCat] = useState(false);

  const saveSection = async (section: TabKey, data: any) => {
    setSavingSection(section);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, data }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Failed to save CMS settings");
      }
      if (section === "categories" && Array.isArray(json.data)) {
        setCategories(json.data);
      }
      toast.success("CMS changes saved & published live!");
      router.refresh();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save CMS");
    } finally {
      setSavingSection(null);
    }
  };

  const openNewCategory = () => {
    setIsNewCat(true);
    setEditingCat({
      id: `cat-${Date.now()}`,
      name: "",
      slug: "",
      shortDescription: "",
      description: "",
      highlights: [
        "Personalized initial intake and assessment",
        "Structured support plan with parent progress reviews",
        "In-person at Wandoor & Online availability",
      ],
      redirectUrl: "",
      serviceSlug: "",
      categoryFilter: "",
      seoTitle: "",
      seoDescription: "",
      seoKeywords: "",
      displayOrder: categories.length + 1,
      isActive: true,
    });
  };

  const handleSaveCategoryModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat || !editingCat.name.trim()) {
      toast.error("Category name is required");
      return;
    }
    const cleanSlug = slugifyCategory(editingCat.slug || editingCat.name);
    const finalized: CategoryItemCms = {
      ...editingCat,
      slug: cleanSlug,
      serviceSlug: editingCat.serviceSlug?.trim() ? slugifyCategory(editingCat.serviceSlug) : cleanSlug,
      seoTitle: editingCat.seoTitle?.trim() || `${editingCat.name} in Kerala | My Lantern`,
      seoDescription:
        editingCat.seoDescription?.trim() || editingCat.shortDescription || editingCat.description,
    };

    const nextList = isNewCat
      ? [...categories, finalized]
      : categories.map((c) => (c.id === finalized.id ? finalized : c));

    setCategories(nextList);
    setEditingCat(null);
    saveSection("categories", nextList);
  };

  const moveCategory = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= categories.length) return;
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    const reordered = copy.map((c, i) => ({ ...c, displayOrder: i + 1 }));
    setCategories(reordered);
  };

  const deleteCategory = (id: string) => {
    if (!confirm("Delete this category card?")) return;
    const next = categories
      .filter((c) => c.id !== id)
      .map((c, i) => ({ ...c, displayOrder: i + 1 }));
    setCategories(next);
    saveSection("categories", next);
  };

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(catSearch.toLowerCase()) ||
      c.slug.toLowerCase().includes(catSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-medium text-slate-900">
          Website &amp; Page CMS
        </h1>
        <p className="text-slate-500 mt-1">
          Manage Homepage Hero buttons, Academy &amp; Agency pages, Category landing/redirect pages, and SEO metadata.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-100 shadow-sm w-fit">
        {[
          { key: "hero" as TabKey, label: "Hero & Home SEO", icon: Globe },
          { key: "academy" as TabKey, label: "Academy Page", icon: GraduationCap },
          { key: "agency" as TabKey, label: "Agency Page", icon: Building2 },
          { key: "categories" as TabKey, label: `Categories (${categories.length})`, icon: FolderKanban },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? "bg-[#047857] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HERO & HOME */}
      {activeTab === "hero" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Homepage Hero &amp; Wing Buttons</h2>
              <p className="text-sm text-slate-500">
                Configure hero headlines and mode buttons that navigate directly to Academy and Agency pages.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <a href="/" target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-4 h-4 mr-1.5" /> View Home
                </a>
              </Button>
              <Button
                onClick={() => saveSection("hero", hero)}
                disabled={savingSection === "hero"}
                className="bg-[#047857] hover:bg-[#065F46] text-white"
              >
                {savingSection === "hero" ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-1.5" />
                )}
                Save Hero &amp; Home
              </Button>
            </div>
          </div>

          <Card className="border-slate-100 shadow-sm rounded-2xl">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50">
              <CardTitle className="text-base font-bold text-slate-900">Hero Copy &amp; Primary Actions</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Top Badge</Label>
                  <Input
                    value={hero.badgeText}
                    onChange={(e) => setHero({ ...hero, badgeText: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Heading Prefix</Label>
                  <Input
                    value={hero.headingPrefix}
                    onChange={(e) => setHero({ ...hero, headingPrefix: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Heading Highlight Word</Label>
                  <Input
                    value={hero.headingHighlight}
                    onChange={(e) => setHero({ ...hero, headingHighlight: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Hero Description</Label>
                <textarea
                  rows={3}
                  value={hero.description}
                  onChange={(e) => setHero({ ...hero, description: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label>Primary CTA Label</Label>
                  <Input
                    value={hero.consultationLabel}
                    onChange={(e) => setHero({ ...hero, consultationLabel: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Primary CTA URL</Label>
                  <Input
                    value={hero.consultationHref}
                    onChange={(e) => setHero({ ...hero, consultationHref: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Faculty CTA Label</Label>
                  <Input
                    value={hero.facultyLabel}
                    onChange={(e) => setHero({ ...hero, facultyLabel: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Faculty CTA URL</Label>
                  <Input
                    value={hero.facultyHref}
                    onChange={(e) => setHero({ ...hero, facultyHref: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Academy & Agency Hero Mode Buttons */}
          <Card className="border-slate-100 shadow-sm rounded-2xl">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50">
              <CardTitle className="text-base font-bold text-slate-900">
                Hero Academy &amp; Agency Buttons (Navigate to Dedicated Pages)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-950 flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-emerald-700" /> Academy Hero Button
                  </span>
                  <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hero.showAcademyButton}
                      onChange={(e) => setHero({ ...hero, showAcademyButton: e.target.checked })}
                    />
                    Visible
                  </label>
                </div>
                <Input
                  placeholder="Button Title"
                  value={hero.academyLabel}
                  onChange={(e) => setHero({ ...hero, academyLabel: e.target.value })}
                  className="bg-white"
                />
                <Input
                  placeholder="Short Sub-label"
                  value={hero.academyTag}
                  onChange={(e) => setHero({ ...hero, academyTag: e.target.value })}
                  className="bg-white text-xs"
                />
                <Input
                  placeholder="Target URL (default: /academy)"
                  value={hero.academyHref}
                  onChange={(e) => setHero({ ...hero, academyHref: e.target.value })}
                  className="bg-white text-xs"
                />
              </div>

              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-950 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-amber-700" /> Agency Hero Button
                  </span>
                  <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hero.showAgencyButton}
                      onChange={(e) => setHero({ ...hero, showAgencyButton: e.target.checked })}
                    />
                    Visible
                  </label>
                </div>
                <Input
                  placeholder="Button Title"
                  value={hero.agencyLabel}
                  onChange={(e) => setHero({ ...hero, agencyLabel: e.target.value })}
                  className="bg-white"
                />
                <Input
                  placeholder="Short Sub-label"
                  value={hero.agencyTag}
                  onChange={(e) => setHero({ ...hero, agencyTag: e.target.value })}
                  className="bg-white text-xs"
                />
                <Input
                  placeholder="Target URL (default: /agency)"
                  value={hero.agencyHref}
                  onChange={(e) => setHero({ ...hero, agencyHref: e.target.value })}
                  className="bg-white text-xs"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-100 shadow-sm rounded-2xl">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50">
              <CardTitle className="text-base font-bold text-slate-900">
                Category Section Header &amp; Home SEO
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Category Section Title</Label>
                  <Input
                    value={hero.categoriesHeading}
                    onChange={(e) => setHero({ ...hero, categoriesHeading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Category Section Subtitle</Label>
                  <Input
                    value={hero.categoriesSubheading}
                    onChange={(e) => setHero({ ...hero, categoriesSubheading: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Homepage SEO Title</Label>
                <Input
                  value={hero.seoTitle}
                  onChange={(e) => setHero({ ...hero, seoTitle: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Homepage SEO Meta Description</Label>
                <textarea
                  rows={2}
                  value={hero.seoDescription}
                  onChange={(e) => setHero({ ...hero, seoDescription: e.target.value })}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Homepage SEO Keywords</Label>
                <Input
                  value={hero.seoKeywords}
                  onChange={(e) => setHero({ ...hero, seoKeywords: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: ACADEMY */}
      {activeTab === "academy" && (
        <WingCmsEditor
          title="My Lantern Academy CMS"
          subtitle="Manage Academy training courses, highlights, SEO tags, and live programs link."
          previewHref="/academy"
          value={academy}
          onChange={setAcademy}
          onSave={() => saveSection("academy", academy)}
          saving={savingSection === "academy"}
        />
      )}

      {/* TAB 3: AGENCY */}
      {activeTab === "agency" && (
        <WingCmsEditor
          title="My Lantern Agency CMS"
          subtitle="Manage Agency placement programs, institutional solutions, enquiry form, and SEO tags."
          previewHref="/agency"
          value={agency}
          onChange={setAgency}
          onSave={() => saveSection("agency", agency)}
          saving={savingSection === "agency"}
        />
      )}

      {/* TAB 4: CATEGORIES & REDIRECT PAGES */}
      {activeTab === "categories" && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Categories &amp; SEO Landing / Redirect Pages
              </h2>
              <p className="text-sm text-slate-500">
                Clicking a category on the homepage opens <code>/categories/&lt;slug&gt;</code> (or redirects to a custom URL if set).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={openNewCategory}>
                <Plus className="w-4 h-4 mr-1.5" /> Add Category
              </Button>
              <Button
                onClick={() => saveSection("categories", categories)}
                disabled={savingSection === "categories"}
                className="bg-[#047857] hover:bg-[#065F46] text-white"
              >
                {savingSection === "categories" ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-1.5" />
                )}
                Save Order &amp; Categories
              </Button>
            </div>
          </div>

          <Card className="border-slate-100 shadow-sm rounded-2xl overflow-hidden bg-white">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between gap-3">
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 w-full sm:max-w-sm">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search categories or slug..."
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  className="text-sm outline-none w-full"
                />
              </div>
              <Button asChild variant="outline" size="sm">
                <a href="/categories" target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-4 h-4 mr-1.5" /> View Categories Page
                </a>
              </Button>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredCategories.map((cat, idx) => (
                <div
                  key={cat.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/60"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono text-slate-400">#{idx + 1}</span>
                      <h3 className="font-semibold text-slate-900">{cat.name}</h3>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                          cat.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {cat.isActive ? "Active" : "Hidden"}
                      </span>
                      {cat.redirectUrl ? (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                          Redirects &rarr; {cat.redirectUrl}
                        </span>
                      ) : (
                        <a
                          href={`/categories/${cat.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline font-mono"
                        >
                          /categories/{cat.slug}
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">
                      {cat.shortDescription || cat.seoDescription}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === 0}
                      onClick={() => moveCategory(idx, -1)}
                      title="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === categories.length - 1}
                      onClick={() => moveCategory(idx, 1)}
                      title="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsNewCat(false);
                        setEditingCat({ ...cat });
                      }}
                    >
                      Edit &amp; SEO
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteCategory(cat.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Category Modal */}
      {editingCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">
                {isNewCat ? "Add New Category Page" : `Edit Category: ${editingCat.name}`}
              </h2>
              <button
                onClick={() => setEditingCat(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategoryModal} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Category Title *</Label>
                  <Input
                    required
                    value={editingCat.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setEditingCat((prev) =>
                        prev
                          ? {
                              ...prev,
                              name,
                              ...(isNewCat ? { slug: slugifyCategory(name) } : {}),
                            }
                          : null
                      );
                    }}
                    placeholder="Category name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>URL Slug (/categories/...)</Label>
                  <Input
                    value={editingCat.slug}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, slug: e.target.value })
                    }
                    placeholder="auto-generated-from-name"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Custom Redirect URL (Optional)</Label>
                  <Input
                    value={editingCat.redirectUrl}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, redirectUrl: e.target.value })
                    }
                    placeholder="Leave empty for /categories/[slug]"
                  />
                  <p className="text-[11px] text-slate-500">
                    If set (e.g. <code>/academy</code> or <code>/specialists</code>), clicking redirects there instead.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label>Specialist Category Match (Optional)</Label>
                  <Input
                    value={editingCat.categoryFilter}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, categoryFilter: e.target.value })
                    }
                    placeholder="Special Educator, Remedial Teacher..."
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Short Summary (shown on category cards)</Label>
                <Input
                  value={editingCat.shortDescription}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, shortDescription: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label>Category Page Full Description</Label>
                <textarea
                  rows={3}
                  value={editingCat.description}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, description: e.target.value })
                  }
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Key Highlights (one per line)</Label>
                <textarea
                  rows={3}
                  value={(editingCat.highlights || []).join("\n")}
                  onChange={(e) =>
                    setEditingCat({
                      ...editingCat,
                      highlights: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/70 space-y-3">
                <p className="text-xs font-bold uppercase text-emerald-900">SEO Settings for this Category</p>
                <div className="space-y-1.5">
                  <Label>SEO Title</Label>
                  <Input
                    value={editingCat.seoTitle}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, seoTitle: e.target.value })
                    }
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>SEO Meta Description</Label>
                  <textarea
                    rows={2}
                    value={editingCat.seoDescription}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, seoDescription: e.target.value })
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>SEO Keywords</Label>
                  <Input
                    value={editingCat.seoKeywords}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, seoKeywords: e.target.value })
                    }
                    className="bg-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={editingCat.isActive}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, isActive: e.target.checked })
                  }
                />
                Visible on Homepage &amp; Categories Directory
              </label>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditingCat(null)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-[#047857] hover:bg-[#065F46] text-white">
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                  Save Category
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
