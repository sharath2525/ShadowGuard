import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/Providers';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  title: 'ShadowGuard — Non-Custodial Aave V4 MAG7 Debt Guardrail on Base',
  description:
    'Deterministic, zero-fee, non-custodial USDC debt guardrail protecting Aave V4 MAG7_SPOKE borrowers across off-hours, weekends, and US market holidays on Base (8453).',
  openGraph: {
    title: 'ShadowGuard — Non-Custodial Aave V4 MAG7 Debt Guardrail',
    description: 'Automated off-hours liquidation defense for tokenized stock borrowers on Base.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <Providers>
          <SiteHeader />
          <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
            {children}
          </main>
          <footer style={{ marginTop: 'auto', borderTop: '1px solid #E2E8F0', background: '#FFFFFF' }}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                {/* Left: Disclaimer */}
                <p className="max-w-2xl text-xs leading-relaxed" style={{ margin: 0, color: '#64748B' }}>
                  ShadowGuard is experimental, non-custodial open-source risk tooling on Base (8453). Not financial,
                  legal, or investment advice. Zero affiliation or endorsement from Base, Coinbase, Aave Labs, or
                  underlying equity issuers. B20 tokens convey no shareholder voting rights. Use at your own risk.
                </p>
                {/* Right: Link cluster */}
                <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px]">
                  <a
                    href="https://basescan.org/address/0x17905Db0e4A3514467539956c084180616AE7B8D"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#0052FF', textDecoration: 'none', fontWeight: 600 }}
                  >
                    MAG7_SPOKE ↗
                  </a>
                  <a
                    href="https://basescan.org/address/0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#0052FF', textDecoration: 'none', fontWeight: 600 }}
                  >
                    GIVER ↗
                  </a>
                  <a
                    href="https://basescan.org/token/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#0052FF', textDecoration: 'none', fontWeight: 600 }}
                  >
                    USDC ↗
                  </a>
                  <span style={{ color: '#CBD5E1' }}>|</span>
                  <span style={{ color: '#64748B' }}>Zero Custody · Zero Fees · ERC-8021</span>
                </div>
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
