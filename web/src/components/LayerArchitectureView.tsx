'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Layers,
  Lock,
  Radio,
  Search,
  Shield,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { BaseTokenizedStock, RadarPayload } from '@/lib/serverData';

interface LayerArchitectureViewProps {
  stocks?: BaseTokenizedStock[];
  reserves?: RadarPayload['reserves'];
}

function formatUsd(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val) || val <= 0) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
}

export function LayerArchitectureView({ stocks = [], reserves = [] }: LayerArchitectureViewProps) {
  const [activeTab, setActiveTab] = useState<'prices' | 'matrix'>('prices');
  const [filterQuery, setFilterQuery] = useState('');
  const [filterSector, setFilterSector] = useState('all');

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

      return {
        isWeekend,
        isRegularHours,
        isPreMarket,
        isAfterHours,
        estTimeFormatted: estDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) + ' ET',
        dayName: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day],
      };
    } catch {
      return {
        isWeekend: false,
        isRegularHours: true,
        isPreMarket: false,
        isAfterHours: false,
        estTimeFormatted: '12:00 PM ET',
        dayName: 'Weekday',
      };
    }
  }, []);

  // Build the list of key tokenized stocks with prices across all 3 layers
  const trackedStocks = useMemo(() => {
    const reserveMap = new Map((reserves || []).map((r) => [r.symbol.toUpperCase(), r]));
    const fallbackList: Array<Partial<BaseTokenizedStock>> = [
      { symbol: 'NVDAc', name: 'NVIDIA Corporation', oraclePriceUsd: 164.20, dexPriceUsd: 164.20, sector: 'AI & Chips', dexVsOracleSpreadPct: 0.0 },
      { symbol: 'AAPLc', name: 'Apple Inc.', oraclePriceUsd: 356.48, dexPriceUsd: 356.48, sector: 'Tech Giants', dexVsOracleSpreadPct: 0.0 },
      { symbol: 'TSLAc', name: 'Tesla, Inc.', oraclePriceUsd: 389.91, dexPriceUsd: 389.91, sector: 'Consumer & EV', dexVsOracleSpreadPct: 0.0 },
      { symbol: 'GOOGLc', name: 'Alphabet Inc.', oraclePriceUsd: 299.99, dexPriceUsd: 299.99, sector: 'Tech Giants', dexVsOracleSpreadPct: 0.0 },
      { symbol: 'MSFTc', name: 'Microsoft Corporation', oraclePriceUsd: 523.19, dexPriceUsd: 523.19, sector: 'Tech Giants', dexVsOracleSpreadPct: 0.0 },
      { symbol: 'AMZNc', name: 'Amazon.com, Inc.', oraclePriceUsd: 268.46, dexPriceUsd: 268.46, sector: 'Tech Giants', dexVsOracleSpreadPct: 0.0 },
      { symbol: 'METAc', name: 'Meta Platforms, Inc.', oraclePriceUsd: 621.40, dexPriceUsd: 621.40, sector: 'Tech Giants', dexVsOracleSpreadPct: 0.0 },
      { symbol: 'SPCXc', name: 'SpaceX Tokenized Share', oraclePriceUsd: 141.55, dexPriceUsd: 141.55, sector: 'Crypto & Disruptive', dexVsOracleSpreadPct: 0.0 },
    ];

    const source = stocks && stocks.length > 0 ? stocks : fallbackList;

    return source
      .filter((s) => Boolean(s.symbol && (s.oraclePriceUsd || s.dexPriceUsd || reserveMap.has(s.symbol.toUpperCase()))))
      .filter((s) => {
        if (!filterQuery) return true;
        const q = filterQuery.toLowerCase();
        return s.symbol?.toLowerCase().includes(q) || s.name?.toLowerCase().includes(q);
      })
      .filter((s) => {
        if (filterSector === 'all') return true;
        return s.sector === filterSector;
      })
      .slice(0, 16);
  }, [stocks, reserves, filterQuery, filterSector]);

  return (
    <section aria-labelledby="asymmetry-heading" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs">
      {/* Header & Live Market Clock Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-[#E2E8F0] pb-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#0052FF] ring-4 ring-[#EBF2FF]/60">
            <Layers size={20} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 id="asymmetry-heading" className="text-base font-bold text-[#0A0B0D]">
                The 3-Layer Market Reality &amp; Real-Time Price Tracker
              </h2>
              <span className="rounded bg-[#0052FF] px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                Live Terminal
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              Live price tracking and spread monitoring across continuous onchain DEX pools, traditional Wall Street close, and frozen Aave oracles.
            </p>
          </div>
        </div>

        {/* Dynamic Status Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EBF2FF] px-2.5 py-1 text-[11px] font-medium text-[#1E40AF]">
            <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
            <span>Layer 1: <strong>24/7/365 Onchain Active</strong></span>
          </div>

          <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
            marketStatus.isRegularHours
              ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
              : marketStatus.isWeekend
              ? 'border-[#FECDD3] bg-[#FFE4E6] text-[#9F1239]'
              : 'border-[#FEF08A] bg-[#FEF9C3] text-[#854D0E]'
          }`}>
            <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : marketStatus.isWeekend ? 'bg-[#EF4444]' : 'bg-[#EAB308]'}`} />
            <span>Layer 2: <strong>{marketStatus.isRegularHours ? 'TradFi Open' : marketStatus.isWeekend ? 'Weekend Closed' : 'After-Hours'}</strong> ({marketStatus.estTimeFormatted})</span>
          </div>

          <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
            marketStatus.isRegularHours
              ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
              : 'border-[#FED7AA] bg-[#FFEDD5] text-[#9A3412]'
          }`}>
            <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : 'bg-[#F97316]'}`} />
            <span>Layer 3: <strong>{marketStatus.isRegularHours ? 'Spoke Oracle Live' : 'Oracle Frozen at Friday Close'}</strong></span>
          </div>
        </div>
      </div>

      {/* 3 Quick Intro Summary Cards */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs">
          <div className="flex items-center justify-between font-bold text-[#1E40AF]">
            <span>Layer 1: Onchain Token</span>
            <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-[#BFDBFE]">24/7</span>
          </div>
          <p className="mt-1 text-[#3B82F6] leading-relaxed">
            Trades continuously on Aerodrome DEX. Prices reprice instantly on weekend news while traditional brokerages are closed.
          </p>
        </div>

        <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs">
          <div className="flex items-center justify-between font-bold text-[#92400E]">
            <span>Layer 2: Wall St Custody</span>
            <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-[#FDE68A]">24/5</span>
          </div>
          <p className="mt-1 text-[#B45309] leading-relaxed">
            1:1 backed by real shares in Swiss bank vaults. NASDAQ &amp; DTCC halt strictly on Friday 4:00 PM ET. No weekend mints.
          </p>
        </div>

        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs">
          <div className="flex items-center justify-between font-bold text-[#991B1B]">
            <span>Layer 3: Aave V4 Oracle</span>
            <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-[#FECACA]">24/5 Frozen</span>
          </div>
          <p className="mt-1 text-[#DC2626] leading-relaxed">
            Chainlink feeds freeze prices over the weekend to prevent flash-loan exploits, causing Monday morning gap risk.
          </p>
        </div>
      </div>

      {/* Tab Switcher & Search Bar */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#F1F5F9] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('prices')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'prices'
                ? 'bg-[#0052FF] text-white shadow-xs'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
            }`}
          >
            <Activity size={13} />
            <span>Live 3-Layer Stock Price Tracker ({trackedStocks.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'matrix'
                ? 'bg-[#0052FF] text-white shadow-xs'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
            }`}
          >
            <Layers size={13} />
            <span>3-Layer System Matrix</span>
          </button>
        </div>

        {activeTab === 'prices' && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter ticker (e.g. NVDA, AAPL)..."
                className="rounded-lg border border-[#CBD5E1] bg-white pl-8 pr-3 py-1 text-xs text-[#0A0B0D] placeholder-[#94A3B8] focus:border-[#0052FF] focus:outline-hidden"
              />
            </div>
            <select
              value={filterSector}
              onChange={(e) => setFilterSector(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#0A0B0D] focus:border-[#0052FF] focus:outline-hidden"
            >
              <option value="all">All Sectors</option>
              <option value="AI & Chips">AI &amp; Chips</option>
              <option value="Tech Giants">Tech Giants</option>
              <option value="Consumer & EV">Consumer &amp; EV</option>
              <option value="Crypto & Disruptive">Crypto &amp; Space</option>
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: LIVE 3-LAYER STOCK PRICE TRACKER */}
      {activeTab === 'prices' && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Asset Ticker</th>
                <th className="px-4 py-3 text-[#0052FF]">Layer 1: 24/7 DEX Price</th>
                <th className="px-4 py-3 text-[#D97706]">Layer 2: TradFi Close</th>
                <th className="px-4 py-3 text-[#DC2626]">Layer 3: Aave V4 Oracle</th>
                <th className="px-4 py-3 text-center">DEX vs. Oracle Spread</th>
                <th className="px-4 py-3">Current Operational State</th>
                <th className="px-4 py-3 text-right">Quick Defense</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {trackedStocks.map((stock) => {
                const sym = stock.symbol || '';
                const reserve = reserves.find((r) => r.symbol.toUpperCase() === sym.toUpperCase());
                const oracleP = reserve?.oraclePriceUsd ?? stock.oraclePriceUsd ?? null;
                const dexP = stock.dexPriceUsd ?? oracleP;
                const spread = stock.dexVsOracleSpreadPct ?? 0;
                const cfPct = reserve ? Math.round(reserve.collateralFactorBps / 100) : 70;

                const isSpreadDivergent = Math.abs(spread) >= 2;
                const spreadBadge = Math.abs(spread) >= 5 ? 'CRITICAL' : Math.abs(spread) >= 2 ? 'WATCH' : 'NORMAL';

                return (
                  <tr key={sym} className="hover:bg-[#F8FAFC] transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] font-bold text-xs text-[#0052FF]">
                          {sym.slice(0, 2)}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#0A0B0D]">{sym}</span>
                            <span className="rounded bg-[#F1F5F9] px-1.5 py-0.2 font-mono text-[9px] text-[#64748B]">
                              CF: {cfPct}%
                            </span>
                          </div>
                          <span className="text-[11px] text-[#64748B] block truncate max-w-[140px]">
                            {stock.name || sym}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Layer 1 Price */}
                    <td className="px-4 py-3 font-semibold text-[#0052FF]">
                      <div>{formatUsd(dexP)}</div>
                      <span className="text-[10px] text-[#22C55E] flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" /> 24/7 DEX Live
                      </span>
                    </td>

                    {/* Layer 2 Price */}
                    <td className="px-4 py-3 font-medium text-[#475569]">
                      <div>{formatUsd(oracleP)}</div>
                      <span className="text-[10px] text-[#64748B]">
                        {marketStatus.isRegularHours ? 'NYSE Live' : 'Friday Close'}
                      </span>
                    </td>

                    {/* Layer 3 Price */}
                    <td className="px-4 py-3 font-medium text-[#475569]">
                      <div>{formatUsd(oracleP)}</div>
                      <span className={`text-[10px] font-semibold flex items-center gap-1 ${marketStatus.isRegularHours ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                        {marketStatus.isRegularHours ? (
                          'Oracle Active'
                        ) : (
                          <>
                            <Lock size={10} />
                            <span>Frozen Feed</span>
                          </>
                        )}
                      </span>
                    </td>

                    {/* Spread % */}
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-bold"
                        style={{
                          backgroundColor: spread < -4 ? '#FEE2E2' : spread < -1 ? '#FEF3C7' : '#F1F5F9',
                          color: spread < -4 ? '#DC2626' : spread < -1 ? '#D97706' : '#475569',
                        }}
                      >
                        {spread > 0 ? `+${spread.toFixed(2)}%` : `${spread.toFixed(2)}%`}
                      </div>
                      <div className="text-[9px] font-bold mt-0.5 text-[#94A3B8]">{spreadBadge}</div>
                    </td>

                    {/* Current Operational State */}
                    <td className="px-4 py-3">
                      <div className="text-[11px] text-[#475569]">
                        {isSpreadDivergent ? (
                          <span className="flex items-center gap-1 text-[#DC2626] font-semibold">
                            <AlertTriangle size={12} /> Divergence Alert
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[#16A34A] font-medium">
                            <CheckCircle2 size={12} /> Oracles in Sync
                          </span>
                        )}
                        <span className="text-[10px] text-[#94A3B8] block">
                          Base Spoke · Pool Active
                        </span>
                      </div>
                    </td>

                    {/* Quick Defense Action */}
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/?simStock=${encodeURIComponent(sym)}&simGap=${encodeURIComponent(Math.max(4, Math.abs(spread || 8)))}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#0052FF] bg-[#EBF2FF] px-2.5 py-1 text-[11px] font-bold text-[#0052FF] hover:bg-[#0052FF] hover:text-white transition"
                      >
                        <span>Simulate Gap</span>
                        <ArrowRight size={12} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: 3-LAYER SYSTEM MATRIX */}
      {activeTab === 'matrix' && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Architectural Dimension</th>
                <th className="px-4 py-3 text-[#0052FF]">Layer 1: Onchain Token (Base)</th>
                <th className="px-4 py-3 text-[#D97706]">Layer 2: TradFi Custody (Wall St)</th>
                <th className="px-4 py-3 text-[#DC2626]">Layer 3: Lending Oracle (Aave V4)</th>
                <th className="px-4 py-3 text-[#16A34A] bg-[#F0FDF4]">ShadowGuard Gap Solution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Trading Hours</td>
                <td className="px-4 py-3 font-medium text-[#1E40AF]">24/7/365 Non-stop (blocks every ~2s)</td>
                <td className="px-4 py-3 text-[#475569]">Mon–Fri 9:30 AM – 4:00 PM ET (Closed weekends)</td>
                <td className="px-4 py-3 text-[#475569]">Frozen Friday 8:00 PM – Monday 9:30 AM ET</td>
                <td className="px-4 py-3 font-medium text-[#166534] bg-[#F0FDF4]">24/7 Off-hours autonomous monitoring</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Primary Venue</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">Aerodrome DEX / Uniswap V3 (Base)</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">NASDAQ / NYSE / DTCC Clearing</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">Aave V4 MAG7_SPOKE Contract</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#166534] bg-[#F0FDF4]">Non-custodial GIVER Router</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Asset Form</td>
                <td className="px-4 py-3 text-[#475569]">ERC-20 token wrapper (e.g. NVDAc)</td>
                <td className="px-4 py-3 text-[#475569]">Physical shares held in Swiss bank vaults</td>
                <td className="px-4 py-3 text-[#475569]">Collateral balance securing USDC borrow</td>
                <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">Pre-authorized borrower USDC safety allowance</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Flash Loan Risk</td>
                <td className="px-4 py-3 text-[#DC2626]">High in shallow weekend pools ($10k-$50k)</td>
                <td className="px-4 py-3 text-[#475569]">Zero (TradFi lacks atomic composition)</td>
                <td className="px-4 py-3 text-[#16A34A] font-medium">Immune (frozen feeds ignore DEX swings)</td>
                <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">0% exploit risk (Keeper cannot steal funds)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Monday 9:30 AM ET Open</td>
                <td className="px-4 py-3 text-[#475569]">Arbitrageurs align DEX price to Wall St</td>
                <td className="px-4 py-3 text-[#475569]">Opening cross auctions establish new gap price</td>
                <td className="px-4 py-3 text-[#DC2626] font-bold">Oracles snap in 1 block → Liquidation cascade!</td>
                <td className="px-4 py-3 font-bold text-[#166534] bg-[#F0FDF4]">Auto-repays debt in opening block (No penalty)</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* The ShadowGuard Resolution Callout + Docs Link */}
      <div className="mt-5 rounded-xl border-2 border-[#BFDBFE] bg-[#EBF2FF] p-4 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0052FF] text-white shrink-0 mt-0.5">
              <Shield size={16} />
            </span>
            <div>
              <h4 className="text-sm font-bold text-[#1E3A8A]">
                How ShadowGuard Resolves the 3-Layer Friction
              </h4>
              <p className="mt-0.5 text-xs text-[#1E40AF] leading-relaxed">
                When weekend news diverges Layer 1 DEX prices below the frozen Layer 3 oracle, ShadowGuard triggers pre-authorized USDC debt repayment via the non-custodial GIVER router in Monday&apos;s opening block, keeping Health Factors above 1.20 and preventing MEV liquidation penalties.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/docs"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0052FF] bg-white px-3 py-1.5 text-xs font-bold text-[#0052FF] hover:bg-[#F8FAFC] transition"
            >
              <BookOpen size={14} /> Full Docs
            </Link>
            <Link
              href="/guard"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0052FF] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0045D8] transition"
            >
              Configure Guard <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
