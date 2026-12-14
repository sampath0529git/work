import { ImageResponse } from 'next/og';

export const alt = 'My Work Calculators – Free UK Salary, Tax & Employment Calculators (2026/27)';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#006B4E',
          backgroundImage: 'linear-gradient(135deg, #006B4E 0%, #007958 55%, #005941 100%)',
          padding: '64px',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              fontSize: 30,
              fontWeight: 700,
              color: '#FACC15',
              letterSpacing: '-0.02em',
            }}
          >
            My Work Calculators
          </div>
          <div
            style={{
              fontSize: 22,
              fontWeight: 600,
              backgroundColor: 'rgba(255,255,255,0.14)',
              padding: '10px 22px',
              borderRadius: '10px',
            }}
          >
            UK 2026/27 Tax Year
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '980px' }}>
          <div
            style={{
              fontSize: 60,
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
            }}
          >
            Free UK Salary, Tax &amp; Employment Calculators
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.38,
              color: '#E2E8F0',
            }}
          >
            Calculate take-home pay, Income Tax, National Insurance, self-employed profit, pensions, VAT, and statutory leave across England, Wales, Scotland, and NI.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '24px',
            borderTop: '1px solid rgba(255,255,255,0.22)',
            paddingTop: '26px',
            fontSize: 22,
            color: '#F8FAFC',
          }}
        >
          <span>24 Free UK Tools</span>
          <span>·</span>
          <span>HMRC &amp; GOV.UK 2026/27 Rates</span>
          <span>·</span>
          <span>myworkcalculators.co.uk</span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
