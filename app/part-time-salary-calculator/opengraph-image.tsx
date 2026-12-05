import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Part Time Salary Calculator UK 2026/27 | My Work Calculators';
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
          backgroundColor: '#007958',
          backgroundImage: 'linear-gradient(135deg, #007958 0%, #005941 100%)',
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
              fontSize: 28,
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
              padding: '10px 20px',
              borderRadius: '10px',
            }}
          >
            2026/27 UK Pro Rata &amp; FTE
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '940px' }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            Part Time Salary Calculator UK
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.35,
              color: '#E2E8F0',
            }}
          >
            Work out your pro rata salary from full-time pay and hours or days, convert part-time pay back to FTE, and check 5.6 weeks holiday entitlement.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '24px',
            borderTop: '1px solid rgba(255,255,255,0.2)',
            paddingTop: '28px',
            fontSize: 22,
            color: '#F8FAFC',
          }}
        >
          <span>Pro Rata by Hours &amp; Days</span>
          <span>·</span>
          <span>5.6 Weeks Holiday Entitlement</span>
          <span>·</span>
          <span>Term-Time &amp; FTE Conversion</span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
