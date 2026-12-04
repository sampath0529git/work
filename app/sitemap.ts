import type { MetadataRoute } from 'next';
import {
  BLOG_CATEGORIES,
  CALCULATORS,
  CATEGORIES,
  STATIC_ROUTES,
} from '@/data/routes';
import { BLOG_ARTICLES } from '@/data/blog/articles';
import { buildCanonicalUrl } from '@/lib/seo/metadata';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-02');

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.filter((r) => r.indexable).map(
    (route) => ({
      url: buildCanonicalUrl(route.url),
      lastModified,
      changeFrequency: route.url === '/' ? 'weekly' : 'monthly',
      priority: route.url === '/' ? 1.0 : route.url === '/calculators/' ? 0.9 : 0.6,
    }),
  );

  const categoryEntries: MetadataRoute.Sitemap = CATEGORIES.map((cat) => ({
    url: buildCanonicalUrl(cat.url),
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const calculatorEntries: MetadataRoute.Sitemap = CALCULATORS.map((calc) => ({
    url: buildCanonicalUrl(calc.url),
    lastModified,
    changeFrequency: 'monthly',
    priority: calc.popular ? 0.9 : 0.8,
  }));

  const blogCategoryEntries: MetadataRoute.Sitemap = BLOG_CATEGORIES.map((cat) => ({
    url: buildCanonicalUrl(cat.url),
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const blogArticleEntries: MetadataRoute.Sitemap = BLOG_ARTICLES.map((article) => ({
    url: buildCanonicalUrl(article.url),
    lastModified: new Date(article.lastReviewed),
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  return [
    ...staticEntries,
    ...categoryEntries,
    ...calculatorEntries,
    ...blogCategoryEntries,
    ...blogArticleEntries,
  ];
}
