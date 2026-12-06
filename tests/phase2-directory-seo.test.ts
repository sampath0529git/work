import { describe, expect, it } from 'vitest';
import { CATEGORIES, SITE_CONFIG } from '@/data/routes';
import { CATEGORY_CONTENT, HOMEPAGE_FAQS } from '@/data/categories';
import { searchCalculators } from '@/lib/search/calculators';
import { buildCanonicalUrl, buildPageMetadata } from '@/lib/seo/metadata';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildOrganizationSchema,
  buildWebSiteSchema,
} from '@/lib/seo/schema';

describe('Phase 2 Directory Search, Category Content & SEO Helpers', () => {
  it('filters calculators by search query and category accurately', () => {
    const all = searchCalculators({});
    expect(all.length).toBe(24);

    const vatResults = searchCalculators({ query: 'remove vat' });
    expect(vatResults.some((c) => c.id === 'vat')).toBe(true);

    const freelanceResults = searchCalculators({ query: 'freelance' });
    expect(freelanceResults.some((c) => c.id === 'freelance-tax')).toBe(true);
    expect(freelanceResults.some((c) => c.id === 'self-employed-tax')).toBe(true);

    const selfEmployedCat = searchCalculators({ category: 'self-employment-calculators' });
    expect(selfEmployedCat.map((c) => c.id)).toEqual([
      'self-employed-tax',
      'sole-trader-tax',
      'self-assessment-tax',
      'freelance-tax',
      'ir35',
    ]);
  });

  it('provides at least 150 words of useful intro content and FAQs for each of the 5 categories', () => {
    for (const cat of CATEGORIES) {
      const content = CATEGORY_CONTENT[cat.slug];
      expect(content).toBeDefined();
      const wordCount = content.introParagraphs.join(' ').trim().split(/\s+/).length;
      expect(wordCount).toBeGreaterThanOrEqual(150);
      expect(content.faqs.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('generates canonical URLs and noindex robots metadata on filtered directory pages', () => {
    expect(buildCanonicalUrl('/calculators/')).toBe(`${SITE_CONFIG.domain}/calculators/`);

    const indexable = buildPageMetadata({
      title: 'All Calculators',
      description: 'Directory',
      canonicalPath: '/calculators/',
      noindex: false,
    });
    expect(indexable.robots).toEqual({ index: true, follow: true });

    const filtered = buildPageMetadata({
      title: 'All Calculators',
      description: 'Directory',
      canonicalPath: '/calculators/',
      noindex: true,
    });
    expect(filtered.robots).toEqual({ index: false, follow: true });
    expect(filtered.alternates?.canonical).toBe(`${SITE_CONFIG.domain}/calculators/`);
  });

  it('produces valid Schema.org JSON-LD objects matching visible content', () => {
    const org = buildOrganizationSchema();
    expect(org['@type']).toBe('Organization');

    const site = buildWebSiteSchema();
    expect(site['@type']).toBe('WebSite');
    expect(site.potentialAction.target).toContain('/calculators/?q=');

    const breadcrumbs = buildBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Calculators', url: '/calculators/' },
    ]);
    expect(breadcrumbs.itemListElement).toHaveLength(2);

    const faqSchema = buildFaqSchema(HOMEPAGE_FAQS);
    expect(faqSchema['@type']).toBe('FAQPage');
    expect(faqSchema.mainEntity).toHaveLength(HOMEPAGE_FAQS.length);
  });
});
