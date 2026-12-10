'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  LayoutGrid,
  List,
  Lock,
  Search,
  Zap,
} from 'lucide-react';
import type { BaseTokenizedStock, RadarPayload } from '@/lib/serverData';

interface StockPriceTerminalProps {
  stocks: BaseTokenizedStock[];
  reserves: RadarPayload['reserves'];
}

function formatUsd(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val) || val <= 0) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(val);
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
  const [clockTick, setClockTick] = useState(0);
  const itemsPerPage = 12;

  useEffect(() => {
    const id = setInterval(() => setClockTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const handleCopy = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedAddress(address);
      setTimeout(() => setCopiedAddress(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const reserveMap = useMemo(() => {
    return new Map((reserves || []).map((r) => [r.symbol.toUpperCase(), r]));
  }, [reserves]);

  const counts = useMemo(() => {
    const all = stocks?.length ?? 0;
    const minted = stocks?.filter((s) => s.isMinted).length ?? 0;
    const aave = stocks?.filter((s) => s.isAaveReserve).length ?? 0;
    return { all, minted, aave };
  }, [stocks]);

  const filteredStocks = useMemo(() => {
    return (stocks || [])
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
    void clockTick;
    // Official NYSE/NASDAQ full-day market holidays (2026-2027 YYYY-MM-DD in ET)
    const US_EQUITY_HOLIDAYS: Record<string, string> = {
      '2026-01-01': "New Year's Day",
      '2026-01-19': 'Martin Luther King Jr. Day',
      '2026-02-16': "Presidents' Day",
      '2026-04-03': 'Good Friday',
      '2026-05-25': 'Memorial Day',
      '2026-06-19': 'Juneteenth National Independence Day',
      '2026-07-03': 'Independence Day (Observed)',
      '2026-09-07': 'Labor Day',
      '2026-11-26': 'Thanksgiving Day',
      '2026-12-25': 'Christmas Day',
      '2027-01-01': "New Year's Day",
      '2027-01-18': 'Martin Luther King Jr. Day',
      '2027-02-15': "Presidents' Day",
      '2027-03-26': 'Good Friday',
      '2027-05-31': 'Memorial Day',
      '2027-06-18': 'Juneteenth National Independence Day (Observed)',
      '2027-07-05': 'Independence Day (Observed)',
      '2027-09-06': 'Labor Day',
      '2027-11-25': 'Thanksgiving Day',
      '2027-12-24': 'Christmas Day (Observed)',
    };
    const US_EARLY_CLOSE_DAYS = new Set(['2026-11-27', '2026-12-24', '2027-11-26']);

    const toEtYmd = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dayNum = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${dayNum}`;
    };

    try {
      const now = new Date();
      const estString = now.toLocaleString('en-US', { timeZone: 'America/New_York' });
      const estDate = new Date(estString);
      const day = estDate.getDay();
      const hours = estDate.getHours();
      const minutes = estDate.getMinutes();
      const timeInMinutes = hours * 60 + minutes;
      const ymd = toEtYmd(estDate);
      const holidayName = US_EQUITY_HOLIDAYS[ymd] || null;
      const isEarlyClose = US_EARLY_CLOSE_DAYS.has(ymd);
      const closeMinutes = isEarlyClose ? 780 : 960; // 1:00 PM ET early close vs 4:00 PM ET

      const isWeekend = day === 0 || day === 6;
      const isHoliday = Boolean(holidayName);
      const isTradingDay = !isWeekend && !isHoliday;
      const isRegularHours = isTradingDay && timeInMinutes >= 570 && timeInMinutes < closeMinutes;
      const isPreMarket = isTradingDay && timeInMinutes >= 240 && timeInMinutes < 570;
      const isAfterHours = isTradingDay && timeInMinutes >= closeMinutes && timeInMinutes < 1200;
      const isClosed = !isTradingDay || (!isRegularHours && !isPreMarket && !isAfterHours);

      let sessionName = 'Regular Trading (NYSE / NASDAQ)';
      let sessionTone: 'open' | 'warn' | 'muted' = 'open';
      if (isHoliday) {
        sessionName = `US Equity Holiday (${holidayName})`;
        sessionTone = 'warn';
      } else if (isWeekend) {
        sessionName = 'Weekend Market Closed';
        sessionTone = 'warn';
      } else if (isPreMarket) {
        sessionName = 'Pre-Market Trading';
        sessionTone = 'warn';
      } else if (isAfterHours) {
        sessionName = isEarlyClose ? 'After-Hours (1:00 PM ET Early Close)' : 'After-Hours Trading';
        sessionTone = 'muted';
      } else if (isEarlyClose && isRegularHours) {
        sessionName = 'Regular Trading (1:00 PM ET Early Close)';
      }

      // Compute exact next market open (9:30 AM ET skipping weekends & US holidays)
      const nextOpen = new Date(estDate);
      if (isTradingDay && timeInMinutes < 570) {
        nextOpen.setHours(9, 30, 0, 0);
      } else {
        nextOpen.setHours(9, 30, 0, 0);
        for (let i = 1; i <= 10; i++) {
          const cand = new Date(nextOpen);
          cand.setDate(nextOpen.getDate() + i);
          const cd = cand.getDay();
          const cYmd = toEtYmd(cand);
          if (cd !== 0 && cd !== 6 && !US_EQUITY_HOLIDAYS[cYmd]) {
            nextOpen.setTime(cand.getTime());
            break;
          }
        }
      }

      const diffMs = Math.max(0, nextOpen.getTime() - estDate.getTime());
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const countdownText = isRegularHours
        ? isEarlyClose
          ? 'Active Session (Closes 1:00 PM ET)'
          : 'Active Wall Street Session'
        : `${Math.floor(diffHours / 24)}d ${diffHours % 24}h ${diffMinutes}m to Next Open (9:30 AM ET)`;

      return {
        isRegularHours,
        isWeekend,
        isClosed,
        sessionName,
        sessionTone,
        countdownText,
        estTimeFormatted:
          estDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) + ' ET',
      };
    } catch {
      return {
        isRegularHours: false,
        isWeekend: true,
        isClosed: true,
        sessionName: 'Weekend Market Closed',
        sessionTone: 'warn' as const,
        countdownText: 'Weekend Session',
        estTimeFormatted: 'Weekend',
      };
    }
  }, [clockTick]);

  const hasSourceData = Array.isArray(stocks) && stocks.length > 0;

  return (
    <div className="flex flex-col gap-6">
      {/* ── B. Live 24/7 vs 24/5 Telemetry Panel (Non-interactive) ──────────── */}
      <section
        aria-label="Live 24/7 versus 24/5 pricing telemetry"
        className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-5 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#15120F] bg-[#FBF3E1] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0000FF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0000FF] animate-pulse" />
              LIVE 24/7 VS 24/5 TELEMETRY
            </span>
            <span
              suppressHydrationWarning
              className="font-mono text-xs font-bold text-[#15120F] tabular-nums"
            >
              {marketStatus.estTimeFormatted}
            </span>
          </div>

          <span
            suppressHydrationWarning
            className="rounded-md border border-[#15120F] bg-[#FBF3E1] px-2.5 py-1 font-mono text-[11px] font-bold text-[#0000FF] tabular-nums"
          >
            {marketStatus.countdownText}
          </span>
        </div>

        {/* Clearly separated 4-column status grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E6DAC4] pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Current Wall Street Session */}
          <div className="rounded-lg border border-[#15120F]/20 bg-[#FBF3E1] px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
              Wall Street Session
            </span>
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  marketStatus.sessionTone === 'open'
                    ? 'bg-[#0E9A52]'
                    : marketStatus.sessionTone === 'warn'
                    ? 'bg-[#9E6A00]'
                    : 'bg-[#6D6558]'
                }`}
              />
              <span
                suppressHydrationWarning
                className={`text-xs font-bold ${
                  marketStatus.sessionTone === 'open'
                    ? 'text-[#0E9A52]'
                    : marketStatus.sessionTone === 'warn'
                    ? 'text-[#9E6A00]'
                    : 'text-[#15120F]'
                }`}
              >
                {marketStatus.sessionName}
              </span>
            </div>
          </div>

          {/* 2. Layer 1: 24/7 DEX Status */}
          <div className="rounded-lg border border-[#15120F]/20 bg-[#FBF3E1] px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
              Layer 1 · 24/7 DEX
            </span>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#0E9A52]" />
              <span className="text-xs font-bold text-[#15120F]">
                Aerodrome DEX · <span className="text-[#0000FF]">24/7/365 Live</span>
              </span>
            </div>
          </div>

          {/* 3. Layer 2: Traditional Market Status */}
          <div className="rounded-lg border border-[#15120F]/20 bg-[#FBF3E1] px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
              Layer 2 · TradFi Market
            </span>
            <div className="mt-1 flex items-center gap-1.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  marketStatus.isRegularHours ? 'bg-[#0E9A52]' : 'bg-[#9E6A00]'
                }`}
              />
              <span
                suppressHydrationWarning
                className={`text-xs font-bold ${
                  marketStatus.isRegularHours ? 'text-[#0E9A52]' : 'text-[#9E6A00]'
                }`}
              >
                Wall St · {marketStatus.isRegularHours ? 'Open (NYSE / NASDAQ)' : 'Market Closed'}
              </span>
            </div>
          </div>

          {/* 4. Layer 3: Chainlink / Aave Oracle Status */}
          <div className="rounded-lg border border-[#15120F]/20 bg-[#FBF3E1] px-3.5 py-2.5">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
              Layer 3 · Aave V4 Oracle
            </span>
            <div className="mt-1 flex items-center gap-1.5">
              {marketStatus.isRegularHours ? (
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#0E9A52]" />
              ) : (
                <Lock size={12} className="shrink-0 text-[#9E6A00]" />
              )}
              <span
                suppressHydrationWarning
                className={`text-xs font-bold ${
                  marketStatus.isRegularHours ? 'text-[#0E9A52]' : 'text-[#9E6A00]'
                }`}
              >
                Chainlink · {marketStatus.isRegularHours ? 'Live Feeds Active' : 'Frozen at Close'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── C. Oracle Mechanics Strip (Non-interactive) ─────────────────────── */}
      <section
        aria-label="Oracle mechanics specification"
        className="flex flex-col gap-2 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] px-4 py-3.5 shadow-[2px_2px_0_#15120F] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-md border border-[#15120F] bg-[#FBF3E1] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0000FF]">
            ORACLE MECHANICS
          </span>
          <span className="text-xs font-medium text-[#15120F]">
            Aave V4 Spoke references Chainlink push feeds on Base. Heartbeat:{' '}
            <strong className="font-mono tabular-nums">24 Hours</strong> · Deviation Threshold:{' '}
            <strong className="font-mono tabular-nums">0.50%</strong>.
          </span>
        </div>
        <span className="font-mono text-[11px] font-semibold text-[#6D6558]">
          Feeds unfreeze and snap on Monday 9:30:00 AM ET opening bell.
        </span>
      </section>

      {/* ── D. Stock Category Tabs & Filters ────────────────────────────────── */}
      <section
        aria-label="Stock category tabs, search, and layout filters"
        className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-5 shadow-[2px_2px_0_#15120F] space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Category Scope Tabs */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setFilterMode('minted');
                setCurrentPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                filterMode === 'minted'
                  ? 'border border-[#15120F] bg-[#0000FF] text-white shadow-xs'
                  : 'text-[#6D6558] hover:bg-[#FFFAF0] hover:text-[#15120F]'
              }`}
            >
              Minted on Base ({counts.minted})
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode('aave');
                setCurrentPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                filterMode === 'aave'
                  ? 'border border-[#15120F] bg-[#0000FF] text-white shadow-xs'
                  : 'text-[#6D6558] hover:bg-[#FFFAF0] hover:text-[#15120F]'
              }`}
            >
              Aave V4 Collateral ({counts.aave})
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode('all');
                setCurrentPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                filterMode === 'all'
                  ? 'border border-[#15120F] bg-[#0000FF] text-white shadow-xs'
                  : 'text-[#6D6558] hover:bg-[#FFFAF0] hover:text-[#15120F]'
              }`}
            >
              All Equities ({counts.all})
            </button>
          </div>

          {/* Layout Toggle + Dynamic Count */}
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="rounded-md border border-[#15120F]/30 bg-[#FBF3E1] px-2.5 py-1 text-xs font-medium text-[#6D6558]">
              Showing{' '}
              <strong className="font-mono font-bold text-[#15120F] tabular-nums">
                {filteredStocks.length}
              </strong>{' '}
              {filteredStocks.length === 1 ? 'asset' : 'assets'}
            </span>

            <div className="flex rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setLayoutView('table')}
                aria-label="Table view"
                aria-pressed={layoutView === 'table'}
                className={`rounded-md p-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                  layoutView === 'table'
                    ? 'border border-[#15120F] bg-[#0000FF] text-white shadow-xs'
                    : 'text-[#6D6558] hover:text-[#15120F]'
                }`}
                title="Table view"
              >
                <List size={15} />
              </button>
              <button
                type="button"
                onClick={() => setLayoutView('grid')}
                aria-label="Grid view"
                aria-pressed={layoutView === 'grid'}
                className={`rounded-md p-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                  layoutView === 'grid'
                    ? 'border border-[#15120F] bg-[#0000FF] text-white shadow-xs'
                    : 'text-[#6D6558] hover:text-[#15120F]'
                }`}
                title="Grid view"
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Search & Sector Filters */}
        <div className="flex flex-col gap-3 border-t border-[#E6DAC4] pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'all', label: 'All Sectors' },
              { id: 'AI & Chips', label: 'AI & Chips' },
              { id: 'Tech Giants', label: 'Tech Giants' },
              { id: 'Crypto & Disruptive', label: 'Crypto & Disruptive' },
              { id: 'Consumer & EV', label: 'Consumer & EV' },
              { id: 'Healthcare', label: 'Healthcare' },
            ].map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSelectedSector(id);
                  setCurrentPage(1);
                }}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                  selectedSector === id
                    ? 'border-2 border-[#15120F] bg-[#0000FF] font-bold text-white shadow-[2px_2px_0_#15120F]'
                    : 'border border-[#15120F] bg-[#FFFAF0] font-semibold text-[#6D6558] hover:bg-[#F5EEDB] hover:text-[#15120F]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6D6558]"
            />
            <input
              id="terminal-search-input"
              name="terminalSearch"
              aria-label="Search ticker, company name, or Base contract"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search ticker, company, or 0x address…"
              className="w-full rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] py-2 pl-9 pr-3 text-xs text-[#15120F] placeholder-[#6D6558] shadow-[2px_2px_0_#15120F] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
            />
          </div>
        </div>
      </section>

      {/* ── G. Empty / Missing Source Data State OR Content Views ─────────────── */}
      {!hasSourceData ? (
        <div
          role="status"
          className="rounded-xl border-2 border-dashed border-[#15120F] bg-[#FFFAF0] p-12 text-center shadow-[2px_2px_0_#15120F]"
        >
          <Search className="mx-auto mb-2.5 text-[#6D6558]" size={24} />
          <p className="text-sm font-bold text-[#15120F]">
            Stock pricing catalog is currently unavailable.
          </p>
          <p className="mt-1 text-xs text-[#6D6558]">
            Onchain Base reserve telemetry or the tokenized equity dataset could not be loaded. Refresh the page to retry.
          </p>
        </div>
      ) : filteredStocks.length === 0 ? (
        <div
          role="status"
          className="rounded-xl border-2 border-dashed border-[#15120F] bg-[#FFFAF0] p-12 text-center shadow-[2px_2px_0_#15120F]"
        >
          <Search className="mx-auto mb-2.5 text-[#6D6558]" size={24} />
          <p className="text-sm font-bold text-[#15120F]">
            {searchQuery.trim()
              ? `No tokenized stocks match "${searchQuery.trim()}"`
              : `No tokenized stocks match ${selectedSector === 'all' ? 'the current filter' : selectedSector} in ${
                  filterMode === 'aave'
                    ? 'Aave V4 Collateral'
                    : filterMode === 'minted'
                    ? 'Minted on Base'
                    : 'All Equities'
                }.`}
          </p>
          <p className="mt-1 text-xs text-[#6D6558]">
            Try clearing your search, choosing &ldquo;All Sectors&rdquo;, or switching category tabs above.
          </p>
        </div>
      ) : layoutView === 'table' ? (
        /* ── E. STOCK COMPARISON TABLE (Highest Priority) ───────────────────── */
        <div className="overflow-hidden rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#15120F] bg-[#FBF3E1] text-[10px] font-bold uppercase tracking-wider text-[#15120F]">
                <tr>
                  <th scope="col" className="px-3.5 py-3">
                    Stock Asset
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Base Contract
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap text-[#0000FF]">
                    Layer 1: 24/7 DEX
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap text-[#9E6A00]">
                    Layer 2: TradFi
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap text-[#E0353A]">
                    Layer 3: Oracle
                  </th>
                  <th scope="col" className="px-3 py-3 text-center whitespace-nowrap">
                    DEX vs. Oracle
                  </th>
                  <th scope="col" className="px-3 py-3 whitespace-nowrap">
                    Supply &amp; CF
                  </th>
                  <th scope="col" className="px-3.5 py-3 text-right whitespace-nowrap">
                    Defense Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DAC4] bg-[#FFFAF0]">
                {currentStocks.map((stock) => {
                  const sym = stock.symbol;
                  const res = reserveMap.get(sym.toUpperCase());
                  const oracleP = res?.oraclePriceUsd ?? stock.oraclePriceUsd ?? null;
                  const tradfiP = stock.tradfiPriceUsd ?? oracleP;
                  const dexP = stock.dexPriceUsd ?? null;
                  const hasBothPrices = Boolean(dexP && dexP > 0 && oracleP && oracleP > 0);
                  const spread = hasBothPrices
                    ? stock.dexVsOracleSpreadPct ?? (((dexP as number) - (oracleP as number)) / (oracleP as number)) * 100
                    : null;
                  const cfPct = res ? Math.round(res.collateralFactorBps / 100) : null;
                  const isCopied = copiedAddress === stock.contractAddress;

                  return (
                    <tr
                      key={stock.contractAddress || sym}
                      className="transition-colors duration-150 hover:bg-[#FBF3E1]/75"
                    >
                      {/* Stock Asset */}
                      <td className="px-3.5 py-3">
                        <div className="flex items-center gap-2.5">
                          {stock.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={stock.iconUrl}
                              alt=""
                              className="h-8 w-8 shrink-0 rounded-full border border-[#15120F] bg-[#FBF3E1] object-contain p-0.5"
                            />
                          ) : (
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF]">
                              {sym.slice(0, 2)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-sm text-[#15120F]">{sym}</span>
                              {stock.isAaveReserve && (
                                <span className="whitespace-nowrap rounded-md border border-[#15120F] bg-[#0E9A52] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                                  Aave Spoke
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <span
                                className="max-w-[125px] truncate text-[11px] text-[#6D6558]"
                                title={stock.name}
                              >
                                {stock.name}
                              </span>
                              <span className="whitespace-nowrap rounded border border-[#15120F]/25 bg-[#FBF3E1] px-1.5 py-0.2 font-mono text-[9px] font-semibold text-[#6D6558]">
                                {stock.sector}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Base Contract */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1 font-mono text-xs text-[#6D6558]">
                          <span>
                            {stock.contractAddress
                              ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}`
                              : '—'}
                          </span>
                          {stock.contractAddress && (
                            <button
                              type="button"
                              onClick={() => void handleCopy(stock.contractAddress)}
                              className="rounded-md border border-transparent p-1 text-[#6D6558] transition-colors hover:border-[#15120F]/30 hover:bg-[#FBF3E1] hover:text-[#15120F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
                              title="Copy Base contract address"
                              aria-label={`Copy ${sym} Base contract address`}
                            >
                              {isCopied ? (
                                <Check size={12} className="text-[#0E9A52]" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Layer 1: 24/7 DEX Price */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-mono text-sm font-bold text-[#0000FF] tabular-nums">
                          {formatUsd(dexP)}
                        </div>
                        {dexP && dexP > 0 ? (
                          <div className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-[#0E9A52]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#0E9A52]" />
                            <span>24/7 DEX Live</span>
                          </div>
                        ) : (
                          <div className="mt-0.5 text-[10px] text-[#8E8473]">No DEX pool</div>
                        )}
                      </td>

                      {/* Layer 2: TradFi Quote / Close */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-mono text-sm font-bold text-[#15120F] tabular-nums">
                          {formatUsd(tradfiP)}
                        </div>
                        <div className="mt-0.5 text-[10px] font-medium text-[#6D6558]">
                          {tradfiP && tradfiP > 0
                            ? marketStatus.isRegularHours
                              ? stock.tradfiPriceUsd
                                ? 'NYSE Live Quote'
                                : 'NYSE Open'
                              : marketStatus.isWeekend
                              ? 'Friday Settlement'
                              : 'Last Market Close'
                            : 'No TradFi feed'}
                        </div>
                      </td>

                      {/* Layer 3: Aave V4 Oracle */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-mono text-sm font-bold text-[#15120F] tabular-nums">
                          {formatUsd(oracleP)}
                        </div>
                        {oracleP && oracleP > 0 ? (
                          <div
                            className={`mt-0.5 flex items-center gap-1 text-[10px] font-bold ${
                              marketStatus.isRegularHours ? 'text-[#0E9A52]' : 'text-[#9E6A00]'
                            }`}
                          >
                            {!marketStatus.isRegularHours && <Lock size={10} />}
                            <span>{marketStatus.isRegularHours ? 'Live Updating' : 'Frozen Feed'}</span>
                          </div>
                        ) : (
                          <div className="mt-0.5 text-[10px] text-[#8E8473]">No oracle feed</div>
                        )}
                      </td>

                      {/* DEX vs. Oracle Spread */}
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        {spread == null ? (
                          <div>
                            <span className="inline-flex items-center rounded-md border border-[#15120F]/20 bg-[#FBF3E1] px-2 py-0.5 font-mono text-xs font-semibold text-[#6D6558] tabular-nums">
                              —
                            </span>
                            <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-[#8E8473]">
                              {oracleP && oracleP > 0 && !(dexP && dexP > 0) ? 'NO DEX POOL' : 'UNAVAILABLE'}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                                Math.abs(spread) >= 5 || spread < -4
                                  ? 'border-[#15120F] bg-[#E0353A]/15 text-[#E0353A]'
                                  : Math.abs(spread) >= 2 || spread < -1
                                  ? 'border-[#15120F] bg-[#FFC83D]/25 text-[#9E6A00]'
                                  : 'border-[#15120F]/30 bg-[#FBF3E1] text-[#15120F]'
                              }`}
                            >
                              {spread > 0 ? `+${spread.toFixed(2)}%` : `${spread.toFixed(2)}%`}
                            </span>
                            <div
                              className={`mt-0.5 text-[9px] font-bold uppercase tracking-wider ${
                                Math.abs(spread) >= 5
                                  ? 'text-[#E0353A]'
                                  : Math.abs(spread) >= 2
                                  ? 'text-[#9E6A00]'
                                  : 'text-[#6D6558]'
                              }`}
                            >
                              {Math.abs(spread) >= 5
                                ? 'CRITICAL DIVERGENCE'
                                : Math.abs(spread) >= 2
                                ? 'WATCH'
                                : 'IN SYNC'}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Supply & CF */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-[#15120F] tabular-nums">
                          {stock.totalSupply ? `${formatSupply(stock.totalSupply)} shares` : 'Catalog'}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#6D6558]">
                          Max LTV: <strong className="font-mono text-[#15120F] tabular-nums">{cfPct != null ? `${cfPct}%` : 'Non-Collateral'}</strong>
                        </div>
                      </td>

                      {/* Defense Action */}
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <Link
                          href={`/?simStock=${encodeURIComponent(sym)}&simGap=${encodeURIComponent(
                            Math.max(4, Math.abs(spread || 8))
                          )}`}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-2.5 py-1.5 text-xs font-bold text-white shadow-[1px_1px_0_#15120F] hover:shadow-[2px_2px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
                        >
                          <Zap size={11} />
                          <span>Simulate Gap</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ── F. STOCK GRID VIEW (Matching Market Radar Card Theme) ─────────── */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {currentStocks.map((stock) => {
            const sym = stock.symbol;
            const res = reserveMap.get(sym.toUpperCase());
            const oracleP = res?.oraclePriceUsd ?? stock.oraclePriceUsd ?? null;
            const tradfiP = stock.tradfiPriceUsd ?? oracleP;
            const dexP = stock.dexPriceUsd ?? null;
            const spread =
              dexP && dexP > 0 && oracleP && oracleP > 0
                ? stock.dexVsOracleSpreadPct ?? (((dexP as number) - (oracleP as number)) / (oracleP as number)) * 100
                : null;
            const cfPct = res ? Math.round(res.collateralFactorBps / 100) : null;
            const isCopied = copiedAddress === stock.contractAddress;

            return (
              <div
                key={stock.contractAddress || sym}
                data-testid={`terminal-stock-card-${sym}`}
                className="group relative flex flex-col justify-between rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-4 shadow-[2px_2px_0_#15120F] transition-all duration-200 ease-out hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <div>
                  {/* Top row: Icon + Ticker + Badge + Spread */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {stock.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={stock.iconUrl}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-full border border-[#15120F] bg-[#FBF3E1] object-contain p-0.5"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF]">
                          {sym.slice(0, 2)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm tracking-tight text-[#15120F]">
                            {sym}
                          </span>
                          {stock.isAaveReserve ? (
                            <span className="whitespace-nowrap rounded-md border border-[#15120F] bg-[#0E9A52] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                              Aave Spoke
                            </span>
                          ) : stock.isMinted ? (
                            <span className="whitespace-nowrap rounded-md border border-[#15120F] bg-[#0000FF] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                              Minted
                            </span>
                          ) : (
                            <span className="whitespace-nowrap rounded-md border border-[#15120F]/30 bg-[#FBF3E1] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#6D6558]">
                              Catalog
                            </span>
                          )}
                        </div>
                        <p className="max-w-[130px] truncate text-xs text-[#6D6558]" title={stock.name}>
                          {stock.name}
                        </p>
                      </div>
                    </div>

                    {spread == null ? (
                      <span className="shrink-0 rounded-md border border-[#15120F]/20 bg-[#FBF3E1] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#6D6558] tabular-nums">
                        {oracleP && oracleP > 0 && !(dexP && dexP > 0) ? 'No DEX' : '—'}
                      </span>
                    ) : (
                      <span
                        className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                          Math.abs(spread) >= 5 || spread < -4
                            ? 'border-[#15120F] bg-[#E0353A]/15 text-[#E0353A]'
                            : Math.abs(spread) >= 2 || spread < -1
                            ? 'border-[#15120F] bg-[#FFC83D]/25 text-[#9E6A00]'
                            : 'border-[#15120F]/30 bg-[#FBF3E1] text-[#15120F]'
                        }`}
                      >
                        {spread > 0 ? `+${spread.toFixed(2)}%` : `${spread.toFixed(2)}%`}
                      </span>
                    )}
                  </div>

                  {/* Sector & Contract Address Row */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#E6DAC4] pt-2.5 text-[11px]">
                    <span className="rounded-md border border-[#15120F]/30 bg-[#FBF3E1] px-2 py-0.5 text-[10px] font-bold text-[#6D6558]">
                      {stock.sector}
                    </span>
                    <div className="flex items-center gap-1 font-mono text-[#6D6558]">
                      <span>
                        {stock.contractAddress
                          ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}`
                          : '—'}
                      </span>
                      {stock.contractAddress && (
                        <button
                          type="button"
                          onClick={() => void handleCopy(stock.contractAddress)}
                          className="rounded p-1 text-[#6D6558] transition-colors hover:bg-[#FBF3E1] hover:text-[#15120F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
                          title="Copy Base contract address"
                          aria-label={`Copy ${sym} Base contract address`}
                        >
                          {isCopied ? <Check size={12} className="text-[#0E9A52]" /> : <Copy size={12} />}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3-Layer Price Comparison Wells */}
                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between rounded-lg border border-[#15120F]/30 bg-[#FBF3E1] px-3 py-1.5">
                      <span className="text-[11px] font-bold text-[#0000FF]">Layer 1 (24/7 DEX)</span>
                      <span className="font-mono text-sm font-bold text-[#0000FF] tabular-nums">
                        {formatUsd(dexP)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-[#15120F]/20 bg-[#FBF3E1] px-3 py-1.5">
                      <span className="text-[11px] font-semibold text-[#6D6558]">
                        {stock.tradfiPriceUsd && marketStatus.isRegularHours ? 'Layer 2 (NYSE Spot)' : 'Layer 2 (Wall St Close)'}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#15120F] tabular-nums">
                        {formatUsd(tradfiP)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-[#15120F]/20 bg-[#FBF3E1] px-3 py-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6D6558]">
                        {!marketStatus.isRegularHours && oracleP && oracleP > 0 ? (
                          <Lock size={10} className="text-[#9E6A00]" />
                        ) : null}
                        <span>Layer 3 (Aave Oracle)</span>
                      </span>
                      <span className="font-mono text-sm font-bold text-[#15120F] tabular-nums">
                        {formatUsd(oracleP)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Row */}
                <div className="mt-4 flex items-center justify-between border-t border-[#E6DAC4] pt-3">
                  <span className="text-[11px] font-medium text-[#6D6558]">
                    Max LTV: <strong className="font-mono font-bold text-[#15120F] tabular-nums">{cfPct != null ? `${cfPct}%` : 'Non-Collateral'}</strong>
                  </span>
                  <Link
                    href={`/?simStock=${encodeURIComponent(sym)}&simGap=${encodeURIComponent(
                      Math.max(4, Math.abs(spread ?? 8))
                    )}`}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-3 py-1.5 text-xs font-bold text-white shadow-[1px_1px_0_#15120F] hover:shadow-[2px_2px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
                  >
                    <Zap size={11} />
                    <span>Simulate Gap</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Pagination Bar (Matching Market Radar) ──────────────────────────── */}
      {filteredStocks.length > 0 && totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-4 shadow-[2px_2px_0_#15120F] sm:flex-row">
          <div className="text-xs text-[#6D6558]">
            Showing{' '}
            <strong className="font-mono font-bold text-[#15120F] tabular-nums">
              {(currentPage - 1) * itemsPerPage + 1}
            </strong>
            –
            <strong className="font-mono font-bold text-[#15120F] tabular-nums">
              {Math.min(currentPage * itemsPerPage, filteredStocks.length)}
            </strong>{' '}
            of{' '}
            <strong className="font-mono font-bold text-[#15120F] tabular-nums">
              {filteredStocks.length}
            </strong>{' '}
            tokenized stocks
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-3 py-1.5 text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] hover:bg-[#FBF3E1] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = i + 1;
                if (totalPages > 5 && currentPage > 3) {
                  pageNum = Math.min(currentPage - 2 + i, totalPages - (4 - i));
                }
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`h-8 w-8 rounded-lg font-mono text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                      currentPage === pageNum
                        ? 'border-2 border-[#15120F] bg-[#0000FF] text-white shadow-[2px_2px_0_#15120F]'
                        : 'border-2 border-[#15120F] bg-[#FFFAF0] text-[#15120F] shadow-[1px_1px_0_#15120F] hover:bg-[#FBF3E1]'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              {totalPages > 5 && currentPage < totalPages - 2 && (
                <span className="px-1 text-xs text-[#6D6558]">…</span>
              )}
            </div>

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-3 py-1.5 text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] hover:bg-[#FBF3E1] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
