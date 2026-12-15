import { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';
import { getCategoriesCms } from '@/lib/cms';

const baseUrl = 'https://www.mylantern.in';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Base static routes
  const routes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/academy`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/agency`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/categories`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/specialists`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/specialists?category=Special+Educator`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/specialists?category=Remedial+Teacher`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/programs`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/careers`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ];

  // Fetch active specialists and CMS categories for dynamic routes
  try {
    const [specialists, categories] = await Promise.all([
      prisma.specialist.findMany({
        where: { isActive: true },
        select: { id: true }
      }),
      getCategoriesCms(),
    ]);

    const categoryRoutes: MetadataRoute.Sitemap = categories
      .filter((c) => c.isActive && !c.redirectUrl?.trim())
      .map((c) => ({
        url: `${baseUrl}/categories/${c.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.85,
      }));

    const specialistRoutes: MetadataRoute.Sitemap = specialists.map((spec) => ({
      url: `${baseUrl}/specialists/${spec.id}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

    return [...routes, ...categoryRoutes, ...specialistRoutes];
  } catch (error) {
    console.error("Error generating sitemap:", error);
    return routes;
  }
}
