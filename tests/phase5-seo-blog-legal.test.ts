import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BLOG_CATEGORIES, CALCULATORS, CATEGORIES, SITE_CONFIG, getCalculatorById } from '@/data/routes';
import { BLOG_ARTICLES, getBlogArticlesByCategory } from '@/data/blog/articles';
import { PROGRAMMATIC_SALARIES } from '@/lib/tax/config';
import {
  ANNUAL_TO_HOURLY_SALARIES,
  HOURLY_TO_ANNUAL_RATES,
  PART_TIME_DAYS,
  PART_TIME_FTE_SALARIES,
} from '@/lib/wage/config';
import { buildArticleSchema } from '@/lib/seo/schema';
import { getPublicSiteEnv } from '@/lib/config/analytics';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';

const SINHALA_RANGE = /[\u0D80-\u0DFF]/;

describe('Phase 5: Blog, Legal Pages, Sitemap, Robots & Analytics Config', () => {
  it('covers all 5 blog categories with reviewed 2026/27 articles and zero slug collisions', () => {
    const categorySlugs = new Set(BLOG_CATEGORIES.map((c) => c.slug));
    const articleSlugs = new Set(BLOG_ARTICLES.map((a) => a.slug));

    for (const catSlug of categorySlugs) {
      expect(articleSlugs.has(catSlug), `Slug collision on ${catSlug}`).toBe(false);
      expect(
        getBlogArticlesByCategory(catSlug).length,
        `Blog category ${catSlug} must have at least 1 article`,
      ).toBeGreaterThanOrEqual(1);
    }

    for (const article of BLOG_ARTICLES) {
      expect(categorySlugs.has(article.categorySlug)).toBe(true);
      expect(article.sections.length).toBeGreaterThanOrEqual(2);
      expect(article.officialSources.length).toBeGreaterThanOrEqual(1);
      expect(article.relatedCalculatorIds.length).toBeGreaterThanOrEqual(1);

      for (const calcId of article.relatedCalculatorIds) {
        expect(getCalculatorById(calcId), `Invalid relatedCalculatorId ${calcId}`).toBeDefined();
      }
      for (const src of article.officialSources) {
        expect(src.url.startsWith('https://')).toBe(true);
      }
      expect(SINHALA_RANGE.test(JSON.stringify(article))).toBe(false);

      const schema = buildArticleSchema({
        headline: article.title,
        description: article.metaDescription,
        url: article.url,
        datePublished: article.publishedAt,
        dateModified: article.lastReviewed,
        articleSection: article.categorySlug,
      });
      expect(schema['@type']).toBe('Article');
      expect(schema.inLanguage).toBe('en-GB');
    }
  });

  it('has all required blog, legal, sitemap, robots, and not-found route files on disk', () => {
    const appDir = path.join(import.meta.dirname, '..', 'app');
    const requiredFiles = [
      'blog/page.tsx',
      'blog/[slug]/page.tsx',
      'about/page.tsx',
      'contact/page.tsx',
      'privacy-policy/page.tsx',
      'terms-and-conditions/page.tsx',
      'disclaimer/page.tsx',
      'sitemap.ts',
      'robots.ts',
      'not-found.tsx',
    ];

    for (const rel of requiredFiles) {
      expect(fs.existsSync(path.join(appDir, rel)), `Missing app/${rel}`).toBe(true);
    }
  });

  it('sitemap() includes all canonical pages and excludes query-string URLs', () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    // Expect home + directory + 5 legal + blog + 5 categories + 22 calcs + 28 take-home salary pages + 46 hourly-to-annual + 56 annual-to-hourly + 52 part-time fte/days + 5 blog cats + 6 articles
    const expectedMinimum =
      1 +
      1 +
      5 +
      1 +
      CATEGORIES.length +
      CALCULATORS.length +
      PROGRAMMATIC_SALARIES.length +
      HOURLY_TO_ANNUAL_RATES.length +
      ANNUAL_TO_HOURLY_SALARIES.length +
      PART_TIME_FTE_SALARIES.length * PART_TIME_DAYS.length +
      BLOG_CATEGORIES.length +
      BLOG_ARTICLES.length;
    expect(entries.length).toBe(expectedMinimum);

    for (const url of urls) {
      expect(url.startsWith(SITE_CONFIG.domain)).toBe(true);
      expect(url.includes('?')).toBe(false);
      expect(url.endsWith('/')).toBe(true);
    }

    expect(new Set(urls).size).toBe(urls.length);
  });

  it('robots() points to the canonical sitemap.xml and keeps analytics env-gated', () => {
    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toBe(`${SITE_CONFIG.domain}/sitemap.xml`);

    const env = getPublicSiteEnv();
    expect(env.ga4MeasurementId).toBeNull();
    expect(env.adsenseClientId).toBeNull();
  });
});
