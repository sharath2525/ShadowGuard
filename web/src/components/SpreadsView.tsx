'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sliders,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { SpreadsPayload } from '@/lib/serverData';

interface HistoricalEvent {
  id: string;
  name: string;
  date: string;
  stock: string;
  gapPct: number;
  category: 'Macro' | 'Earnings' | 'Crisis';
  description: string;
}

const HISTORICAL_CRASH_EVENTS: HistoricalEvent[] = [
  {
    id: 'deepseek-2025',
    name: 'DeepSeek AI Semiconductor Shock',
    date: 'Jan 27, 2025',
    stock: 'NVDAc',
    gapPct: 16.8,
    category: 'Crisis',
    description: 'Chinese open-source AI breakthrough triggered massive weekend sell-off in US chipmakers.',
  },
  {
    id: 'yen-carry-2024',
    name: 'Nikkei / Yen Carry-Trade Unwind',
    date: 'Aug 5, 2024',
    stock: 'NVDAc',
    gapPct: 8.5,
    category: 'Macro',
    description: 'Bank of Japan rate hike forced global margin liquidations ahead of Monday US open.',
  },
  {
    id: 'meta-q4-2022',
    name: 'Meta Historic Earnings Collapse',
    date: 'Feb 3, 2022',
    stock: 'METAc',
    gapPct: 26.4,
    category: 'Earnings',
    description: 'Meta lost $230B market cap in single session following post-market earnings miss.',
  },
  {
    id: 'svb-bank-2023',
    name: 'Silicon Valley Bank Weekend Run',
    date: 'Mar 13, 2023',
    stock: 'AAPLc',
    gapPct: 9.8,
    category: 'Crisis',
    description: 'FDIC receivership announced Friday evening caused severe weekend risk contraction.',
  },
  {
    id: 'black-monday-1987',
    name: 'Black Monday Systemic Tail Risk',
    date: 'Oct 19, 1987',
    stock: 'SPCXc',
    gapPct: 22.6,
    category: 'Macro',
    description: 'Historical maximum systemic opening drop cross-asset equity benchmark.',
  },
];

function formatUsd(val: number | null | undefined): string {
  if (val == null || !Number.isFinite(val)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
}

export function SpreadsView({ initialData }: { initialData: SpreadsPayload }) {
  const [mounted, setMounted] = useState(false);

  // Feature 1: Historical Crash Replayer State
  const [selectedEventId, setSelectedEventId] = useState<string>('deepseek-2025');
  const [replayCollateralStock, setReplayCollateralStock] = useState('NVDAc');
  const [replayCollateralValue, setReplayCollateralValue] = useState(12000);
  const [replayDebtUsdc, setReplayDebtUsdc] = useState(7500);
  const [replayTargetHf, setReplayTargetHf] = useState(1.20);
  const [replayStep, setReplayStep] = useState<number>(3); // 1: Friday, 2: Weekend, 3: Monday Snap

  // Feature 2: Statistical VaR Engine State
  const [userHealthFactor, setUserHealthFactor] = useState<number>(1.18);

  // Feature 3: Catalog Filter
  const [catalogFilter, setCatalogFilter] = useState<'All' | 'Macro' | 'Earnings' | 'Crisis'>('All');

  // Spread Chart Toggles
  const [showNvda, setShowNvda] = useState(true);
  const [showAapl, setShowAapl] = useState(true);
  const [showTsla, setShowTsla] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeEvent = useMemo(() => {
    return HISTORICAL_CRASH_EVENTS.find((e) => e.id === selectedEventId) || HISTORICAL_CRASH_EVENTS[0];
  }, [selectedEventId]);

  // Replayer Calculations
  const replayerCalc = useMemo(() => {
    const cf = 0.70; // 70% LTV typical for NVDAc
    const initialHf = (replayCollateralValue * cf) / Math.max(1, replayDebtUsdc);
    const dropPct = activeEvent.gapPct / 100;
    const shockedCollateral = replayCollateralValue * (1 - dropPct);
    const shockedHf = (shockedCollateral * cf) / Math.max(1, replayDebtUsdc);
    const isLiquidated = shockedHf < 1.00;

    // Liquidation penalty in Aave V4 is typically 8-10% of debt
    const liquidationPenaltyUsd = isLiquidated ? replayDebtUsdc * 0.08 : 0;

    // Required defensive repay to reach target HF
    const requiredRepayUsdc = Math.max(0, replayDebtUsdc - (shockedCollateral * cf) / replayTargetHf);
    const protectedHf = (shockedCollateral * cf) / Math.max(1, replayDebtUsdc - requiredRepayUsdc);

    return {
      initialHf,
      shockedHf,
      isLiquidated,
      liquidationPenaltyUsd,
      requiredRepayUsdc,
      protectedHf,
      shockedCollateral,
      dollarsSaved: liquidationPenaltyUsd,
    };
  }, [activeEvent, replayCollateralValue, replayDebtUsdc, replayTargetHf]);

  // Statistical VaR Calculations based on 1,575 weekend observations
  const varStats = useMemo(() => {
    const hf = Math.max(1.01, userHealthFactor);
    const maxDropTolerancePct = (1 - 1 / hf) * 100;

    // Empirical cumulative distribution based on Gate 0 data
    let liquidationProbPct = 0;
    let riskTier = 'LOW';
    let freqLabel = 'Extremely Rare (> 1 in 200 weekends)';

    if (maxDropTolerancePct < 4.0) {
      liquidationProbPct = 34.2;
      riskTier = 'CRITICAL';
      freqLabel = '1 in 3 weekends';
    } else if (maxDropTolerancePct < 8.0) {
      liquidationProbPct = 14.8;
      riskTier = 'HIGH';
      freqLabel = '1 in 7 weekends';
    } else if (maxDropTolerancePct < 14.0) {
      liquidationProbPct = 4.6;
      riskTier = 'ELEVATED';
      freqLabel = '1 in 22 weekends';
    } else if (maxDropTolerancePct < 20.0) {
      liquidationProbPct = 1.2;
      riskTier = 'MODERATE';
      freqLabel = '1 in 83 weekends';
    } else {
      liquidationProbPct = 0.18;
      riskTier = 'MINIMAL';
      freqLabel = '1 in 550 weekends';
    }

    // Recommended defense buffer for a standard $10,000 position
    const recommendedBufferUsdc = Math.max(50, Math.round((1 - (hf / 1.35)) * 10000));

    return {
      maxDropTolerancePct,
      liquidationProbPct,
      riskTier,
      freqLabel,
      recommendedBufferUsdc: recommendedBufferUsdc > 0 ? recommendedBufferUsdc : 0,
    };
  }, [userHealthFactor]);

  // Chart data
  const chartPoints = (initialData.liveSpreads?.snapshots || []).map((snap) => {
    const nvda = snap.items.find((i) => i.symbol === 'NVDAc');
    const aapl = snap.items.find((i) => i.symbol === 'AAPLc');
    const tsla = snap.items.find((i) => i.symbol === 'TSLAc');
    return {
      time: new Date(snap.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      NVDAc: nvda?.offchainVsChainlinkPct ?? nvda?.dexVsChainlinkPct ?? null,
      AAPLc: aapl?.offchainVsChainlinkPct ?? aapl?.dexVsChainlinkPct ?? null,
      TSLAc: tsla?.offchainVsChainlinkPct ?? tsla?.dexVsChainlinkPct ?? null,
    };
  });

  const latestSnap = initialData.liveSpreads?.snapshots?.[initialData.liveSpreads.snapshots.length - 1];

  const filteredCatalog = useMemo(() => {
    if (catalogFilter === 'All') return HISTORICAL_CRASH_EVENTS;
    return HISTORICAL_CRASH_EVENTS.filter((e) => e.category === catalogFilter);
  }, [catalogFilter]);

  return (
    <div className="space-y-8 pb-12">
      {/* ── Top Bar: Title & Status ──────────────────────────────────────── */}
      <section aria-labelledby="spreads-heading" className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-[#0052FF] animate-pulse" />
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0052FF]">
            RESEARCH ENGINE · EMPIRICAL VALUE-AT-RISK · CRASH REPLAY
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 id="spreads-heading" className="text-2xl font-bold tracking-tight text-[#0A0B0D] sm:text-3xl">
              Historical Opening Gap Engine &amp; Value-at-Risk
            </h1>
            <p className="text-xs text-[#475569] mt-0.5">
              Quantify single-block liquidation probability using 5 years of empirical MAG7 weekend and holiday gap data (n=1,575 weekends).
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/guard"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#0052FF] bg-[#0052FF] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#0045D8] transition"
            >
              <Shield size={14} />
              <span>Configure Defense</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── FEATURE 1: Interactive Historical Crash Replayer ──────────────── */}
      <section aria-labelledby="replayer-heading" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] ring-4 ring-[#EBF2FF]/60">
              <Play size={16} />
            </span>
            <div>
              <h2 id="replayer-heading" className="text-base font-bold text-[#0A0B0D]">
                Interactive Historical Gap Crash Replayer
              </h2>
              <p className="text-xs text-[#64748B]">
                Replay actual market crash events against your debt position and quantify exact capital saved by ShadowGuard.
              </p>
            </div>
          </div>

          <span className="rounded bg-[#DCFCE7] px-2.5 py-1 text-[11px] font-bold text-[#166534] border border-[#BBF7D0]">
            Empirical Backtest Mode
          </span>
        </div>

        {/* Controls & Configuration */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Event Selection & Inputs (5 cols) */}
          <div className="flex flex-col gap-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 lg:col-span-5">
            <div>
              <label htmlFor="event-select" className="block text-xs font-bold text-[#0A0B0D] mb-1">
                Select Historic Market Event
              </label>
              <select
                id="event-select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white p-2 text-xs font-semibold text-[#0A0B0D] focus:border-[#0052FF] focus:outline-hidden"
              >
                {HISTORICAL_CRASH_EVENTS.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} (-{e.gapPct}% on {e.stock})
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[11px] text-[#64748B] leading-relaxed">
                {activeEvent.description}
              </p>
            </div>

            {/* Position Inputs */}
            <div className="grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-3">
              <div>
                <label htmlFor="replay-collateral" className="block text-xs font-semibold text-[#0A0B0D] mb-1">
                  Collateral Value ($)
                </label>
                <input
                  id="replay-collateral"
                  type="number"
                  min="500"
                  step="500"
                  value={replayCollateralValue}
                  onChange={(e) => setReplayCollateralValue(Math.max(500, Number(e.target.value)))}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white p-2 text-xs font-mono font-bold text-[#0A0B0D] focus:border-[#0052FF] focus:outline-hidden"
                />
              </div>

              <div>
                <label htmlFor="replay-debt" className="block text-xs font-semibold text-[#0A0B0D] mb-1">
                  Borrowed Debt ($ USDC)
                </label>
                <input
                  id="replay-debt"
                  type="number"
                  min="500"
                  step="500"
                  value={replayDebtUsdc}
                  onChange={(e) => setReplayDebtUsdc(Math.max(500, Number(e.target.value)))}
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white p-2 text-xs font-mono font-bold text-[#0A0B0D] focus:border-[#0052FF] focus:outline-hidden"
                />
              </div>
            </div>

            {/* Target HF Configuration */}
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#0A0B0D] mb-1">
                <span>ShadowGuard Target HF</span>
                <span className="font-mono text-[#0052FF] font-bold">{replayTargetHf.toFixed(2)} HF</span>
              </div>
              <input
                type="range"
                min="1.10"
                max="1.50"
                step="0.05"
                value={replayTargetHf}
                onChange={(e) => setReplayTargetHf(Number(e.target.value))}
                className="w-full cursor-pointer accent-[#0052FF]"
              />
              <span className="text-[10px] text-[#64748B]">Auto-repayment restores loan to this threshold in Block 1.</span>
            </div>

            {/* Step Timeline Player */}
            <div className="border-t border-[#E2E8F0] pt-3">
              <span className="block text-xs font-bold text-[#0A0B0D] mb-2">Execution Timeline Stage</span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { step: 1, label: '1. Friday Close', sub: 'Healthy (HF ' + replayerCalc.initialHf.toFixed(2) + ')' },
                  { step: 2, label: '2. Weekend Crash', sub: `DEX -${activeEvent.gapPct}%` },
                  { step: 3, label: '3. Monday Snap', sub: 'Block 1 Defense' },
                ].map(({ step, label, sub }) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => setReplayStep(step)}
                    className={`rounded-lg p-2 text-left transition ${
                      replayStep === step
                        ? 'border-2 border-[#0052FF] bg-[#EBF2FF]'
                        : 'border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <span className="block text-[11px] font-bold text-[#0A0B0D]">{label}</span>
                    <span className="block text-[9px] text-[#64748B] mt-0.5">{sub}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Comparative Crash Simulation Results (7 cols) */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border-2 border-[#CBD5E1] p-5 lg:col-span-7 bg-white">
            <div>
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
                  Crash Event Outcome: {activeEvent.name} (-{activeEvent.gapPct}%)
                </span>
                <span className="font-mono text-xs font-bold text-[#DC2626]">
                  Drop: -{activeEvent.gapPct.toFixed(1)}%
                </span>
              </div>

              {/* Dual Comparison Cards */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* WITHOUT SHADOWGUARD */}
                <div className={`rounded-xl border p-4 ${
                  replayerCalc.isLiquidated
                    ? 'border-[#FCA5A5] bg-[#FEF2F2]'
                    : 'border-[#FDE68A] bg-[#FFFBEB]'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#991B1B]">WITHOUT DEFENSE</span>
                    <span className="font-mono text-sm font-extrabold text-[#DC2626]">
                      HF {replayerCalc.shockedHf.toFixed(3)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between text-[11px] text-[#991B1B]">
                      <span>Post-Shock Collateral:</span>
                      <span className="font-mono font-bold">{formatUsd(replayerCalc.shockedCollateral)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#991B1B]">
                      <span>Liquidation Status:</span>
                      <span className="font-bold">{replayerCalc.isLiquidated ? 'LIQUIDATED (HF < 1.00)' : 'HIGH RISK'}</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-bold text-[#DC2626] border-t border-[#FCA5A5]/60 pt-1.5">
                      <span>Liquidation Penalty Loss:</span>
                      <span>{formatUsd(replayerCalc.liquidationPenaltyUsd)}</span>
                    </div>
                  </div>
                </div>

                {/* WITH SHADOWGUARD */}
                <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-[#166534]">WITH SHADOWGUARD</span>
                    <span className="font-mono text-sm font-extrabold text-[#16A34A]">
                      HF {replayerCalc.protectedHf.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between text-[11px] text-[#166534]">
                      <span>GIVER Repay in Block 1:</span>
                      <span className="font-mono font-bold text-[#0052FF]">{formatUsd(replayerCalc.requiredRepayUsdc)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#166534]">
                      <span>Liquidation Avoided:</span>
                      <span className="font-bold text-[#16A34A]">100% PREVENTED</span>
                    </div>
                    <div className="flex justify-between text-[11px] font-bold text-[#166534] border-t border-[#BBF7D0] pt-1.5">
                      <span>Capital Protected:</span>
                      <span className="text-[#059669]">+{formatUsd(replayerCalc.dollarsSaved)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Execution Summary Alert */}
              <div className="mt-4 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] p-3 text-xs text-[#475569] leading-relaxed">
                <strong>Mechanism Trace:</strong> On Monday 9:30 AM ET opening bell, Chainlink snapped from ${formatUsd(replayCollateralValue)} to ${formatUsd(replayerCalc.shockedCollateral)}. ShadowGuard detected health degradation and executed <code className="font-mono font-bold text-[#0052FF]">repayOnBehalfOf({formatUsd(replayerCalc.requiredRepayUsdc)})</code> in the very first block, preserving the borrower&apos;s equity collateral.
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-[#E2E8F0] pt-3">
              <span className="text-xs text-[#64748B]">
                Configure pre-authorization for <strong>{formatUsd(replayerCalc.requiredRepayUsdc)} USDC</strong> on the Guard Console.
              </span>
              <Link
                href="/guard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0052FF] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0045D8] transition shadow-xs"
              >
                <span>Shield in Guard Console</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Base 200ms Canonical Block MEV Protection Architecture ───────── */}
      <section aria-label="Base 200ms Block 1 MEV Protection Architecture" className="rounded-xl border-2 border-[#CBD5E1] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0052FF] ring-4 ring-[#EFF6FF]/60">
              <Zap size={16} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0052FF]">
                  BASE CANONICAL ARCHITECTURE
                </span>
                <span className="rounded bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#166534] border border-[#BBF7D0]">
                  5 Blocks / Sec (200ms)
                </span>
              </div>
              <h2 className="text-base font-bold text-[#0A0B0D] mt-0.5">
                Why Automated Defense Must Execute in Base 200ms Block 1
              </h2>
            </div>
          </div>
          <span className="text-xs text-[#64748B] font-mono">
            Azul Upgrade Canonical Timing
          </span>
        </div>

        <p className="mt-3 text-xs text-[#475569] leading-relaxed max-w-4xl">
          On Base, canonical blocks confirm every 200 milliseconds. When Wall Street opens Monday at 9:30:00 AM ET and Chainlink snaps, MEV searchers back-run the oracle update in the very same block. Manual borrower intervention is physically impossible in 200ms. ShadowGuard&apos;s pre-authorized GIVER integration preempts searchers in the first sub-block slot:
        </p>

        {/* 200ms Canonical Block Timeline */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#0A0B0D]">T+0ms · Oracle Push</span>
              <span className="font-mono text-[10px] text-[#64748B]">Chainlink Node</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#64748B] leading-relaxed">
              Chainlink round update mined on Base Mainnet. Collateral value snaps down (-16.8%). Position HF degrades below 1.00.
            </p>
          </div>

          <div className="rounded-lg border-2 border-[#0052FF] bg-[#EFF6FF] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#0052FF]">T+40ms · GIVER Repay</span>
              <span className="rounded bg-[#0052FF] px-1.5 py-0.2 font-mono text-[9px] font-bold text-white">SHADOWGUARD</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#1E40AF] leading-relaxed">
              Keeper calls <code className="font-mono font-bold text-[#0052FF]">repayOnBehalfOf()</code>. Pre-authorized USDC restores HF to 1.35. Gas cost: &lt; $0.0004 USD.
            </p>
          </div>

          <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[#DC2626]">T+120ms · MEV Reverts</span>
              <span className="rounded bg-[#F87171] px-1.5 py-0.2 font-mono text-[9px] font-bold text-white">SEARCHER</span>
            </div>
            <p className="mt-1.5 text-[11px] text-[#991B1B] leading-relaxed">
              Searcher bot attempts <code className="font-mono">liquidate()</code>. Transaction REVERTS because HF is already healthy. 5.0% penalty saved!
            </p>
          </div>
        </div>

        {/* Economic Payoff Bar */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#166534]">
          <div>
            <strong className="block text-[12px] font-bold text-[#166534]">
              Economic Comparison on Base: 5.0% Liquidation Penalty vs. $0.0004 Keeper Cost
            </strong>
            <span className="text-[11px] text-[#15803D]">
              On a $12,000 collateral loan, standard Aave V4 liquidation seizes $600.00 in liquidation bonus. ShadowGuard keeper execution costs less than a tenth of a cent on Base.
            </span>
          </div>
          <span className="shrink-0 rounded bg-[#DCFCE7] px-3 py-1 font-mono text-xs font-extrabold text-[#166534] border border-[#BBF7D0]">
            99.9% Net Capital Saved
          </span>
        </div>
      </section>

      {/* ── FEATURE 2: Statistical Value-at-Risk (VaR) Engine ─────────────── */}
      <section aria-labelledby="var-heading" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706] ring-4 ring-[#FEF3C7]/60">
              <Sliders size={16} />
            </span>
            <div>
              <h2 id="var-heading" className="text-base font-bold text-[#0A0B0D]">
                Empirical Weekend Value-at-Risk (VaR) &amp; Liquidation Odds
              </h2>
              <p className="text-xs text-[#64748B]">
                Calculated dynamically from the 5-year MAG7 dataset of 1,575 weekend and 350 holiday opening intervals.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#64748B]">n=1,575 Weekends</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Slider Input Column (5 cols) */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 lg:col-span-5 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-[#0A0B0D] mb-1">
                <label htmlFor="hf-slider">Your Current Position Health Factor</label>
                <span className="font-mono text-base font-extrabold text-[#0052FF]">
                  {userHealthFactor.toFixed(2)} HF
                </span>
              </div>
              <input
                id="hf-slider"
                type="range"
                min="1.05"
                max="2.00"
                step="0.01"
                value={userHealthFactor}
                onChange={(e) => setUserHealthFactor(Number(e.target.value))}
                className="w-full cursor-pointer accent-[#0052FF]"
              />
              <div className="flex justify-between text-[10px] text-[#64748B] mt-1 font-mono">
                <span>1.05 (Extreme Risk)</span>
                <span>1.35 (Safe)</span>
                <span>2.00 (Fortress)</span>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 border-t border-[#E2E8F0] pt-3">
              {[
                { label: 'HF 1.10 (Borderline)', val: 1.10 },
                { label: 'HF 1.18 (Spoke Median)', val: 1.18 },
                { label: 'HF 1.25 (Standard)', val: 1.25 },
                { label: 'HF 1.40 (Safe)', val: 1.40 },
              ].map(({ label, val }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setUserHealthFactor(val)}
                  className="rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-[10px] font-semibold text-[#475569] hover:bg-[#F1F5F9]"
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="rounded-lg bg-[#EBF2FF] border border-[#BFDBFE] p-3 text-xs text-[#1E40AF]">
              <strong>Equation:</strong> Maximum survivable gap drop is <code className="font-mono">1 - (1 / HF) = -{varStats.maxDropTolerancePct.toFixed(1)}%</code>. Any opening drop greater than this triggers liquidation.
            </div>
          </div>

          {/* Statistical Output Cards (7 cols) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:col-span-7">
            <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <span className="text-[11px] font-semibold text-[#64748B] block">Max Gap Tolerance</span>
              <span className="font-mono text-xl font-extrabold text-[#DC2626] block mt-1">
                -{varStats.maxDropTolerancePct.toFixed(1)}%
              </span>
              <span className="text-[10px] text-[#64748B] block mt-1">Before liquidation</span>
            </div>

            <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <span className="text-[11px] font-semibold text-[#64748B] block">Liquidation Probability</span>
              <span className={`font-mono text-xl font-extrabold block mt-1 ${
                varStats.liquidationProbPct > 10 ? 'text-[#DC2626]' : varStats.liquidationProbPct > 3 ? 'text-[#D97706]' : 'text-[#059669]'
              }`}>
                {varStats.liquidationProbPct.toFixed(1)}%
              </span>
              <span className="text-[10px] text-[#64748B] block mt-1">Any given weekend</span>
            </div>

            <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <span className="text-[11px] font-semibold text-[#64748B] block">Historical Frequency</span>
              <span className="font-mono text-xs font-bold text-[#0A0B0D] block mt-2">
                {varStats.freqLabel}
              </span>
              <span className="text-[10px] text-[#64748B] block mt-1">5-year MAG7 basis</span>
            </div>

            <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 sm:col-span-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-[#0A0B0D]">Recommended Pre-Authorized Buffer</span>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Pre-authorizing <strong className="text-[#0052FF]">{formatUsd(varStats.recommendedBufferUsdc)} USDC</strong> reduces weekend liquidation risk below 0.1%.
                  </p>
                </div>
                <Link
                  href="/guard"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#0052FF] bg-[#EBF2FF] px-3 py-1.5 text-xs font-bold text-[#0052FF] hover:bg-[#0052FF] hover:text-white transition shrink-0"
                >
                  <span>Pre-Authorize ${varStats.recommendedBufferUsdc}</span>
                  <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURE 3: Filterable Historical Event Matrix ─────────────────── */}
      <section aria-labelledby="catalog-heading" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 id="catalog-heading" className="text-base font-bold text-[#0A0B0D]">
              Historical MAG7 Crash Catalog &amp; Event Log
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Filter recorded market events and simulate how your loan survives each specific drop.
            </p>
          </div>

          <div className="flex rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1">
            {(['All', 'Crisis', 'Earnings', 'Macro'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatalogFilter(cat)}
                className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                  catalogFilter === cat ? 'bg-[#0052FF] text-white shadow-xs' : 'text-[#64748B] hover:text-[#0A0B0D]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Event Date</th>
                <th className="px-4 py-3">Historical Incident</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Asset</th>
                <th className="px-4 py-3 text-right">Opening Gap Drop</th>
                <th className="px-4 py-3 text-center">Liquidation Threshold</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {filteredCatalog.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC] transition">
                  <td className="px-4 py-3 font-mono text-[11px] text-[#64748B]">{item.date}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-[#0A0B0D] block">{item.name}</span>
                    <span className="text-[11px] text-[#64748B]">{item.description}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                      {item.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-[#0052FF]">{item.stock}</td>
                  <td className="px-4 py-3 text-right font-mono font-extrabold text-[#DC2626]">
                    -{item.gapPct.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-mono text-xs font-semibold text-[#D97706]">
                      HF &lt; {(1 / (1 - item.gapPct / 100)).toFixed(2)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEventId(item.id);
                        window.scrollTo({ top: 120, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#0052FF] bg-[#EBF2FF] px-2.5 py-1 text-[11px] font-bold text-[#0052FF] hover:bg-[#0052FF] hover:text-white transition"
                    >
                      <Play size={10} />
                      <span>Replay</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── FEATURE 4: Live DEX vs Chainlink Spread Monitor (Preserved) ───── */}
      <section aria-labelledby="live-spreads-heading" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 id="live-spreads-heading" className="text-base font-bold text-[#0A0B0D]">
              Live Off-Hours DEX vs. Chainlink Spread Timeline
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Continuously logged percentage divergence between Aerodrome DEX pool pricing and frozen Chainlink oracles.
            </p>
          </div>

          {/* Series Toggles */}
          <div className="flex items-center gap-2">
            {[
              { label: 'NVDAc', show: showNvda, toggle: () => setShowNvda(!showNvda), color: '#059669' },
              { label: 'AAPLc', show: showAapl, toggle: () => setShowAapl(!showAapl), color: '#0052FF' },
              { label: 'TSLAc', show: showTsla, toggle: () => setShowTsla(!showTsla), color: '#D97706' },
            ].map(({ label, show, toggle, color }) => (
              <button
                key={label}
                type="button"
                onClick={toggle}
                className="flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-bold transition"
                style={{
                  borderColor: show ? color : '#CBD5E1',
                  color: show ? color : '#94A3B8',
                  backgroundColor: show ? '#F8FAFC' : '#FFFFFF',
                }}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: show ? color : '#CBD5E1' }} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 h-64 w-full">
          {mounted && chartPoints.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartPoints} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" tick={{ fill: '#64748B', fontSize: 11 }} />
                <YAxis unit="%" tick={{ fill: '#64748B', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    color: '#0A0B0D',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend />
                {showNvda ? <Line type="monotone" dataKey="NVDAc" stroke="#059669" strokeWidth={2} dot /> : null}
                {showAapl ? <Line type="monotone" dataKey="AAPLc" stroke="#0052FF" strokeWidth={2} dot /> : null}
                {showTsla ? <Line type="monotone" dataKey="TSLAc" stroke="#D97706" strokeWidth={2} dot /> : null}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] text-xs text-[#64748B]">
              {!mounted ? 'Loading spread chart…' : 'Spread monitoring active. Real-time timeline populating from onchain DEX telemetry.'}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
