'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Search,
  Shield,
  Sliders,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { BaseTokenizedStock, RadarPayload } from '@/lib/serverData';

interface StockPriceTerminalProps {
  stocks: BaseTokenizedStock[];
  reserves: RadarPayload['reserves'];
}

function formatUsd(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val) || val <= 0) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
}

function formatSupply(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val) || val <= 0) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(val);
}

export function StockPriceTerminal({ stocks, reserves }: StockPriceTerminalProps) {
  const [filterMode, setFilterMode] = useState<'minted' | 'aave' | 'all'>('minted');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('all');
  const [layoutView, setLayoutView] = useState<'table' | 'grid'>('table');
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);
  const itemsPerPage = 12;

  const handleCopy = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddress(address);
      setTimeout(() => setCopiedAddress(null), 2000);
    } catch {
      // ignore
    }
  };

  const reserveMap = useMemo(() => {
    return new Map((reserves || []).map((r) => [r.symbol.toUpperCase(), r]));
  }, [reserves]);

  const filteredStocks = useMemo(() => {
    return stocks
      .filter((s) => {
        if (filterMode === 'aave') return s.isAaveReserve;
        if (filterMode === 'minted') return s.isMinted;
        return true;
      })
      .filter((s) => {
        if (selectedSector === 'all') return true;
        return s.sector === selectedSector;
      })
      .filter((s) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase().trim();
        return (
          s.symbol.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.contractAddress.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Prioritize Aave reserves and priced assets first
        if (a.isAaveReserve && !b.isAaveReserve) return -1;
        if (!a.isAaveReserve && b.isAaveReserve) return 1;
        const aHasPrice = Boolean(a.dexPriceUsd || a.oraclePriceUsd);
        const bHasPrice = Boolean(b.dexPriceUsd || b.oraclePriceUsd);
        if (aHasPrice && !bHasPrice) return -1;
        if (!aHasPrice && bHasPrice) return 1;
        return (b.totalSupply || 0) - (a.totalSupply || 0);
      });
  }, [stocks, filterMode, selectedSector, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredStocks.length / itemsPerPage));
  const currentStocks = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredStocks.slice(start, start + itemsPerPage);
  }, [filteredStocks, currentPage, itemsPerPage]);

  const marketStatus = useMemo(() => {
    try {
      const now = new Date();
      const estString = now.toLocaleString('en-US', { timeZone: 'America/New_York' });
      const estDate = new Date(estString);
      const day = estDate.getDay();
      const hours = estDate.getHours();
      const minutes = estDate.getMinutes();
      const timeInMinutes = hours * 60 + minutes;

      const isWeekend = day === 0 || day === 6;
      const isRegularHours = !isWeekend && timeInMinutes >= 570 && timeInMinutes < 960;
      const isPreMarket = !isWeekend && timeInMinutes >= 240 && timeInMinutes < 570;
      const isAfterHours = !isWeekend && timeInMinutes >= 960 && timeInMinutes < 1200;
      const isClosed = isWeekend || (!isRegularHours && !isPreMarket && !isAfterHours);

      let sessionName = 'Regular Trading (NYSE / NASDAQ)';
      let sessionBadgeColor = 'border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]';
      if (isWeekend) {
        sessionName = 'Weekend Market Closed';
        sessionBadgeColor = 'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]';
      } else if (isPreMarket) {
        sessionName = 'Pre-Market Trading';
        sessionBadgeColor = 'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]';
      } else if (isAfterHours) {
        sessionName = 'After-Hours Trading';
        sessionBadgeColor = 'border-[#C4CDD8] bg-[#F8FAFC] text-[#667085]';
      }

      // Calculate countdown to next Monday 9:30 AM ET
      const targetMonday = new Date(estDate);
      let daysUntilMonday = (1 + 7 - day) % 7;
      if (daysUntilMonday === 0 && timeInMinutes >= 570) {
        daysUntilMonday = 7;
      }
      targetMonday.setDate(targetMonday.getDate() + daysUntilMonday);
      targetMonday.setHours(9, 30, 0, 0);

      const diffMs = Math.max(0, targetMonday.getTime() - estDate.getTime());
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const countdownText = isRegularHours
        ? 'Active Wall Street Session'
        : `${Math.floor(diffHours / 24)}d ${diffHours % 24}h ${diffMinutes}m to Monday Open (9:30 AM ET)`;

      return {
        isRegularHours,
        isWeekend,
        isClosed,
        sessionName,
        sessionBadgeColor,
        countdownText,
        estTimeFormatted: estDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) + ' ET',
      };
    } catch {
      return {
        isRegularHours: false,
        isWeekend: true,
        isClosed: true,
        sessionName: 'Weekend Market Closed',
        sessionBadgeColor: 'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]',
        countdownText: 'Weekend Session',
        estTimeFormatted: 'Weekend',
      };
    }
  }, []);

  return (
    <div className="space-y-5">
      {/* Live Market Clock & Layer Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#C4CDD8] bg-white p-4.5 shadow-xs">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="flex h-2.5 w-2.5 rounded-full bg-[#0000FF] animate-pulse" />
          <span className="text-xs font-bold text-[#111827] uppercase tracking-wider font-mono">
            LIVE 24/7 VS 24/5 TELEMETRY
          </span>
          <span className="text-xs text-[#667085]">· {marketStatus.estTimeFormatted}</span>
          <span className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold ${marketStatus.sessionBadgeColor}`}>
            {marketStatus.sessionName}
          </span>
          <span className="rounded-md border border-[#0000FF]/30 bg-[#0000FF]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0000FF]">
            {marketStatus.countdownText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Layer 1 Status */}
          <div className="flex items-center gap-1.5 rounded-md border border-[#0000FF]/30 bg-[#0000FF]/10 px-3 py-1 text-[11px] font-medium text-[#111827]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
            <span>Layer 1 (Aerodrome DEX): <strong className="text-[#0000FF]">24/7/365 Live</strong></span>
          </div>

          {/* Layer 2 Status */}
          <div className={`flex items-center gap-1.5 rounded-md border px-3 py-1 text-[11px] font-medium ${marketStatus.sessionBadgeColor}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${marketStatus.isRegularHours ? 'bg-[#15803D]' : 'bg-[#B45309]'}`} />
            <span>Layer 2 (Wall St): <strong>{marketStatus.isRegularHours ? 'Open' : 'Market Closed'}</strong></span>
          </div>

          {/* Layer 3 Status */}
          <div className={`flex items-center gap-1.5 rounded-md border px-3 py-1 text-[11px] font-medium ${
            marketStatus.isRegularHours
              ? 'border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]'
              : 'border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]'
          }`}>
            <span className={`h-1.5 w-1.5 rounded-full ${marketStatus.isRegularHours ? 'bg-[#15803D]' : 'bg-[#B45309]'}`} />
            <span>Layer 3 (Chainlink Oracle): <strong>{marketStatus.isRegularHours ? 'Live Feeds' : 'Frozen at Close'}</strong></span>
          </div>
        </div>
      </div>

      {/* Protocol Architecture Note */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border-2 border-[#C4CDD8] bg-white px-4 py-3 text-xs text-[#667085] shadow-xs">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-[#0000FF]/30 bg-[#0000FF]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0000FF]">
            ORACLE MECHANICS
          </span>
          <span className="text-[11px] text-[#111827]">
            Aave V4 Spoke references Chainlink push feeds on Base. Heartbeat: <strong>24 Hours</strong> · Deviation Threshold: <strong>0.50%</strong>.
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#667085]">
          Feeds unfreeze and snap on Monday 9:30:00 AM ET opening bell.
        </span>
      </div>

      {/* Filter and View Controls */}
      <div className="rounded-xl border-2 border-[#C4CDD8] bg-white p-4.5 shadow-xs space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Scope Filter Tabs */}
          <div className="flex items-center gap-1 rounded-lg border border-[#C4CDD8] bg-[#F8FAFC] p-1 text-xs">
            <button
              type="button"
              onClick={() => { setFilterMode('minted'); setCurrentPage(1); }}
              className={`rounded-md px-3 py-1.5 font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                filterMode === 'minted' ? 'bg-[#0000FF] text-white shadow-xs' : 'text-[#667085] hover:text-[#0000FF] hover:bg-white'
              }`}
            >
              Minted on Base (72)
            </button>
            <button
              type="button"
              onClick={() => { setFilterMode('aave'); setCurrentPage(1); }}
              className={`rounded-md px-3 py-1.5 font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                filterMode === 'aave' ? 'bg-[#0000FF] text-white shadow-xs' : 'text-[#667085] hover:text-[#0000FF] hover:bg-white'
              }`}
            >
              Aave V4 Collateral (8)
            </button>
            <button
              type="button"
              onClick={() => { setFilterMode('all'); setCurrentPage(1); }}
              className={`rounded-md px-3 py-1.5 font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                filterMode === 'all' ? 'bg-[#0000FF] text-white shadow-xs' : 'text-[#667085] hover:text-[#0000FF] hover:bg-white'
              }`}
            >
              All Equities (358)
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded-lg border border-[#C4CDD8] bg-[#F8FAFC] p-1">
              <button
                type="button"
                onClick={() => setLayoutView('table')}
                className={`rounded-md p-1.5 text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${layoutView === 'table' ? 'bg-[#0000FF] text-white shadow-xs' : 'text-[#667085] hover:text-[#0000FF] hover:bg-white'}`}
                title="Table view"
              >
                <List size={15} />
              </button>
              <button
                type="button"
                onClick={() => setLayoutView('grid')}
                className={`rounded-md p-1.5 text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${layoutView === 'grid' ? 'bg-[#0000FF] text-white shadow-xs' : 'text-[#667085] hover:text-[#0000FF] hover:bg-white'}`}
                title="Grid view"
              >
                <LayoutGrid size={15} />
              </button>
            </div>
            <span className="text-xs font-medium text-[#667085]">
              Showing <span className="font-semibold text-[#111827]">{filteredStocks.length}</span> assets
            </span>
          </div>
        </div>

        {/* Search & Sector Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-3 border-t border-[#D9E0E8]">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search ticker, company name, or Base contract (NVDA, TSLA, AAPL)..."
              className="w-full rounded-lg border border-[#C4CDD8] bg-white py-2 pl-9 pr-3 text-xs text-[#111827] placeholder-[#94A3B8] transition-all duration-150 hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
            {['all', 'AI & Chips', 'Tech Giants', 'Crypto & Disruptive', 'Consumer & EV', 'Healthcare'].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => { setSelectedSector(sec); setCurrentPage(1); }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                  selectedSector === sec
                    ? 'border-2 border-[#0000FF] bg-[#0000FF] text-white font-semibold shadow-[0_2px_8px_rgba(0,0,255,0.18)]'
                    : 'border border-[#C4CDD8] bg-white font-medium text-[#667085] hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04]'
                }`}
              >
                {sec === 'all' ? 'All Sectors' : sec}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TABLE VIEW */}
      {layoutView === 'table' ? (
        <div className="overflow-hidden rounded-xl border-2 border-[#C4CDD8] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#C4CDD8] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                <tr>
                  <th className="px-4 py-3">Stock Asset</th>
                  <th className="px-4 py-3">Base Contract</th>
                  <th className="px-4 py-3 text-[#0000FF]">Layer 1: 24/7 DEX Price</th>
                  <th className="px-4 py-3 text-[#B45309]">Layer 2: TradFi Close</th>
                  <th className="px-4 py-3 text-[#B42318]">Layer 3: Aave V4 Oracle</th>
                  <th className="px-4 py-3 text-center">DEX vs. Oracle Spread</th>
                  <th className="px-4 py-3">Supply &amp; CF</th>
                  <th className="px-4 py-3 text-right">Defense Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E0E8] bg-white">
                {currentStocks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-xs text-[#667085]">
                      No tokenized stocks match your filter query.
                    </td>
                  </tr>
                ) : (
                  currentStocks.map((stock) => {
                    const sym = stock.symbol;
                    const res = reserveMap.get(sym.toUpperCase());
                    const oracleP = res?.oraclePriceUsd ?? stock.oraclePriceUsd ?? null;
                    const dexP = stock.dexPriceUsd ?? oracleP;
                    const spread = stock.dexVsOracleSpreadPct ?? 0;
                    const cfPct = res ? Math.round(res.collateralFactorBps / 100) : 70;
                    const isCopied = copiedAddress === stock.contractAddress;

                    return (
                      <tr key={stock.contractAddress || sym} className="transition-colors duration-150 hover:bg-[#0000FF]/[0.03]">
                        {/* Asset with Genuine Stock Logo */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {stock.iconUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={stock.iconUrl}
                                alt=""
                                className="h-8 w-8 shrink-0 rounded-full border border-[#D9E0E8] bg-white object-contain p-0.5"
                              />
                            ) : (
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#0000FF]/30 bg-[#0000FF]/10 font-mono text-xs font-bold text-[#0000FF]">
                                {sym.slice(0, 2)}
                              </span>
                            )}
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-sm text-[#111827]">{sym}</span>
                                {stock.isAaveReserve && (
                                  <span className="rounded-md border border-[#15803D]/30 bg-[#15803D]/10 px-2 py-0.2 font-mono text-[9px] font-semibold text-[#15803D]">
                                    Aave Spoke
                                  </span>
                                )}
                                <span className="rounded-md border border-[#D9E0E8] bg-[#F8FAFC] px-1.5 py-0.2 font-mono text-[9px] text-[#667085]">
                                  {stock.sector}
                                </span>
                              </div>
                              <span className="block max-w-[160px] truncate text-[11px] text-[#667085]" title={stock.name}>
                                {stock.name}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Contract Address with Copy Button */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-mono text-xs text-[#667085]">
                            <span>
                              {stock.contractAddress
                                ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}`
                                : '—'}
                            </span>
                            {stock.contractAddress && (
                              <button
                                type="button"
                                onClick={() => handleCopy(stock.contractAddress)}
                                className="rounded p-1 text-[#667085] hover:bg-[#0000FF]/10 hover:text-[#0000FF] transition-colors"
                                title="Copy contract address"
                              >
                                {isCopied ? <Check size={12} className="text-[#15803D]" /> : <Copy size={12} />}
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Layer 1: 24/7 DEX */}
                        <td className="px-4 py-3">
                          <div className="font-mono text-sm font-bold text-[#0000FF] tabular-nums">{formatUsd(dexP)}</div>
                          <div className="flex items-center gap-1 text-[10px] text-[#15803D]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                            <span>24/7 DEX Live</span>
                          </div>
                        </td>

                        {/* Layer 2: Wall St Close */}
                        <td className="px-4 py-3">
                          <div className="font-mono text-sm font-semibold text-[#111827] tabular-nums">{formatUsd(oracleP)}</div>
                          <div className="text-[10px] text-[#667085]">
                            {marketStatus.isRegularHours ? 'NYSE Open' : 'Friday Settlement'}
                          </div>
                        </td>

                        {/* Layer 3: Aave V4 Oracle */}
                        <td className="px-4 py-3">
                          <div className="font-mono text-sm font-semibold text-[#111827] tabular-nums">{formatUsd(oracleP)}</div>
                          <div className={`text-[10px] font-semibold flex items-center gap-1 ${marketStatus.isRegularHours ? 'text-[#15803D]' : 'text-[#B45309]'}`}>
                            {!marketStatus.isRegularHours && <Lock size={10} />}
                            <span>{marketStatus.isRegularHours ? 'Live Updating' : 'Frozen Feed'}</span>
                          </div>
                        </td>

                        {/* Spread */}
                        <td className="px-4 py-3 text-center">
                          <div
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                              spread < -4
                                ? 'border border-[#B42318]/30 bg-[#B42318]/10 text-[#B42318]'
                                : spread < -1
                                ? 'border border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]'
                                : 'border border-[#D9E0E8] bg-[#F8FAFC] text-[#667085]'
                            }`}
                          >
                            {spread > 0 ? `+${spread.toFixed(2)}%` : `${spread.toFixed(2)}%`}
                          </div>
                          <div className="mt-0.5 text-[9px] font-medium text-[#667085]">
                            {Math.abs(spread) >= 5 ? 'CRITICAL DIVERGENCE' : Math.abs(spread) >= 2 ? 'WATCH' : 'IN SYNC'}
                          </div>
                        </td>

                        {/* Supply & CF */}
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-semibold text-[#111827] tabular-nums">
                            {stock.totalSupply ? `${formatSupply(stock.totalSupply)} shares` : 'Catalog'}
                          </div>
                          <div className="text-[10px] text-[#667085]">
                            Max LTV: <strong className="text-[#111827]">{cfPct}%</strong>
                          </div>
                        </td>

                        {/* Defense CTA */}
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/?simStock=${encodeURIComponent(sym)}&simGap=${encodeURIComponent(Math.max(4, Math.abs(spread || 8)))}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#C4CDD8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:bg-[#0000FF] hover:text-white active:scale-[0.98]"
                          >
                            <span>Simulate Gap</span>
                            <ArrowRight size={12} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {currentStocks.map((stock) => {
            const sym = stock.symbol;
            const res = reserveMap.get(sym.toUpperCase());
            const oracleP = res?.oraclePriceUsd ?? stock.oraclePriceUsd ?? null;
            const dexP = stock.dexPriceUsd ?? oracleP;
            const spread = stock.dexVsOracleSpreadPct ?? 0;
            const cfPct = res ? Math.round(res.collateralFactorBps / 100) : 70;
            const isCopied = copiedAddress === stock.contractAddress;

            return (
              <div
                key={stock.contractAddress || sym}
                className="group relative flex flex-col justify-between rounded-xl border-2 border-[#C4CDD8] bg-white p-4.5 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]"
              >
                <div>
                  {/* Top row: Logo + Ticker + Badge */}
                  <div className="flex items-start justify-between gap-2 border-b border-[#D9E0E8] pb-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {stock.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={stock.iconUrl}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-full border border-[#D9E0E8] bg-[#F8FAFC] object-contain p-0.5"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#0000FF]/30 bg-[#0000FF]/10 font-mono text-xs font-bold text-[#0000FF]">
                          {sym.slice(0, 2)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-base text-[#111827] group-hover:text-[#0000FF] transition-colors">{sym}</span>
                          {stock.isAaveReserve && (
                            <span className="rounded-md border border-[#15803D]/30 bg-[#15803D]/10 px-2 py-0.2 font-mono text-[9px] font-semibold text-[#15803D]">
                              Aave Spoke
                            </span>
                          )}
                        </div>
                        <p className="max-w-[130px] truncate text-xs text-[#667085]" title={stock.name}>
                          {stock.name}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold text-right shrink-0 tabular-nums ${
                        spread < -4
                          ? 'border border-[#B42318]/30 bg-[#B42318]/10 text-[#B42318]'
                          : spread < -1
                          ? 'border border-[#B45309]/30 bg-[#B45309]/10 text-[#B45309]'
                          : 'border border-[#D9E0E8] bg-[#F8FAFC] text-[#667085]'
                      }`}
                    >
                      {spread > 0 ? `+${spread.toFixed(2)}%` : `${spread.toFixed(2)}%`}
                    </div>
                  </div>

                  {/* Contract Address Row with Copy */}
                  <div className="flex items-center justify-between text-[11px] mb-3">
                    <span className="rounded-md border border-[#D9E0E8] bg-[#F8FAFC] px-2 py-0.5 font-medium text-[#667085]">
                      {stock.sector}
                    </span>
                    <div className="flex items-center gap-1 font-mono text-[#667085]">
                      <span>
                        {stock.contractAddress
                          ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}`
                          : '—'}
                      </span>
                      {stock.contractAddress && (
                        <button
                          type="button"
                          onClick={() => handleCopy(stock.contractAddress)}
                          className="rounded p-1 text-[#667085] hover:bg-[#0000FF]/10 hover:text-[#0000FF] transition-colors"
                          title="Copy address"
                        >
                          {isCopied ? <Check size={12} className="text-[#15803D]" /> : <Copy size={12} />}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3 Layer Price Rows */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/[0.05] px-3 py-1.5">
                      <span className="text-[11px] font-medium text-[#0000FF]">Layer 1 (24/7 DEX)</span>
                      <span className="font-mono font-bold text-sm text-[#0000FF] tabular-nums">{formatUsd(dexP)}</span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] px-3 py-1.5">
                      <span className="text-[11px] font-medium text-[#667085]">Layer 2 (Wall St Close)</span>
                      <span className="font-mono font-semibold text-sm text-[#111827] tabular-nums">{formatUsd(oracleP)}</span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] px-3 py-1.5">
                      <span className="text-[11px] font-medium text-[#667085]">Layer 3 (Aave Oracle)</span>
                      <span className="font-mono font-semibold text-sm text-[#111827] tabular-nums">{formatUsd(oracleP)}</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Row */}
                <div className="mt-4 pt-3 border-t border-[#D9E0E8] flex items-center justify-between">
                  <span className="text-[11px] text-[#667085]">
                    Max LTV: <strong className="text-[#111827]">{cfPct}%</strong>
                  </span>
                  <Link
                    href={`/?simStock=${encodeURIComponent(sym)}&simGap=${encodeURIComponent(Math.max(4, Math.abs(spread || 8)))}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C4CDD8] bg-white px-2.5 py-1 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:bg-[#0000FF] hover:text-white active:scale-[0.98]"
                  >
                    <span>Simulate Gap</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border-2 border-[#C4CDD8] bg-white p-3.5 shadow-xs">
          <span className="text-xs text-[#667085]">
            Page <strong className="text-[#111827]">{currentPage}</strong> of <strong className="text-[#111827]">{totalPages}</strong> ({filteredStocks.length} stocks total)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#C4CDD8] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#C4CDD8] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
