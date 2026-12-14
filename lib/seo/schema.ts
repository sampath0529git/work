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
    '@id': `${SITE_CONFIG.domain}/#organization`,
    name: SITE_CONFIG.brandName,
    url: SITE_CONFIG.domain,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_CONFIG.domain}/android-chrome-512x512.png`,
      width: 512,
      height: 512,
    },
    description: SITE_CONFIG.positioning,
    publishingPrinciples: `${SITE_CONFIG.domain}/about/#editorial-standards`,
    correctionsPolicy: `${SITE_CONFIG.domain}/contact/`,
    knowsAbout: [
      'UK Income Tax 2026/27',
      'Scottish Income Tax',
      'UK National Insurance Contributions',
      'PAYE Payroll Calculations',
      'UK Self Assessment Tax',
      'UK Workplace Pensions & Salary Sacrifice',
      'UK Statutory Sick Pay & Maternity Pay',
      'UK Statutory Annual Leave & Redundancy Pay',
      'UK Value Added Tax (VAT)',
    ],
    areaServed: {
      '@type': 'Country',
      name: 'United Kingdom',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: `${SITE_CONFIG.domain}/contact/`,
      availableLanguage: ['en-GB'],
    },
  };
}

export function buildWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_CONFIG.domain}/#website`,
    name: SITE_CONFIG.brandName,
    url: SITE_CONFIG.domain,
    inLanguage: 'en-GB',
    publisher: {
      '@id': `${SITE_CONFIG.domain}/#organization`,
    },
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
    image: `${SITE_CONFIG.domain}/opengraph-image`,
    url: canonical,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical,
    },
    datePublished: params.datePublished,
    dateModified: params.dateModified,
    articleSection: params.articleSection,
    inLanguage: 'en-GB',
    isAccessibleForFree: true,
    publishingPrinciples: `${SITE_CONFIG.domain}/about/#editorial-standards`,
    author: {
      '@type': 'Organization',
      '@id': `${SITE_CONFIG.domain}/#organization`,
      name: `${SITE_CONFIG.brandName} Editorial Team`,
      url: `${SITE_CONFIG.domain}/about/`,
    },
    reviewedBy: {
      '@type': 'Organization',
      '@id': `${SITE_CONFIG.domain}/#organization`,
      name: `${SITE_CONFIG.brandName} Statutory Verification Desk`,
      url: `${SITE_CONFIG.domain}/about/#verification-methodology`,
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${SITE_CONFIG.domain}/#organization`,
      name: SITE_CONFIG.brandName,
      url: SITE_CONFIG.domain,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_CONFIG.domain}/android-chrome-512x512.png`,
      },
    },
  };
}

export function buildAboutPageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: `${SITE_CONFIG.domain}/about/`,
    name: `About ${SITE_CONFIG.brandName}`,
    inLanguage: 'en-GB',
    dateModified: '2026-12-14',
    mainEntity: {
      '@id': `${SITE_CONFIG.domain}/#organization`,
    },
  };
}

