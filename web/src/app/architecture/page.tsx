import Link from 'next/link';
import { BookOpen, ExternalLink } from 'lucide-react';
import { StockPriceTerminal } from '@/components/StockPriceTerminal';
import { getRadarData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default async function ArchitecturePage() {
  const data = await getRadarData();

  return (
    <div className="space-y-6">
      {/* Clean Minimal Header */}
      <section aria-labelledby="arch-page-heading" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[#0052FF] animate-pulse" />
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0052FF]">
              REAL-TIME PRICING TERMINAL · 24/7 DEX VS 24/5 WALL ST
            </p>
          </div>
          <h1
            id="arch-page-heading"
            className="text-xl sm:text-2xl font-bold tracking-tight text-[#0A0B0D] mt-1"
          >
            24/7 vs. 24/5 Tokenized Stock Prices
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5 max-w-2xl">
            Track real onchain DEX prices (24/7/365) against traditional Wall Street closing prices (24/5) and frozen Aave V4 oracles.
          </p>
        </div>

        <Link
          href="/docs"
          className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#0052FF] hover:bg-[#F8FAFC] transition shrink-0"
        >
          <BookOpen size={14} />
          <span>Read Architecture Docs →</span>
        </Link>
      </section>

      {/* Real Stock Price Terminal */}
      <StockPriceTerminal stocks={data.allBaseStocks} reserves={data.reserves} />
    </div>
  );
}
