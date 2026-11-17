import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { StockPriceTerminal } from '@/components/StockPriceTerminal';
import { getRadarData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default async function ArchitecturePage() {
  const data = await getRadarData();

  return (
    <div className="space-y-6">
      {/* Clean Institutional Header */}
      <section aria-labelledby="arch-page-heading" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#D9E0E8] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2 w-2 rounded-full bg-[#0000FF] animate-pulse" />
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0000FF]">
              REAL-TIME PRICING TERMINAL · 24/7 DEX VS 24/5 WALL ST
            </p>
          </div>
          <h1
            id="arch-page-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] mt-1"
          >
            24/7 vs. 24/5 Tokenized Stock Prices
          </h1>
          <p className="text-xs text-[#667085] mt-0.5 max-w-2xl">
            Track real onchain DEX prices (24/7/365) against traditional Wall Street closing prices (24/5) and frozen Aave V4 oracles.
          </p>
        </div>

        <Link
          href="/docs"
          className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#C4CDD8] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] hover:shadow-xs active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] shrink-0"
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
