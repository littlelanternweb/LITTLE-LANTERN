import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import {
  CMS_SETTING_KEYS,
  CategoryItemCms,
  getAllCmsData,
  slugifyCategory,
} from "@/lib/cms";

function isAuthorized(session: any): boolean {
  const role = session?.user?.role;
  return (
    !!session &&
    (role === "SUPER_ADMIN" ||
      role === "ADMIN" ||
      hasPermission(role, PERMISSIONS.SETTINGS_MANAGE))
  );
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await getAllCmsData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("[CMS_GET]", error);
    return NextResponse.json({ error: "Failed to load CMS data" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!isAuthorized(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const section = body.section as "hero" | "academy" | "agency" | "categories";
    const data = body.data;

    let settingKey = "";
    let payloadToStore: any = data;

    if (section === "hero") {
      settingKey = CMS_SETTING_KEYS.HERO;
    } else if (section === "academy") {
      settingKey = CMS_SETTING_KEYS.ACADEMY;
    } else if (section === "agency") {
      settingKey = CMS_SETTING_KEYS.AGENCY;
    } else if (section === "categories") {
      settingKey = CMS_SETTING_KEYS.CATEGORIES;
      const list = Array.isArray(data) ? data : [];
      const cleaned: CategoryItemCms[] = list.map((item: any, idx: number) => {
        const name = String(item.name || "Untitled Category").trim();
        const slug = slugifyCategory(String(item.slug || name)) || `category-${idx + 1}`;
        return {
          id: String(item.id || `cat-${slug}`),
          name,
          slug,
          shortDescription: String(item.shortDescription || "").trim(),
          description: String(item.description || "").trim(),
          highlights: Array.isArray(item.highlights)
            ? item.highlights.map((h: any) => String(h).trim()).filter(Boolean)
            : [],
          redirectUrl: String(item.redirectUrl || "").trim(),
          serviceSlug: slugifyCategory(String(item.serviceSlug || slug)) || slug,
          categoryFilter: String(item.categoryFilter || "").trim(),
          seoTitle: String(item.seoTitle || `${name} in Kerala | My Lantern`).trim(),
          seoDescription: String(item.seoDescription || item.shortDescription || "").trim(),
          seoKeywords: String(item.seoKeywords || name).trim(),
          displayOrder: Number(item.displayOrder) || idx + 1,
          isActive: item.isActive !== false,
        };
      });
      payloadToStore = cleaned;

      // Sync categories into Service table so Specialist assignment & service filters match CMS
      for (const cat of cleaned.filter((c) => c.isActive)) {
        const svcSlug = cat.serviceSlug || cat.slug;
        await prisma.service.upsert({
          where: { slug: svcSlug },
          update: {
            name: cat.name,
            description: cat.shortDescription || cat.description || cat.name,
          },
          create: {
            name: cat.name,
            slug: svcSlug,
            description: cat.shortDescription || cat.description || cat.name,
          },
        });
      }
    } else {
      return NextResponse.json({ error: "Invalid CMS section" }, { status: 400 });
    }

    await prisma.setting.upsert({
      where: { key: settingKey },
      update: { value: JSON.stringify(payloadToStore) },
      create: { key: settingKey, value: JSON.stringify(payloadToStore) },
    });

    revalidatePath("/");
    revalidatePath("/academy");
    revalidatePath("/agency");
    revalidatePath("/categories");
    revalidatePath("/categories/[slug]", "page");
    revalidatePath("/specialists");
    revalidatePath("/admin/specialists");
    revalidatePath("/admin/cms");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ success: true, section, data: payloadToStore });
  } catch (error: any) {
    console.error("[CMS_PUT]", error);
    return NextResponse.json(
      { error: error?.message || "Failed to save CMS settings" },
      { status: 500 }
    );
  }
}
