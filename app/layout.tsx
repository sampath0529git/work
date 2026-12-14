import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { SITE_CONFIG } from '@/data/routes';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ConsentAnalytics } from '@/components/analytics/ConsentAnalytics';
import { getPublicSiteEnv } from '@/lib/config/analytics';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

const siteEnv = getPublicSiteEnv();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.domain),
  title: {
    default: 'My Work Calculators | Free UK Salary & Tax Tools',
    template: '%s',
  },
  description:
    'Free UK employment, salary, tax, pension, and self-employed calculators for the 2026/27 tax year.',
  ...(siteEnv.gscVerification
    ? {
        verification: {
          google: siteEnv.gscVerification,
        },
      }
    : {}),
  openGraph: {
    title: 'My Work Calculators | Free UK Salary & Tax Tools',
    description:
      'Free UK employment, salary, tax, pension, and self-employed calculators for the 2026/27 tax year.',
    type: 'website',
    locale: 'en_GB',
    siteName: SITE_CONFIG.brandName,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'My Work Calculators – Free UK Salary, Tax & Employment Calculators',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'My Work Calculators | Free UK Salary & Tax Tools',
    description:
      'Free UK employment, salary, tax, pension, and self-employed calculators for the 2026/27 tax year.',
    images: ['/opengraph-image'],
  },
  manifest: '/site.webmanifest',
  icons: {
    icon: [
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      className={`${inter.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="relative flex min-h-screen flex-col bg-[#F4F7FA] font-sans text-[#172033] antialiased selection:bg-[#007958]/15 selection:text-[#006B4E]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -left-32 -top-24 h-[34rem] w-[34rem] rounded-full bg-[#007958]/[0.07] blur-3xl" />
          <div className="absolute right-[-10%] top-[18%] h-[30rem] w-[30rem] rounded-full bg-[#005EB8]/[0.07] blur-3xl" />
          <div className="absolute bottom-[-8%] left-[25%] h-[28rem] w-[28rem] rounded-full bg-[#FACC15]/[0.06] blur-3xl" />
        </div>

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-[#007958] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <div id="main-content" className="flex-1">
          {children}
        </div>
        <SiteFooter />
        <ConsentAnalytics
          ga4MeasurementId={siteEnv.ga4MeasurementId}
          adsenseClientId={siteEnv.adsenseClientId}
        />
      </body>
    </html>
  );
}
