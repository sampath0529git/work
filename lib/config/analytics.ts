export interface AnalyticsConfig {
  ga4MeasurementId: string | null;
  adsenseClientId: string | null;
  gscVerification: string | null;
  contactEmail: string | null;
}

function cleanEnvValue(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export function getPublicSiteEnv(): AnalyticsConfig {
  return {
    ga4MeasurementId: cleanEnvValue(process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID),
    adsenseClientId: cleanEnvValue(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID),
    gscVerification: cleanEnvValue(process.env.NEXT_PUBLIC_GSC_VERIFICATION),
    contactEmail: cleanEnvValue(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  };
}
