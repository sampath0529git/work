'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import Script from 'next/script';

const CONSENT_STORAGE_KEY = 'mwc_analytics_consent_v1';
const CONSENT_EVENT = 'mwc-consent-change';

type ConsentSnapshot = 'unset' | 'granted' | 'declined' | 'ssr';

function subscribeConsent(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(CONSENT_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CONSENT_EVENT, callback);
  };
}

function getConsentSnapshot(): ConsentSnapshot {
  try {
    const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (saved === 'granted' || saved === 'declined') {
      return saved;
    }
    return 'unset';
  } catch {
    return 'declined';
  }
}

function getConsentServerSnapshot(): ConsentSnapshot {
  return 'ssr';
}

export function ConsentAnalytics({
  ga4MeasurementId,
  adsenseClientId,
}: {
  ga4MeasurementId: string | null;
  adsenseClientId: string | null;
}) {
  const hasAnyTracking = Boolean(ga4MeasurementId || adsenseClientId);
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentServerSnapshot,
  );

  if (!hasAnyTracking) {
    return null;
  }

  function handleSave(next: 'granted' | 'declined') {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, next);
      window.dispatchEvent(new Event(CONSENT_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }

  return (
    <>
      {consent === 'granted' && ga4MeasurementId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4MeasurementId)}`}
            strategy="afterInteractive"
          />
          <Script id="mwc-ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', ${JSON.stringify(ga4MeasurementId)}, { anonymize_ip: true });
            `}
          </Script>
        </>
      )}

      {consent === 'granted' && adsenseClientId && (
        <Script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClientId)}`}
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      )}

      {consent === 'unset' && (
        <aside
          aria-label="Cookie and analytics consent"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-white/80 bg-white/88 px-4 py-3 shadow-[0_-10px_30px_-14px_rgba(23,32,51,0.14)] ring-1 ring-[#E2E8F0]/80 backdrop-blur-xl"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-[#475569]">
              My Work Calculators uses optional analytics cookies only with your consent. Read our{' '}
              <Link href="/privacy-policy/" className="font-medium text-[#005EB8] hover:underline">
                Privacy Policy
              </Link>
              .
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => handleSave('declined')}
                className="min-h-[44px] rounded-md border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F4F7FA]"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={() => handleSave('granted')}
                className="min-h-[44px] rounded-md bg-[#007958] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#006348]"
              >
                Accept analytics
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
