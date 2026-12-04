import { SITE_CONFIG } from '@/data/routes';
import { buildCanonicalUrl } from './metadata';

export interface BreadcrumbItem {
  name: string;
  url: `/${string}`;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_CONFIG.brandName,
    url: SITE_CONFIG.domain,
    description: SITE_CONFIG.positioning,
    areaServed: {
      '@type': 'Country',
      name: 'United Kingdom',
    },
  };
}

export function buildWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.brandName,
    url: SITE_CONFIG.domain,
    inLanguage: 'en-GB',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_CONFIG.domain}/calculators/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: buildCanonicalUrl(item.url),
    })),
  };
}

export function buildFaqSchema(faqs: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildWebApplicationSchema(params: {
  name: string;
  description: string;
  url: `/${string}`;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: params.name,
    description: params.description,
    url: buildCanonicalUrl(params.url),
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    inLanguage: 'en-GB',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'GBP',
    },
  };
}

export function buildArticleSchema(params: {
  headline: string;
  description: string;
  url: `/${string}`;
  datePublished: string;
  dateModified: string;
  articleSection: string;
}) {
  const canonical = buildCanonicalUrl(params.url);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: params.headline,
    description: params.description,
    url: canonical,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical,
    },
    datePublished: params.datePublished,
    dateModified: params.dateModified,
    articleSection: params.articleSection,
    inLanguage: 'en-GB',
    author: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: SITE_CONFIG.domain,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: SITE_CONFIG.domain,
    },
  };
}

