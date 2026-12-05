import type { MetadataRoute } from 'next';
import {
  BLOG_CATEGORIES,
  CALCULATORS,
  CATEGORIES,
  STATIC_ROUTES,
} from '@/data/routes';
import { BLOG_ARTICLES } from '@/data/blog/articles';
import { PROGRAMMATIC_SALARIES } from '@/lib/tax/config';
import {
  ANNUAL_TO_HOURLY_SALARIES,
  HOURLY_TO_ANNUAL_RATES,
  PART_TIME_DAYS,
  PART_TIME_FTE_SALARIES,
  formatRateSlug,
} from '@/lib/wage/config';
import { buildAbsoluteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-02');

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.filter((r) => r.indexable).map(
    (route) => ({
      url: buildAbsoluteUrl(route.url),
      lastModified,
      changeFrequency: route.url === '/' ? 'weekly' : 'monthly',
      priority: route.url === '/' ? 1.0 : route.url === '/calculators/' ? 0.9 : 0.6,
    }),
  );

  const categoryEntries: MetadataRoute.Sitemap = CATEGORIES.map((cat) => ({
    url: buildAbsoluteUrl(cat.url),
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const calculatorEntries: MetadataRoute.Sitemap = CALCULATORS.map((calc) => ({
    url: buildAbsoluteUrl(calc.url),
    lastModified,
    changeFrequency: 'monthly',
    priority: calc.popular ? 0.9 : 0.8,
  }));

  const salaryEntries: MetadataRoute.Sitemap = PROGRAMMATIC_SALARIES.map((salary) => ({
    url: buildAbsoluteUrl(`/take-home-pay-calculator/${salary}/`),
    lastModified: new Date('2026-04-06'),
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  const hourlyToAnnualEntries: MetadataRoute.Sitemap = HOURLY_TO_ANNUAL_RATES.map((rate) => ({
    url: buildAbsoluteUrl(`/hourly-wage-calculator/hourly-to-annual/${formatRateSlug(rate)}/`),
    lastModified: new Date('2026-04-06'),
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const annualToHourlyEntries: MetadataRoute.Sitemap = ANNUAL_TO_HOURLY_SALARIES.map(
    (salary) => ({
      url: buildAbsoluteUrl(`/hourly-wage-calculator/annual-to-hourly/${salary}/`),
      lastModified: new Date('2026-04-06'),
      changeFrequency: 'monthly',
      priority: 0.7,
    }),
  );

  const partTimeDayEntries: MetadataRoute.Sitemap = PART_TIME_FTE_SALARIES.flatMap((fte) =>
    PART_TIME_DAYS.map((days) => ({
      url: buildAbsoluteUrl(`/part-time-salary-calculator/${fte}/${days}/`),
      lastModified: new Date('2026-04-06'),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  );

  const blogCategoryEntries: MetadataRoute.Sitemap = BLOG_CATEGORIES.map((cat) => ({
    url: buildAbsoluteUrl(cat.url),
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const blogArticleEntries: MetadataRoute.Sitemap = BLOG_ARTICLES.map((article) => ({
    url: buildAbsoluteUrl(article.url),
    lastModified: new Date(article.lastReviewed),
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  return [
    ...staticEntries,
    ...categoryEntries,
    ...calculatorEntries,
    ...salaryEntries,
    ...hourlyToAnnualEntries,
    ...annualToHourlyEntries,
    ...partTimeDayEntries,
    ...blogCategoryEntries,
    ...blogArticleEntries,
  ];
}
