import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/data/routes';
import { formatGBP, formatSalarySlugLabel } from './tax/format';

export const SITE_NAME = SITE_CONFIG.brandName;

/**
 * Resolves the canonical site URL from NEXT_PUBLIC_SITE_URL, falling back cleanly
 * to SITE_CONFIG.domain for builds where env vars are unset.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return SITE_CONFIG.domain;
  return raw.replace(/\/+$/, '');
}

export function buildAbsoluteUrl(path: `/${string}`): string {
  const base = getSiteUrl();
  const normalized = path === '/' ? '/' : path.endsWith('/') ? path : `${path}/`;
  return `${base}${normalized}`;
}

export function buildTakeHomeMetadata(options: {
  title: string;
  description: string;
  canonicalPath: `/${string}`;
  indexable?: boolean;
}): Metadata {
  const canonicalUrl = buildAbsoluteUrl(options.canonicalPath);
  const indexable = options.indexable ?? true;

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title: options.title,
      description: options.description,
      url: canonicalUrl,
      type: 'website',
      locale: SITE_CONFIG.locale,
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary_large_image',
      title: options.title,
      description: options.description,
    },
  };
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export function buildWebApplicationJsonLd(options: {
  name: string;
  url: string;
  description: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: options.name,
    url: options.url,
    description: options.description,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    inLanguage: 'en-GB',
    softwareVersion: '2026/27',
    dateModified: '2026-12-14',
    isAccessibleForFree: true,
    publishingPrinciples: `${SITE_CONFIG.domain}/about/#verification-methodology`,
    author: {
      '@id': `${SITE_CONFIG.domain}/#organization`,
    },
    publisher: {
      '@id': `${SITE_CONFIG.domain}/#organization`,
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'GBP',
    },
  };
}

export function buildFaqPageJsonLd(faqs: readonly FaqEntry[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: `/${string}` }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildAbsoluteUrl(item.path),
    })),
  };
}

export function buildSalaryPageMetaDescription(salary: number, monthlyTakeHome: number): string {
  const salaryLabel = formatSalarySlugLabel(salary);
  const monthlyLabel = formatGBP(monthlyTakeHome);
  return `${salaryLabel} after tax in 2026/27 gives ${monthlyLabel} per month take home pay. Full breakdown of UK Income Tax, NI, Scotland comparison and pension options.`;
}
