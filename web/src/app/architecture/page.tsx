import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { StockPriceTerminal } from '@/components/StockPriceTerminal';
import { getRadarData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default async function ArchitecturePage() {
  const data = await getRadarData();

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* Editorial Fintech Page Header matching Market Radar */}
      <section
        aria-labelledby="arch-page-heading"
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              BASE 8453
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E9A52] shadow-[2px_2px_0_#15120F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0E9A52] animate-pulse" />
              24/7 DEX vs 24/5 Wall St Pricing
            </span>
          </div>
          <h1
            id="arch-page-heading"
            className="mt-2 text-2xl font-bold tracking-tight text-[#15120F] sm:text-3xl"
          >
            24/7 vs. 24/5 Tokenized Stock Prices
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-[#6D6558]">
            Track real onchain DEX prices (24/7/365) against traditional Wall Street closing prices (24/5) and frozen Aave V4 oracles across {data.allBaseStocks?.length || 0} tokenized equities.
          </p>
        </div>

        <Link
          href="/docs"
          className="inline-flex shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-3.5 py-2 text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F] hover:bg-[#FBF3E1] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-2"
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
