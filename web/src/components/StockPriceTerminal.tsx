'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  LayoutGrid,
  List,
  Search,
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
  const itemsPerPage = 12;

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

      return {
        isRegularHours,
        isWeekend,
        estTimeFormatted: estDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) + ' ET',
      };
    } catch {
      return { isRegularHours: false, isWeekend: true, estTimeFormatted: 'Weekend' };
    }
  }, []);

  return (
    <div className="space-y-5">
      {/* Live Market Clock & Layer Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#CBD5E1] bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="flex h-3 w-3 rounded-full bg-[#0052FF] animate-pulse" />
          <span className="text-xs font-bold text-[#0A0B0D] uppercase tracking-wider">
            Live 24/7 vs. 24/5 Layer Telemetry
          </span>
          <span className="text-xs text-[#64748B]">· {marketStatus.estTimeFormatted}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Layer 1 Status */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EBF2FF] px-2.5 py-1 text-[11px] font-medium text-[#1E40AF]">
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            <span>Layer 1 (DEX): <strong>24/7/365 Live</strong></span>
          </div>

          {/* Layer 2 Status */}
          <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
            marketStatus.isRegularHours
              ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
              : 'border-[#FEF08A] bg-[#FEF9C3] text-[#854D0E]'
          }`}>
            <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : 'bg-[#EAB308]'}`} />
            <span>Layer 2 (Wall St): <strong>{marketStatus.isRegularHours ? 'NYSE Open' : 'Weekend Closed'}</strong></span>
          </div>

          {/* Layer 3 Status */}
          <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
            marketStatus.isRegularHours
              ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
              : 'border-[#FED7AA] bg-[#FFEDD5] text-[#9A3412]'
          }`}>
            <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : 'bg-[#F97316]'}`} />
            <span>Layer 3 (Aave Oracle): <strong>{marketStatus.isRegularHours ? 'Live Feeds' : 'Frozen at Close'}</strong></span>
          </div>
        </div>
      </div>

      {/* Filter and View Controls */}
      <div className="rounded-xl border-2 border-[#CBD5E1] bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Scope Filter Tabs */}
          <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 text-xs">
            <button
              type="button"
              onClick={() => { setFilterMode('minted'); setCurrentPage(1); }}
              className={`rounded-md px-3 py-1 font-bold transition ${
                filterMode === 'minted' ? 'bg-[#0052FF] text-white shadow-2xs' : 'text-[#475569] hover:text-[#0A0B0D]'
              }`}
            >
              Minted on Base (72)
            </button>
            <button
              type="button"
              onClick={() => { setFilterMode('aave'); setCurrentPage(1); }}
              className={`rounded-md px-3 py-1 font-bold transition ${
                filterMode === 'aave' ? 'bg-[#0052FF] text-white shadow-2xs' : 'text-[#475569] hover:text-[#0A0B0D]'
              }`}
            >
              Aave V4 Collateral (8)
            </button>
            <button
              type="button"
              onClick={() => { setFilterMode('all'); setCurrentPage(1); }}
              className={`rounded-md px-3 py-1 font-bold transition ${
                filterMode === 'all' ? 'bg-[#0052FF] text-white shadow-2xs' : 'text-[#475569] hover:text-[#0A0B0D]'
              }`}
            >
              All Equities (358)
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-[#CBD5E1] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setLayoutView('table')}
                className={`rounded p-1 text-xs transition ${layoutView === 'table' ? 'bg-[#0052FF] text-white' : 'text-[#64748B] hover:text-[#0A0B0D]'}`}
                title="Table view"
              >
                <List size={16} />
              </button>
              <button
                type="button"
                onClick={() => setLayoutView('grid')}
                className={`rounded p-1 text-xs transition ${layoutView === 'grid' ? 'bg-[#0052FF] text-white' : 'text-[#64748B] hover:text-[#0A0B0D]'}`}
                title="Grid view"
              >
                <LayoutGrid size={16} />
              </button>
            </div>
            <span className="text-xs font-semibold text-[#64748B]">
              Showing {filteredStocks.length} assets
            </span>
          </div>
        </div>

        {/* Search & Sector Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1 border-t border-[#F1F5F9]">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Filter stock by ticker, name, or contract (e.g. NVDA, TSLA, AAPL, 0x...)..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 py-1.5 text-xs text-[#0A0B0D] placeholder-[#94A3B8] focus:border-[#0052FF] focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
            {['all', 'AI & Chips', 'Tech Giants', 'Crypto & Disruptive', 'Consumer & EV', 'Healthcare'].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => { setSelectedSector(sec); setCurrentPage(1); }}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 font-medium transition ${
                  selectedSector === sec
                    ? 'bg-[#EBF2FF] text-[#0052FF] font-bold border border-[#BFDBFE]'
                    : 'bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:text-[#0A0B0D]'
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
        <div className="overflow-x-auto rounded-xl border-2 border-[#CBD5E1] bg-white shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b-2 border-[#CBD5E1] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Stock Asset</th>
                <th className="px-4 py-3 text-[#0052FF]">Layer 1: 24/7 DEX Price</th>
                <th className="px-4 py-3 text-[#D97706]">Layer 2: TradFi Close</th>
                <th className="px-4 py-3 text-[#DC2626]">Layer 3: Aave V4 Oracle</th>
                <th className="px-4 py-3 text-center">DEX vs. Oracle Spread</th>
                <th className="px-4 py-3">Supply &amp; Collateral Factor</th>
                <th className="px-4 py-3 text-right">Defense Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {currentStocks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs text-[#64748B]">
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

                  return (
                    <tr key={sym} className="hover:bg-[#F8FAFC] transition">
                      {/* Asset */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EBF2FF] font-bold text-xs text-[#0052FF] border border-[#BFDBFE]">
                            {sym.slice(0, 2)}
                          </span>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#0A0B0D] text-sm">{sym}</span>
                              {stock.isAaveReserve && (
                                <span className="rounded bg-[#DCFCE7] px-1.5 py-0.2 font-mono text-[9px] font-bold text-[#166534]">
                                  AAVE SPOKE
                                </span>
                              )}
                              <span className="rounded bg-[#F1F5F9] px-1.5 py-0.2 font-mono text-[9px] text-[#64748B]">
                                {stock.sector}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#64748B] block truncate max-w-[160px]">
                              {stock.name}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Layer 1: 24/7 DEX */}
                      <td className="px-4 py-3">
                        <div className="font-bold text-sm text-[#0052FF]">{formatUsd(dexP)}</div>
                        <div className="flex items-center gap-1 text-[10px] text-[#22C55E]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                          <span>24/7 DEX Live</span>
                        </div>
                      </td>

                      {/* Layer 2: Wall St Close */}
                      <td className="px-4 py-3">
                        <div className="font-medium text-sm text-[#0A0B0D]">{formatUsd(oracleP)}</div>
                        <div className="text-[10px] text-[#64748B]">
                          {marketStatus.isRegularHours ? 'NYSE Open' : 'Friday Settlement'}
                        </div>
                      </td>

                      {/* Layer 3: Aave V4 Oracle */}
                      <td className="px-4 py-3">
                        <div className="font-medium text-sm text-[#0A0B0D]">{formatUsd(oracleP)}</div>
                        <div className={`text-[10px] font-semibold ${marketStatus.isRegularHours ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                          {marketStatus.isRegularHours ? 'Live Updating' : '🔒 Frozen Feed'}
                        </div>
                      </td>

                      {/* Spread */}
                      <td className="px-4 py-3 text-center">
                        <div
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-bold"
                          style={{
                            backgroundColor: spread < -4 ? '#FEE2E2' : spread < -1 ? '#FEF3C7' : '#F1F5F9',
                            color: spread < -4 ? '#DC2626' : spread < -1 ? '#D97706' : '#475569',
                          }}
                        >
                          {spread > 0 ? `+${spread.toFixed(2)}%` : `${spread.toFixed(2)}%`}
                        </div>
                        <div className="text-[9px] font-semibold mt-0.5 text-[#94A3B8]">
                          {Math.abs(spread) >= 5 ? 'CRITICAL DIVERGENCE' : Math.abs(spread) >= 2 ? 'WATCH' : 'IN SYNC'}
                        </div>
                      </td>

                      {/* Supply & CF */}
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold text-[#0A0B0D]">
                          {stock.totalSupply ? `${formatSupply(stock.totalSupply)} shares` : 'Catalog'}
                        </div>
                        <div className="text-[10px] text-[#64748B]">
                          Max LTV: <strong>{cfPct}%</strong>
                        </div>
                      </td>

                      {/* Defense CTA */}
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/?simStock=${encodeURIComponent(sym)}&simGap=${encodeURIComponent(Math.max(4, Math.abs(spread || 8)))}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#0052FF] bg-[#EBF2FF] px-2.5 py-1.5 text-xs font-bold text-[#0052FF] hover:bg-[#0052FF] hover:text-white transition"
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
      ) : (
        /* GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentStocks.map((stock) => {
            const sym = stock.symbol;
            const res = reserveMap.get(sym.toUpperCase());
            const oracleP = res?.oraclePriceUsd ?? stock.oraclePriceUsd ?? null;
            const dexP = stock.dexPriceUsd ?? oracleP;
            const spread = stock.dexVsOracleSpreadPct ?? 0;
            const cfPct = res ? Math.round(res.collateralFactorBps / 100) : 70;

            return (
              <div
                key={sym}
                className="rounded-xl border-2 border-[#CBD5E1] bg-white p-4 shadow-2xs hover:shadow-xs transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EBF2FF] font-bold text-sm text-[#0052FF] border border-[#BFDBFE]">
                        {sym.slice(0, 2)}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-base text-[#0A0B0D]">{sym}</span>
                          {stock.isAaveReserve && (
                            <span className="rounded bg-[#DCFCE7] px-1.5 py-0.2 font-mono text-[9px] font-bold text-[#166534]">
                              AAVE
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#64748B] block truncate max-w-[170px]">
                          {stock.name}
                        </span>
                      </div>
                    </div>

                    <div
                      className="rounded-md px-2 py-0.5 font-mono text-xs font-bold text-right"
                      style={{
                        backgroundColor: spread < -4 ? '#FEE2E2' : spread < -1 ? '#FEF3C7' : '#F1F5F9',
                        color: spread < -4 ? '#DC2626' : spread < -1 ? '#D97706' : '#475569',
                      }}
                    >
                      {spread > 0 ? `+${spread.toFixed(2)}%` : `${spread.toFixed(2)}%`}
                    </div>
                  </div>

                  {/* 3 Layer Price Rows */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1.5">
                      <span className="text-[11px] font-medium text-[#1E40AF]">Layer 1: 24/7 DEX Price</span>
                      <span className="font-bold text-sm text-[#0052FF]">{formatUsd(dexP)}</span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1.5">
                      <span className="text-[11px] font-medium text-[#64748B]">Layer 2: TradFi Close</span>
                      <span className="font-bold text-sm text-[#0A0B0D]">{formatUsd(oracleP)}</span>
                    </div>

                    <div className="flex items-center justify-between rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-2.5 py-1.5">
                      <span className="text-[11px] font-medium text-[#64748B]">Layer 3: Aave Oracle</span>
                      <span className="font-bold text-sm text-[#0A0B0D]">{formatUsd(oracleP)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex items-center justify-between">
                  <span className="text-[11px] text-[#64748B]">
                    Max LTV: <strong>{cfPct}%</strong>
                  </span>
                  <Link
                    href={`/?simStock=${encodeURIComponent(sym)}&simGap=${encodeURIComponent(Math.max(4, Math.abs(spread || 8)))}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#0052FF] bg-[#EBF2FF] px-3 py-1 text-xs font-bold text-[#0052FF] hover:bg-[#0052FF] hover:text-white transition"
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
        <div className="flex items-center justify-between rounded-xl border-2 border-[#CBD5E1] bg-white p-3 shadow-2xs">
          <span className="text-xs text-[#64748B]">
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({filteredStocks.length} stocks total)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0A0B0D] hover:bg-[#E2E8F0] disabled:opacity-40 transition"
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0A0B0D] hover:bg-[#E2E8F0] disabled:opacity-40 transition"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
