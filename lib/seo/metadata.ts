import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/data/routes';

export interface BuildMetadataOptions {
  title: string;
  description: string;
  canonicalPath: `/${string}`;
  noindex?: boolean;
  type?: 'website' | 'article';
}

export function buildCanonicalUrl(path: `/${string}`): string {
  const normalized = path.endsWith('/') ? path : `${path}/`;
  return `${SITE_CONFIG.domain}${normalized === '//' ? '/' : normalized}`;
}

export function buildPageMetadata({
  title,
  description,
  canonicalPath,
  noindex = false,
  type = 'website',
}: BuildMetadataOptions): Metadata {
  const canonicalUrl = buildCanonicalUrl(canonicalPath);

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noindex
      ? {
          index: false,
          follow: true,
        }
      : {
          index: true,
          follow: true,
        },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.brandName,
      locale: SITE_CONFIG.locale,
      type,
      images: [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image'],
    },
  };
}
