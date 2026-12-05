import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BLOG_CATEGORIES,
  CALCULATORS,
  CATEGORIES,
  STATIC_ROUTES,
} from '@/data/routes';
import { BLOG_ARTICLES } from '@/data/blog/articles';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import { PROGRAMMATIC_SALARIES } from '@/lib/tax/config';
import {
  ANNUAL_TO_HOURLY_SALARIES,
  HOURLY_TO_ANNUAL_RATES,
  PART_TIME_DAYS,
  PART_TIME_FTE_SALARIES,
  formatRateSlug,
} from '@/lib/wage/config';
import sitemap from '@/app/sitemap';

const SINHALA_RANGE = /[\u0D80-\u0DFF]/;

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out;
}

describe('Phase 7: End-to-End Internal Links, Metadata & Purity Audit', () => {
  const rootDir = path.join(import.meta.dirname, '..');

  it('contains zero Sinhala text anywhere in app/, components/, data/, or lib/', () => {
    const dirs = ['app', 'components', 'data', 'lib'];
    for (const dir of dirs) {
      for (const file of walkFiles(path.join(rootDir, dir))) {
        const content = fs.readFileSync(file, 'utf8');
        expect(SINHALA_RANGE.test(content), `Unexpected Sinhala text in ${file}`).toBe(false);
      }
    }
  });

  it('maintains unique SEO titles, meta descriptions, H1s, and canonical URLs across all indexable pages', () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    const h1s = new Set<string>();

    for (const spec of Object.values(KEYWORD_MAP)) {
      expect(titles.has(spec.seoTitle), `Duplicate seoTitle: ${spec.seoTitle}`).toBe(false);
      expect(
        descriptions.has(spec.metaDescription),
        `Duplicate metaDescription: ${spec.metaDescription}`,
      ).toBe(false);
      expect(h1s.has(spec.h1), `Duplicate H1: ${spec.h1}`).toBe(false);

      titles.add(spec.seoTitle);
      descriptions.add(spec.metaDescription);
      h1s.add(spec.h1);
    }

    for (const article of BLOG_ARTICLES) {
      expect(titles.has(article.seoTitle), `Duplicate blog title: ${article.seoTitle}`).toBe(
        false,
      );
      expect(
        descriptions.has(article.metaDescription),
        `Duplicate blog description: ${article.metaDescription}`,
      ).toBe(false);
      expect(h1s.has(article.title), `Duplicate blog H1: ${article.title}`).toBe(false);

      titles.add(article.seoTitle);
      descriptions.add(article.metaDescription);
      h1s.add(article.title);
    }
  });

  it('resolves every static internal Link/href across app/ and components/ to a valid route', () => {
    const validPaths = new Set<string>([
      '/',
      ...STATIC_ROUTES.map((r) => r.url),
      ...CATEGORIES.map((c) => c.url),
      ...CALCULATORS.map((c) => c.url),
      ...PROGRAMMATIC_SALARIES.map((s) => `/take-home-pay-calculator/${s}/`),
      ...HOURLY_TO_ANNUAL_RATES.map(
        (r) => `/hourly-wage-calculator/hourly-to-annual/${formatRateSlug(r)}/`,
      ),
      ...ANNUAL_TO_HOURLY_SALARIES.map(
        (s) => `/hourly-wage-calculator/annual-to-hourly/${s}/`,
      ),
      ...PART_TIME_FTE_SALARIES.flatMap((fte) =>
        PART_TIME_DAYS.map((days) => `/part-time-salary-calculator/${fte}/${days}/`),
      ),
      ...BLOG_CATEGORIES.map((b) => b.url),
      ...BLOG_ARTICLES.map((a) => a.url),
    ]);

    const hrefRegex = /href=["'](\/[^"'{}$]*)["']/g;
    const sourceFiles = [
      ...walkFiles(path.join(rootDir, 'app')),
      ...walkFiles(path.join(rootDir, 'components')),
    ];

    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const match of content.matchAll(hrefRegex)) {
        const rawHref = match[1];
        if (rawHref.startsWith('/#')) continue;
        const cleanPath = rawHref.split('?')[0].split('#')[0];
        expect(validPaths.has(cleanPath), `Broken internal link "${rawHref}" in ${file}`).toBe(true);
      }
    }
  });

  it('matches all sitemap canonical URLs to real App Router pages', () => {
    const entries = sitemap();
    expect(entries.length).toBe(
      46 +
        PROGRAMMATIC_SALARIES.length +
        HOURLY_TO_ANNUAL_RATES.length +
        ANNUAL_TO_HOURLY_SALARIES.length +
        PART_TIME_FTE_SALARIES.length * PART_TIME_DAYS.length,
    );

    const appDir = path.join(rootDir, 'app');
    for (const entry of entries) {
      const pathname = new URL(entry.url).pathname;
      if (pathname === '/') {
        expect(fs.existsSync(path.join(appDir, 'page.tsx'))).toBe(true);
      } else if (pathname.startsWith('/blog/') && pathname !== '/blog/') {
        expect(fs.existsSync(path.join(appDir, 'blog', '[slug]', 'page.tsx'))).toBe(true);
      } else if (/^\/take-home-pay-calculator\/\d+\/$/.test(pathname)) {
        expect(
          fs.existsSync(path.join(appDir, 'take-home-pay-calculator', '[salary]', 'page.tsx')),
        ).toBe(true);
      } else if (/^\/hourly-wage-calculator\/hourly-to-annual\/[^/]+\/$/.test(pathname)) {
        expect(
          fs.existsSync(
            path.join(appDir, 'hourly-wage-calculator', 'hourly-to-annual', '[rate]', 'page.tsx'),
          ),
        ).toBe(true);
      } else if (/^\/hourly-wage-calculator\/annual-to-hourly\/\d+\/$/.test(pathname)) {
        expect(
          fs.existsSync(
            path.join(appDir, 'hourly-wage-calculator', 'annual-to-hourly', '[salary]', 'page.tsx'),
          ),
        ).toBe(true);
      } else if (/^\/part-time-salary-calculator\/\d+\/\d+\/$/.test(pathname)) {
        expect(
          fs.existsSync(
            path.join(appDir, 'part-time-salary-calculator', '[fte]', '[days]', 'page.tsx'),
          ),
        ).toBe(true);
      } else {
        const slug = pathname.replace(/^\/|\/$/g, '');
        expect(
          fs.existsSync(path.join(appDir, slug, 'page.tsx')),
          `Sitemap entry missing route file: ${pathname}`,
        ).toBe(true);
      }
    }
  });
});
