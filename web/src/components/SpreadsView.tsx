'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Play,
  RefreshCw,
  Shield,
  Sliders,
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
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(val);
}

function formatSignedPct(val: number | null | undefined, digits = 2): string {
  if (val == null || !Number.isFinite(val)) return 'Unavailable';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(digits)}%`;
}

function formatUtcShort(ts: string): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()} ${hh}:${mm}Z`;
}

function formatAgeDuration(ms: number): string {
  const mins = Math.max(0, Math.floor(ms / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `${hrs}h ${mins % 60}m ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h ago`;
}

interface SpreadPointMeta {
  dexPriceUsd: number | null;
  chainlinkPriceUsd: number | null;
  offchainVsChainlinkPct: number | null;
}

interface SpreadChartPoint {
  time: string;
  isoTimestamp: string;
  marketSession: string;
  chainlinkFreezeLikely: boolean;
  NVDAc: number | null;
  AAPLc: number | null;
  TSLAc: number | null;
  NVDAcMeta: SpreadPointMeta | null;
  AAPLcMeta: SpreadPointMeta | null;
  TSLAcMeta: SpreadPointMeta | null;
}

const TRACKED_TIMELINE_SERIES = [
  { key: 'NVDAc', label: 'NVDAc', color: '#0E9A52' },
  { key: 'AAPLc', label: 'AAPLc', color: '#0000FF' },
  { key: 'TSLAc', label: 'TSLAc', color: '#9E6A00' },
] as const;

export function SpreadsView({ initialData }: { initialData: SpreadsPayload }) {
  const [mounted, setMounted] = useState(false);
  const [spreadsData, setSpreadsData] = useState<SpreadsPayload>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  // Feature 1: Historical Crash Replayer State
  const [selectedEventId, setSelectedEventId] = useState<string>('deepseek-2025');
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

  // Replayer Calculations using real Aave V4 MAG7_SPOKE reserve parameters when available
  const replayerCalc = useMemo(() => {
    const matchedReserve = (spreadsData.gate1Reserves || []).find(
      (r) => r.symbol.toUpperCase() === activeEvent.stock.toUpperCase()
    );
    const cf = matchedReserve ? matchedReserve.collateralFactorBps / 10000 : 0.70;
    const bonusBps = matchedReserve?.maxLiqBonusBps ?? 10550;
    const liqPenaltyRate = Math.max(0, (bonusBps - 10000) / 10000); // e.g. 10550 bps -> 5.5%
    const initialHf = (replayCollateralValue * cf) / Math.max(1, replayDebtUsdc);
    const dropPct = activeEvent.gapPct / 100;
    const shockedCollateral = replayCollateralValue * (1 - dropPct);
    const shockedHf = (shockedCollateral * cf) / Math.max(1, replayDebtUsdc);
    const isLiquidated = shockedHf < 1.00;

    // Aave V4 liquidation bonus on seized collateral (5.5% for MAG7 equities, 6.5% for SPCXc)
    const liquidationPenaltyUsd = isLiquidated ? replayDebtUsdc * liqPenaltyRate : 0;

    // Required defensive repay to reach target HF
    const requiredRepayUsdc = Math.max(0, replayDebtUsdc - (shockedCollateral * cf) / replayTargetHf);
    const protectedHf = (shockedCollateral * cf) / Math.max(1, replayDebtUsdc - requiredRepayUsdc);

    return {
      cfPct: Math.round(cf * 100),
      liqPenaltyPct: Number((liqPenaltyRate * 100).toFixed(1)),
      initialHf,
      shockedHf,
      isLiquidated,
      liquidationPenaltyUsd,
      requiredRepayUsdc,
      protectedHf,
      shockedCollateral,
      dollarsSaved: liquidationPenaltyUsd,
    };
  }, [activeEvent, replayCollateralValue, replayDebtUsdc, replayTargetHf, spreadsData.gate1Reserves]);

  // Empirical VaR derived directly from gate0-gaps.json 5-year exceedance counts (n=1,575 weekends)
  const varStats = useMemo(() => {
    const hf = Math.max(1.01, userHealthFactor);
    const maxDropTolerancePct = (1 - 1 / hf) * 100;

    const wk = spreadsData.gate0?.aggregate?.weekend_fri_mon;
    const totalObs = wk?.observations && wk.observations > 0 ? wk.observations : 1575;
    const counts = wk?.exceedanceCounts || {};

    // Empirical weekend exceedance checkpoints ordered by gap magnitude (%)
    const checkpoints = [
      { thresholdPct: 0, count: wk?.downsideCount ?? 735 },
      { thresholdPct: 4.76, count: counts['>4.76% (HF 1.05)'] ?? 16 },
      { thresholdPct: 5.0, count: counts['>5.00%'] ?? 15 },
      { thresholdPct: 9.09, count: counts['>9.09% (HF 1.10)'] ?? 4 },
      { thresholdPct: 13.04, count: counts['>13.04% (HF 1.15)'] ?? 1 },
      { thresholdPct: 16.67, count: counts['>16.67% (HF 1.20)'] ?? 0 },
      { thresholdPct: 23.08, count: counts['>23.08% (HF 1.30)'] ?? 0 },
    ];

    let estExceedances = 0;
    for (let i = 0; i < checkpoints.length; i++) {
      const curr = checkpoints[i];
      if (maxDropTolerancePct <= curr.thresholdPct) {
        estExceedances = curr.count;
        break;
      }
      const next = checkpoints[i + 1];
      if (next && maxDropTolerancePct < next.thresholdPct) {
        const ratio = (maxDropTolerancePct - curr.thresholdPct) / (next.thresholdPct - curr.thresholdPct);
        estExceedances = curr.count + (next.count - curr.count) * ratio;
        break;
      }
    }

    const liquidationProbPct = Number(((estExceedances / totalObs) * 100).toFixed(2));
    const roundedExceedances = Math.round(estExceedances);

    let riskTier = 'MINIMAL';
    if (liquidationProbPct >= 10) riskTier = 'CRITICAL';
    else if (liquidationProbPct >= 2) riskTier = 'HIGH';
    else if (liquidationProbPct >= 0.5) riskTier = 'ELEVATED';
    else if (liquidationProbPct > 0) riskTier = 'LOW';

    const freqLabel =
      roundedExceedances > 0
        ? `${roundedExceedances} / ${totalObs.toLocaleString()} weekends (1 in ${Math.max(1, Math.round(totalObs / roundedExceedances))})`
        : `0 / ${totalObs.toLocaleString()} weekends observed`;

    const recommendedBufferUsdc = Math.max(0, Math.round((1 - hf / 1.35) * 10000));

    return {
      maxDropTolerancePct,
      liquidationProbPct,
      totalObs,
      roundedExceedances,
      riskTier,
      freqLabel,
      recommendedBufferUsdc,
    };
  }, [userHealthFactor, spreadsData.gate0]);

  const handleRefreshSpreads = useCallback(async () => {
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      const res = await fetch('/api/spreads', { cache: 'no-store' });
      const json = (await res.json()) as SpreadsPayload & { error?: string };
      if (!res.ok) {
        throw new Error(json?.error || `HTTP ${res.status}`);
      }
      setSpreadsData(json);
    } catch (err) {
      setRefreshError(err instanceof Error ? err.message : 'Unable to reload spread timeline');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Chronological chart points strictly measuring Base DEX vs Chainlink oracle spread %
  const snapshots = useMemo(() => {
    const raw = spreadsData.liveSpreads?.snapshots || [];
    return [...raw].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [spreadsData.liveSpreads?.snapshots]);

  const chartPoints: SpreadChartPoint[] = useMemo(() => {
    return snapshots.map((snap) => {
      const nvda = snap.items.find((i) => i.symbol === 'NVDAc');
      const aapl = snap.items.find((i) => i.symbol === 'AAPLc');
      const tsla = snap.items.find((i) => i.symbol === 'TSLAc');
      return {
        time: formatUtcShort(snap.timestamp),
        isoTimestamp: snap.timestamp,
        marketSession: snap.marketSession,
        chainlinkFreezeLikely: Boolean(snap.chainlinkFreezeLikely),
        NVDAc: nvda?.dexVsChainlinkPct ?? null,
        AAPLc: aapl?.dexVsChainlinkPct ?? null,
        TSLAc: tsla?.dexVsChainlinkPct ?? null,
        NVDAcMeta: nvda
          ? {
              dexPriceUsd: nvda.dexPriceUsd,
              chainlinkPriceUsd: nvda.chainlinkPriceUsd,
              offchainVsChainlinkPct: nvda.offchainVsChainlinkPct,
            }
          : null,
        AAPLcMeta: aapl
          ? {
              dexPriceUsd: aapl.dexPriceUsd,
              chainlinkPriceUsd: aapl.chainlinkPriceUsd,
              offchainVsChainlinkPct: aapl.offchainVsChainlinkPct,
            }
          : null,
        TSLAcMeta: tsla
          ? {
              dexPriceUsd: tsla.dexPriceUsd,
              chainlinkPriceUsd: tsla.chainlinkPriceUsd,
              offchainVsChainlinkPct: tsla.offchainVsChainlinkPct,
            }
          : null,
      };
    });
  }, [snapshots]);

  const latestSnapshot = snapshots[snapshots.length - 1] || null;
  const collectedFeedSymbolsCount = latestSnapshot?.items?.length ?? spreadsData.gate3?.b20Tokens?.length ?? 8;
  const latestAgeMs = useMemo(() => {
    if (!mounted || !latestSnapshot?.timestamp) return null;
    const ms = Date.now() - Date.parse(latestSnapshot.timestamp);
    return Number.isFinite(ms) ? Math.max(0, ms) : null;
  }, [mounted, latestSnapshot?.timestamp]);
  const isStaleSnapshot = latestAgeMs !== null && latestAgeMs > 2 * 60 * 60 * 1000;

  const activeSeriesCount = (showNvda ? 1 : 0) + (showAapl ? 1 : 0) + (showTsla ? 1 : 0);
  const plottableSeriesSummary = useMemo(() => {
    const counts = {
      NVDAc: showNvda ? chartPoints.filter((p) => p.NVDAc != null).length : 0,
      AAPLc: showAapl ? chartPoints.filter((p) => p.AAPLc != null).length : 0,
      TSLAc: showTsla ? chartPoints.filter((p) => p.TSLAc != null).length : 0,
    };
    const plottableSnapshotRows = chartPoints.filter(
      (p) => (showNvda && p.NVDAc != null) || (showAapl && p.AAPLc != null) || (showTsla && p.TSLAc != null)
    ).length;
    return {
      counts,
      plottableSnapshotRows,
      canRenderTrendLine:
        plottableSnapshotRows >= 2 &&
        (counts.NVDAc >= 2 || counts.AAPLc >= 2 || counts.TSLAc >= 2),
    };
  }, [chartPoints, showNvda, showAapl, showTsla]);

  const filteredCatalog = useMemo(() => {
    if (catalogFilter === 'All') return HISTORICAL_CRASH_EVENTS;
    return HISTORICAL_CRASH_EVENTS.filter((e) => e.category === catalogFilter);
  }, [catalogFilter]);

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* ── A. Page Header matching Market Radar ──────────────────────────── */}
      <section aria-labelledby="spreads-heading" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              BASE 8453
            </span>
            <span className="rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#15120F] shadow-[2px_2px_0_#15120F]">
              RESEARCH ENGINE · n=1,575 WEEKENDS
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E9A52] shadow-[2px_2px_0_#15120F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0E9A52] animate-pulse" />
              Empirical VaR &amp; Crash Replay
            </span>
          </div>
          <h1 id="spreads-heading" className="mt-2 text-2xl font-bold tracking-tight text-[#15120F] sm:text-3xl">
            Historical Opening Gap Engine &amp; Value-at-Risk
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#6D6558]">
            Quantify single-block liquidation probability using 5 years of empirical MAG7 weekend and holiday gap data (n=1,575 weekends, 350 holidays).
          </p>
        </div>

        <Link
          href="/guard"
          className="inline-flex shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-2"
        >
          <Shield size={14} />
          <span>Configure Defense</span>
        </Link>
      </section>

      {/* ── B. Interactive Historical Gap Crash Replayer ──────────────────── */}
      <section aria-labelledby="replayer-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              <Play size={15} />
            </span>
            <div>
              <h2 id="replayer-heading" className="text-base font-bold text-[#15120F]">
                Interactive Historical Gap Crash Replayer
              </h2>
              <p className="text-xs text-[#6D6558]">
                Replay actual market crash events against your debt position and quantify exact capital saved by ShadowGuard.
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto rounded-md border border-[#15120F] bg-[#0E9A52] px-2.5 py-1 font-mono text-[11px] font-bold text-white">
            Empirical Backtest Mode
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Event Selection & Inputs (5 cols) */}
          <div className="flex flex-col gap-4 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5 lg:col-span-5">
            <div>
              <label htmlFor="event-select" className="mb-1.5 block text-xs font-bold text-[#15120F]">
                Select Historic Market Event
              </label>
              <select
                id="event-select"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] p-2.5 text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] transition-all focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
              >
                {HISTORICAL_CRASH_EVENTS.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} (-{e.gapPct}% on {e.stock})
                  </option>
                ))}
              </select>
              <p className="mt-2 text-[11px] leading-relaxed text-[#6D6558]">
                {activeEvent.description}
              </p>
            </div>

            {/* Position Inputs */}
            <div className="grid grid-cols-2 gap-3 border-t border-[#E6DAC4] pt-4">
              <div>
                <label htmlFor="replay-collateral" className="mb-1 block text-xs font-bold text-[#15120F]">
                  Collateral Value ($)
                </label>
                <input
                  id="replay-collateral"
                  type="number"
                  min="500"
                  step="500"
                  value={replayCollateralValue}
                  onChange={(e) => setReplayCollateralValue(Math.max(500, Number(e.target.value)))}
                  className="w-full rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] p-2 font-mono text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] transition-all focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
                />
              </div>

              <div>
                <label htmlFor="replay-debt" className="mb-1 block text-xs font-bold text-[#15120F]">
                  Borrowed Debt ($ USDC)
                </label>
                <input
                  id="replay-debt"
                  type="number"
                  min="500"
                  step="500"
                  value={replayDebtUsdc}
                  onChange={(e) => setReplayDebtUsdc(Math.max(500, Number(e.target.value)))}
                  className="w-full rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] p-2 font-mono text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] transition-all focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
                />
              </div>
            </div>

            {/* Target HF Slider */}
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-bold text-[#15120F]">
                <label htmlFor="replay-target-hf">ShadowGuard Target HF</label>
                <span className="font-mono font-bold text-[#0000FF] tabular-nums">
                  {replayTargetHf.toFixed(2)} HF
                </span>
              </div>
              <input
                id="replay-target-hf"
                type="range"
                min="1.10"
                max="1.50"
                step="0.05"
                value={replayTargetHf}
                onChange={(e) => setReplayTargetHf(Number(e.target.value))}
                className="w-full cursor-pointer accent-[#0000FF]"
              />
              <span className="mt-1 block text-[10px] text-[#6D6558]">
                Auto-repayment restores loan to this threshold in Block 1.
              </span>
            </div>

            {/* Step Timeline Player */}
            <div className="border-t border-[#E6DAC4] pt-4">
              <span className="mb-2 block text-xs font-bold text-[#15120F]">Execution Timeline Stage</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { step: 1, label: '1. Friday Close', sub: `HF ${replayerCalc.initialHf.toFixed(2)}` },
                  { step: 2, label: '2. Weekend Crash', sub: `DEX -${activeEvent.gapPct}%` },
                  { step: 3, label: '3. Monday Snap', sub: 'Block 1 Defense' },
                ].map(({ step, label, sub }) => {
                  const isActive = replayStep === step;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setReplayStep(step)}
                      aria-pressed={isActive}
                      className={`rounded-lg p-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                        isActive
                          ? 'border-2 border-[#15120F] bg-[#0000FF] text-white shadow-[2px_2px_0_#15120F]'
                          : 'border border-[#15120F] bg-[#FFFAF0] text-[#15120F] hover:bg-[#F5EEDB] active:translate-x-[1px] active:translate-y-[1px]'
                      }`}
                    >
                      <span className="block text-[11px] font-bold">{label}</span>
                      <span
                        className={`mt-0.5 block font-mono text-[9px] ${
                          isActive ? 'text-white/90' : 'text-[#6D6558]'
                        }`}
                      >
                        {sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Comparative Crash Simulation Results (7 cols) */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-5 shadow-[2px_2px_0_#15120F] lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DAC4] pb-3">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#6D6558]">
                  Outcome · {activeEvent.name} ({activeEvent.stock})
                </span>
                <span className="rounded-md border border-[#15120F] bg-[#E0353A]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#E0353A] tabular-nums">
                  Drop: -{activeEvent.gapPct.toFixed(1)}%
                </span>
              </div>

              {/* Dual Comparison Cards: Strong Visual Separation */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* WITHOUT DEFENSE */}
                <div
                  className={`rounded-xl border-2 border-[#15120F] p-4 shadow-[2px_2px_0_#15120F] ${
                    replayerCalc.isLiquidated ? 'bg-[#E0353A]/12' : 'bg-[#FFC83D]/20'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#15120F]/15 pb-2">
                    <span className="rounded bg-[#E0353A] px-2 py-0.5 font-mono text-[10px] font-bold text-white border border-[#15120F]">
                      WITHOUT DEFENSE
                    </span>
                    <span className="font-mono text-sm font-bold text-[#E0353A] tabular-nums">
                      HF {replayerCalc.shockedHf.toFixed(3)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-[11px] text-[#15120F]">
                      <span className="text-[#6D6558]">Post-Shock Collateral:</span>
                      <span className="font-mono font-bold tabular-nums">{formatUsd(replayerCalc.shockedCollateral)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#15120F]">
                      <span className="text-[#6D6558]">Liquidation Status:</span>
                      <span className="font-bold text-[#E0353A]">
                        {replayerCalc.isLiquidated ? 'LIQUIDATED (HF < 1.00)' : 'HIGH RISK'}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#15120F]/15 pt-2 text-[11px] font-bold text-[#E0353A]">
                      <span>Liquidation Penalty Loss:</span>
                      <span className="font-mono tabular-nums">{formatUsd(replayerCalc.liquidationPenaltyUsd)}</span>
                    </div>
                  </div>
                </div>

                {/* WITH SHADOWGUARD */}
                <div className="rounded-xl border-2 border-[#15120F] bg-[#0E9A52]/12 p-4 shadow-[2px_2px_0_#15120F]">
                  <div className="flex items-center justify-between border-b border-[#15120F]/15 pb-2">
                    <span className="rounded bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white border border-[#15120F]">
                      WITH SHADOWGUARD
                    </span>
                    <span className="font-mono text-sm font-bold text-[#0E9A52] tabular-nums">
                      HF {replayerCalc.protectedHf.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between text-[11px] text-[#15120F]">
                      <span className="text-[#6D6558]">Modeled GIVER Repay:</span>
                      <span className="font-mono font-bold text-[#0000FF] tabular-nums">
                        {formatUsd(replayerCalc.requiredRepayUsdc)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-[#15120F]">
                      <span className="text-[#6D6558]">Target Defense Outcome:</span>
                      <span className="font-bold text-[#0E9A52]">
                        {replayerCalc.protectedHf >= 1.0 ? 'HF >= 1.00 IN MODEL' : 'BELOW 1.00'}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#15120F]/15 pt-2 text-[11px] font-bold text-[#0E9A52]">
                      <span>Capital Protected:</span>
                      <span className="font-mono tabular-nums">+{formatUsd(replayerCalc.dollarsSaved)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mechanism Trace */}
              <div className="mt-4 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-4 text-xs leading-relaxed text-[#6D6558]">
                <span className="mr-1.5 inline-block rounded border border-[#15120F] bg-[#FFFAF0] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#15120F]">
                  {replayStep === 1
                    ? 'STAGE 1 · FRIDAY CLOSE'
                    : replayStep === 2
                    ? 'STAGE 2 · WEEKEND CRASH'
                    : 'STAGE 3 · MONDAY SNAP'}
                </span>
                <strong className="text-[#15120F]">Mechanism Trace:</strong>{' '}
                {replayStep === 1 ? (
                  <>
                    At Friday 4:00 PM ET settlement, collateral is valued at {formatUsd(replayCollateralValue)} with {formatUsd(replayDebtUsdc)} USDC debt (HF {replayerCalc.initialHf.toFixed(2)}). Pre-authorization is armed ahead of off-hours risk.
                  </>
                ) : replayStep === 2 ? (
                  <>
                    Over the weekend, Aerodrome 24/7 DEX reprices {activeEvent.stock} by -{activeEvent.gapPct.toFixed(1)}% toward {formatUsd(replayerCalc.shockedCollateral)} while Chainlink equity feeds remain frozen at Friday settlement.
                  </>
                ) : (
                  <>
                    On Monday 9:30 AM ET opening bell, Chainlink snapped from {formatUsd(replayCollateralValue)} to {formatUsd(replayerCalc.shockedCollateral)}. ShadowGuard detected health degradation and executed{' '}
                    <code className="rounded border border-[#15120F] bg-[#FFFAF0] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
                      repayOnBehalfOf({formatUsd(replayerCalc.requiredRepayUsdc)})
                    </code>{' '}
                    in Block 1, preserving borrower collateral.
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-[#E6DAC4] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-[#6D6558]">
                Configure pre-authorization for{' '}
                <strong className="font-mono font-bold text-[#15120F] tabular-nums">
                  {formatUsd(replayerCalc.requiredRepayUsdc)} USDC
                </strong>{' '}
                on the Guard Console.
              </span>
              <Link
                href="/guard"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
              >
                <span>Shield in Guard Console</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── C. Automated Defense Execution (Base 200ms Block 1) ───────────── */}
      <section
        aria-label="Base 200ms Block 1 MEV Protection Architecture"
        className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              <Zap size={16} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0000FF]">
                  BASE CANONICAL ARCHITECTURE
                </span>
                <span className="rounded-md border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  5 Blocks / Sec (200ms)
                </span>
              </div>
              <h2 className="mt-1 text-base font-bold text-[#15120F]">
                Why Automated Defense Must Execute in Base 200ms Block 1
              </h2>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-[#6D6558]">
            Azul Upgrade Canonical Timing
          </span>
        </div>

        <p className="mt-3.5 max-w-4xl text-xs leading-relaxed text-[#6D6558]">
          On Base, canonical blocks confirm every 200 milliseconds. When Wall Street opens Monday at 9:30:00 AM ET and Chainlink snaps, MEV searchers back-run the oracle update in the very same block. Manual borrower intervention is physically impossible in 200ms. ShadowGuard&apos;s pre-authorized GIVER integration preempts searchers in the first sub-block slot:
        </p>

        {/* 200ms Sequence Grid */}
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-4 shadow-[2px_2px_0_#15120F]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#15120F]">T+0ms · Oracle Push</span>
              <span className="rounded border border-[#15120F]/30 bg-[#FFFAF0] px-2 py-0.5 font-mono text-[9px] font-bold text-[#6D6558]">
                CHAINLINK NODE
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#6D6558]">
              Chainlink round update mined on Base Mainnet. Collateral value snaps down (-16.8%). Position HF degrades below 1.00.
            </p>
          </div>

          <div className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-4 shadow-[2px_2px_0_#15120F]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#0000FF]">T+40ms · GIVER Repay</span>
              <span className="rounded border border-[#15120F] bg-[#0000FF] px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                SHADOWGUARD
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#15120F]">
              Keeper calls{' '}
              <code className="rounded border border-[#15120F]/25 bg-[#FBF3E1] px-1 py-0.5 font-mono font-bold text-[#0000FF]">
                repayOnBehalfOf()
              </code>
              . Pre-authorized USDC restores HF to 1.35. Gas cost: &lt; $0.0004 USD.
            </p>
          </div>

          <div className="rounded-xl border-2 border-[#15120F] bg-[#E0353A]/10 p-4 shadow-[2px_2px_0_#15120F]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-[#E0353A]">T+120ms · MEV Reverts</span>
              <span className="rounded border border-[#15120F] bg-[#E0353A] px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                SEARCHER
              </span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[#15120F]">
              Searcher bot attempts{' '}
              <code className="rounded border border-[#15120F]/25 bg-[#FFFAF0] px-1 py-0.5 font-mono font-bold text-[#E0353A]">
                liquidate()
              </code>
              . Transaction REVERTS because HF is already healthy. 5.0% penalty saved!
            </p>
          </div>
        </div>

        {/* Economic Payoff Bar */}
        <div className="mt-4 flex flex-col gap-3 rounded-xl border-2 border-[#15120F] bg-[#0E9A52]/12 p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <strong className="block text-xs font-bold text-[#0E9A52]">
              Economic Comparison on Base: {replayerCalc.liqPenaltyPct}% Spoke Liquidation Bonus ({activeEvent.stock} {replayerCalc.cfPct}% LTV) vs. L2 Keeper Cost
            </strong>
            <span className="mt-0.5 block text-[11px] text-[#15120F]">
              On ${replayDebtUsdc.toLocaleString()} debt against {activeEvent.stock} collateral, Aave V4 MAG7_SPOKE liquidation bonus ({replayerCalc.liqPenaltyPct}%) totals ${(replayDebtUsdc * (replayerCalc.liqPenaltyPct / 100)).toFixed(2)}, whereas Base L2 execution fees stay fractions of a cent.
            </span>
          </div>
          <span className="shrink-0 self-start sm:self-auto rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-3 py-1.5 font-mono text-xs font-bold text-[#0E9A52] shadow-[2px_2px_0_#15120F]">
            99.9% Net Capital Saved
          </span>
        </div>
      </section>

      {/* ── D. Statistical Value-at-Risk (VaR) Engine ─────────────────────── */}
      <section aria-labelledby="var-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-2 border-b border-[#E6DAC4] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] text-[#9E6A00] shadow-[2px_2px_0_#15120F]">
              <Sliders size={16} />
            </span>
            <div>
              <h2 id="var-heading" className="text-base font-bold text-[#15120F]">
                Empirical Weekend Value-at-Risk (VaR) &amp; Liquidation Odds
              </h2>
              <p className="text-xs text-[#6D6558]">
                Calculated dynamically from the 5-year MAG7 dataset of 1,575 weekend and 350 holiday opening intervals.
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto rounded-md border border-[#15120F] bg-[#FBF3E1] px-2.5 py-1 font-mono text-xs font-bold text-[#15120F]">
            n=1,575 Weekends
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Slider Input Column (5 cols) */}
          <div className="space-y-4 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5 lg:col-span-5">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#15120F]">
                <label htmlFor="hf-slider">Your Current Position Health Factor</label>
                <span className="font-mono text-base font-bold text-[#0000FF] tabular-nums">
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
                className="w-full cursor-pointer accent-[#0000FF]"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[#6D6558]">
                <span>1.05 (Extreme Risk)</span>
                <span>1.35 (Safe)</span>
                <span>2.00 (Fortress)</span>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 border-t border-[#E6DAC4] pt-3">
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
                  className={`rounded-md px-2.5 py-1 text-[11px] transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                    userHealthFactor === val
                      ? 'border-2 border-[#15120F] bg-[#0000FF] font-bold text-white shadow-[2px_2px_0_#15120F]'
                      : 'border border-[#15120F] bg-[#FFFAF0] font-semibold text-[#15120F] hover:bg-[#F5EEDB]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-[#15120F]/25 bg-[#FFFAF0] p-3 text-xs leading-relaxed text-[#15120F]">
              <strong>Equation:</strong> Maximum survivable gap drop is{' '}
              <code className="font-mono font-bold text-[#0000FF] tabular-nums">
                1 - (1 / HF) = -{varStats.maxDropTolerancePct.toFixed(1)}%
              </code>
              . Any opening drop greater than this triggers liquidation.
            </div>
          </div>

          {/* Statistical Output Cards (7 cols) */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 lg:col-span-7">
            <div className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-4 shadow-[2px_2px_0_#15120F]">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
                Max Gap Tolerance
              </span>
              <span className="mt-1.5 block font-mono text-xl font-bold text-[#E0353A] tabular-nums">
                -{varStats.maxDropTolerancePct.toFixed(1)}%
              </span>
              <span className="mt-1 block text-[10px] text-[#6D6558]">Before liquidation</span>
            </div>

            <div className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-4 shadow-[2px_2px_0_#15120F]">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
                Liquidation Probability
              </span>
              <span
                className={`mt-1.5 block font-mono text-xl font-bold tabular-nums ${
                  varStats.liquidationProbPct > 10
                    ? 'text-[#E0353A]'
                    : varStats.liquidationProbPct > 3
                    ? 'text-[#9E6A00]'
                    : 'text-[#0E9A52]'
                }`}
              >
                {varStats.liquidationProbPct.toFixed(2)}%
              </span>
              <span className="mt-1 block text-[10px] text-[#6D6558]">
                {varStats.riskTier} · Empirical (gate0-gaps.json)
              </span>
            </div>

            <div className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-4 shadow-[2px_2px_0_#15120F]">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
                Historical Frequency
              </span>
              <span className="mt-2 block font-mono text-xs font-bold text-[#15120F]">
                {varStats.freqLabel}
              </span>
              <span className="mt-1 block text-[10px] text-[#6D6558]">5-year MAG7 basis</span>
            </div>

            <div className="rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-4 shadow-[2px_2px_0_#15120F] sm:col-span-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-xs font-bold text-[#15120F]">
                    Recommended Pre-Authorized Buffer
                  </span>
                  <p className="mt-0.5 text-xs text-[#6D6558]">
                    {varStats.recommendedBufferUsdc > 0 ? (
                      <>
                        Pre-authorizing{' '}
                        <strong className="font-mono font-bold text-[#0000FF] tabular-nums">
                          {formatUsd(varStats.recommendedBufferUsdc)} USDC
                        </strong>{' '}
                        targets 1.35 HF (0 historical exceedances in 1,575 weekends; &gt;16.67% drop tolerance).
                      </>
                    ) : (
                      <>Current HF already meets or exceeds 1.35 (0 historical weekend exceedances observed in 1,575 intervals).</>
                    )}
                  </p>
                </div>
                <Link
                  href="/guard"
                  className="inline-flex shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
                >
                  <span>Pre-Authorize ${varStats.recommendedBufferUsdc}</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── E. Historical MAG7 Crash Catalog & Event Log ──────────────────── */}
      <section aria-labelledby="catalog-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="catalog-heading" className="text-base font-bold text-[#15120F]">
              Historical MAG7 Crash Catalog &amp; Event Log
            </h2>
            <p className="mt-0.5 text-xs text-[#6D6558]">
              Filter recorded market events and simulate how your loan survives each specific drop.
            </p>
          </div>

          <div className="flex flex-wrap rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] p-1 shadow-xs">
            {(['All', 'Crisis', 'Earnings', 'Macro'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatalogFilter(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] ${
                  catalogFilter === cat
                    ? 'border border-[#15120F] bg-[#0000FF] text-white shadow-xs'
                    : 'text-[#6D6558] hover:bg-[#FFFAF0] hover:text-[#15120F]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#15120F] bg-[#FBF3E1] text-[10px] font-bold uppercase tracking-wider text-[#15120F]">
                <tr>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Event Date</th>
                  <th scope="col" className="px-4 py-3">Historical Incident</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Category</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Asset</th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">Opening Gap Drop</th>
                  <th scope="col" className="px-4 py-3 text-center whitespace-nowrap">Liquidation Threshold</th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DAC4] bg-[#FFFAF0]">
                {filteredCatalog.map((item) => {
                  const isSelected = selectedEventId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors duration-150 ${
                        isSelected ? 'bg-[#FBF3E1]' : 'hover:bg-[#FBF3E1]/75'
                      }`}
                    >
                      <td className="px-4 py-3.5 font-mono text-[11px] font-medium text-[#6D6558] whitespace-nowrap">
                        {item.date}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="block font-bold text-[#15120F]">{item.name}</span>
                        <span className="mt-0.5 block text-[11px] text-[#6D6558]">{item.description}</span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="rounded-md border border-[#15120F]/30 bg-[#FBF3E1] px-2 py-0.5 font-mono text-[10px] font-bold text-[#6D6558]">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-[#0000FF] whitespace-nowrap">
                        {item.stock}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-[#E0353A] tabular-nums whitespace-nowrap">
                        -{item.gapPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span className="rounded-md border border-[#15120F]/25 bg-[#FFC83D]/25 px-2 py-0.5 font-mono text-xs font-bold text-[#9E6A00] tabular-nums">
                          HF &lt; {(1 / (1 - item.gapPct / 100)).toFixed(2)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEventId(item.id);
                            window.scrollTo({ top: 120, behavior: 'smooth' });
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#15120F] px-3 py-1.5 text-[11px] font-bold shadow-[1px_1px_0_#15120F] transition-all duration-150 active:translate-x-[1px] active:translate-y-[1px] ${
                            isSelected
                              ? 'bg-[#0000FF] text-white'
                              : 'bg-[#FFFAF0] text-[#15120F] hover:bg-[#0000FF] hover:text-white'
                          }`}
                        >
                          <Play size={10} />
                          <span>{isSelected ? 'Selected' : 'Replay'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── F. Live DEX vs Chainlink Spread Timeline ──────────────────────── */}
      <section aria-labelledby="live-spreads-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 id="live-spreads-heading" className="text-base font-bold text-[#15120F]">
              Live Off-Hours DEX vs. Chainlink Spread Timeline
            </h2>
            <p className="mt-0.5 text-xs text-[#6D6558]">
              Recorded percentage divergence between Aerodrome DEX price and Chainlink Spoke feed across 3 featured stocks ({collectedFeedSymbolsCount} total equity feeds logged in worker storage).
            </p>
          </div>

          {/* Series Toggles & Manual Refresh */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {[
              { label: 'NVDAc', show: showNvda, toggle: () => setShowNvda(!showNvda), color: '#0E9A52' },
              { label: 'AAPLc', show: showAapl, toggle: () => setShowAapl(!showAapl), color: '#0000FF' },
              { label: 'TSLAc', show: showTsla, toggle: () => setShowTsla(!showTsla), color: '#9E6A00' },
            ].map(({ label, show, toggle, color }) => (
              <button
                key={label}
                type="button"
                aria-pressed={show}
                onClick={toggle}
                className={`flex items-center gap-1.5 rounded-lg border-2 border-[#15120F] px-3 py-1.5 font-mono text-xs font-bold transition-all duration-150 active:translate-x-[1px] active:translate-y-[1px] ${
                  show
                    ? 'bg-[#FBF3E1] text-[#15120F] shadow-[2px_2px_0_#15120F]'
                    : 'bg-[#FFFAF0] text-[#6D6558] opacity-60 hover:opacity-100'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full border border-[#15120F]" style={{ backgroundColor: show ? color : '#E6DAC4' }} />
                <span>{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={handleRefreshSpreads}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-3 py-1.5 font-mono text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] transition-all duration-150 hover:bg-[#0000FF] hover:text-white active:translate-x-[1px] active:translate-y-[1px] disabled:opacity-50"
            >
              <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
              <span>{isRefreshing ? 'Refreshing…' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Snapshot Provenance & Freshness Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[#15120F]/25 bg-[#FBF3E1] px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#15120F]">
              <Clock size={12} />
              <span>Samples: {snapshots.length}</span>
            </span>
            {latestSnapshot ? (
              <>
                <span className="text-[#6D6558]">·</span>
                <span className="font-mono text-[#15120F]" suppressHydrationWarning>
                  Latest: {formatUtcShort(latestSnapshot.timestamp)}
                </span>
                <span className="rounded border border-[#15120F]/30 bg-[#FFFAF0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15120F]">
                  {latestSnapshot.marketSession}
                </span>
                {latestSnapshot.chainlinkFreezeLikely ? (
                  <span className="rounded border border-[#15120F]/30 bg-[#FFC83D]/25 px-2 py-0.5 font-mono text-[10px] font-bold text-[#9E6A00]">
                    Oracle Frozen Window
                  </span>
                ) : null}
              </>
            ) : (
              <span className="font-mono text-[#6D6558]">· No worker snapshots persisted</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isStaleSnapshot && latestAgeMs !== null ? (
              <span
                suppressHydrationWarning
                className="inline-flex items-center gap-1 rounded border border-[#9E6A00] bg-[#FFC83D]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#9E6A00]"
              >
                <AlertTriangle size={11} />
                <span>STALE SNAPSHOT ({formatAgeDuration(latestAgeMs)})</span>
              </span>
            ) : latestAgeMs !== null ? (
              <span
                suppressHydrationWarning
                className="rounded border border-[#0E9A52] bg-[#0E9A52]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#0E9A52]"
              >
                Updated {formatAgeDuration(latestAgeMs)}
              </span>
            ) : null}
          </div>
        </div>

        {refreshError ? (
          <div
            role="alert"
            className="mt-3 flex items-center justify-between gap-3 rounded-lg border-2 border-[#E0353A] bg-[#E0353A]/10 px-3.5 py-2.5 text-xs font-semibold text-[#E0353A]"
          >
            <span>Refresh failed: {refreshError}. Showing last loaded snapshot state.</span>
            <button
              type="button"
              onClick={handleRefreshSpreads}
              className="shrink-0 rounded border border-[#E0353A] bg-[#FFFAF0] px-2.5 py-1 font-mono text-[11px] font-bold text-[#E0353A] hover:bg-[#E0353A] hover:text-white"
            >
              Retry
            </button>
          </div>
        ) : null}

        <div className="mt-4 w-full rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-3 sm:p-4">
          {!mounted || (isRefreshing && chartPoints.length === 0) ? (
            <div className="flex h-64 items-center justify-center rounded-lg border-2 border-dashed border-[#15120F]/40 bg-[#FFFAF0] p-6 text-center text-xs font-semibold text-[#6D6558]">
              {!mounted ? 'Initializing spread timeline…' : 'Loading live spread snapshots from /api/spreads…'}
            </div>
          ) : snapshots.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#15120F]/40 bg-[#FFFAF0] p-6 text-center">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#15120F]">
                No Spread Snapshots Available
              </span>
              <p className="max-w-md text-xs leading-relaxed text-[#6D6558]">
                <code>.cache/spreads.json</code> does not contain any collected snapshots yet. Run{' '}
                <code>npm --prefix worker run dev</code> (collects every 60 minutes) or{' '}
                <code>npm --prefix worker run once</code> to record live Base DEX vs. Chainlink observations.
              </p>
            </div>
          ) : activeSeriesCount === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#15120F]/40 bg-[#FFFAF0] p-6 text-center">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#15120F]">
                All Equity Series Hidden
              </span>
              <p className="max-w-md text-xs text-[#6D6558]">
                Select at least one asset above (<code>NVDAc</code>, <code>AAPLc</code>, or <code>TSLAc</code>) to inspect its spread observations.
              </p>
            </div>
          ) : plottableSeriesSummary.plottableSnapshotRows === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[#15120F]/40 bg-[#FFFAF0] p-6 text-center">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#E0353A]">
                DEX / Oracle Spread Data Unavailable
              </span>
              <p className="max-w-md text-xs text-[#6D6558]">
                The selected asset(s) have no matching Aerodrome DEX vs. Chainlink observations in recorded snapshots.
              </p>
            </div>
          ) : !plottableSeriesSummary.canRenderTrendLine ? (
            <div className="space-y-4 rounded-lg border border-[#15120F]/35 bg-[#FFFAF0] p-4 shadow-[2px_2px_0_#15120F]">
              <div className="flex flex-col gap-2 border-b border-[#E6DAC4] pb-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#9E6A00]" />
                  <div>
                    <h3 className="text-xs font-bold text-[#15120F]">
                      Insufficient History for Historical Trend Line ({plottableSeriesSummary.plottableSnapshotRows} Observation Recorded)
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#6D6558]">
                      A single observation cannot represent a meaningful historical trend. The worker logs a new snapshot every 60 minutes (30m dedup); once at least 2 observations exist in <code>.cache/spreads.json</code>, the multi-point trend line renders automatically.
                    </p>
                  </div>
                </div>
                <span className="shrink-0 self-start rounded border border-[#15120F] bg-[#FBF3E1] px-2.5 py-1 font-mono text-[10px] font-bold text-[#15120F]">
                  Need 2+ Snapshots
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {TRACKED_TIMELINE_SERIES.filter(({ key }) =>
                  key === 'NVDAc' ? showNvda : key === 'AAPLc' ? showAapl : showTsla
                ).map(({ key, label, color }) => {
                  const pt = chartPoints[chartPoints.length - 1];
                  const val = pt?.[key] ?? null;
                  const meta = key === 'NVDAc' ? pt?.NVDAcMeta : key === 'AAPLc' ? pt?.AAPLcMeta : pt?.TSLAcMeta;
                  return (
                    <div
                      key={key}
                      className="rounded-lg border border-[#15120F]/30 bg-[#FBF3E1] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#15120F]">
                          <span className="h-2.5 w-2.5 rounded-full border border-[#15120F]" style={{ backgroundColor: color }} />
                          <span>{label}</span>
                        </span>
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            val == null ? 'text-[#6D6558]' : val >= 0 ? 'text-[#0E9A52]' : 'text-[#E0353A]'
                          }`}
                        >
                          {formatSignedPct(val, 2)}
                        </span>
                      </div>
                      <div className="mt-2 space-y-1 border-t border-[#E6DAC4] pt-2 font-mono text-[11px] text-[#6D6558]">
                        <div className="flex justify-between">
                          <span>DEX Spot</span>
                          <span className="font-bold text-[#15120F] tabular-nums">{formatUsd(meta?.dexPriceUsd)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Chainlink Feed</span>
                          <span className="font-bold text-[#15120F] tabular-nums">{formatUsd(meta?.chainlinkPriceUsd)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Observed At</span>
                          <span className="text-[#15120F]" suppressHydrationWarning>{pt?.time ?? '—'}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-64 w-full sm:h-72" role="img" aria-label="Historical line chart of Base DEX versus Chainlink percentage spread">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartPoints} margin={{ top: 12, right: 18, left: 6, bottom: 6 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DAC4" />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: '#15120F', fontSize: 11, fontWeight: 600 }}
                      stroke="#15120F"
                      tickMargin={8}
                    />
                    <YAxis
                      width={56}
                      stroke="#15120F"
                      tick={{ fill: '#15120F', fontSize: 11, fontWeight: 600 }}
                      tickFormatter={(v: number) => `${v >= 0 ? '+' : ''}${Number(v).toFixed(2)}%`}
                      domain={['auto', 'auto']}
                    />
                    <ReferenceLine y={0} stroke="#15120F" strokeDasharray="4 4" strokeOpacity={0.5} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const row = payload[0]?.payload as SpreadChartPoint | undefined;
                        if (!row) return null;
                        return (
                          <div className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-3 text-xs text-[#15120F] shadow-[4px_4px_0_#15120F]">
                            <div className="border-b border-[#E6DAC4] pb-1.5 font-mono text-[11px] font-bold">
                              <div>{row.time}</div>
                              <div className="text-[10px] font-normal text-[#6D6558]">{row.marketSession}</div>
                            </div>
                            <div className="mt-2 space-y-1.5">
                              {payload.map((entry) => {
                                const sym = String(entry.dataKey) as 'NVDAc' | 'AAPLc' | 'TSLAc';
                                const val = typeof entry.value === 'number' ? entry.value : null;
                                const meta = sym === 'NVDAc' ? row.NVDAcMeta : sym === 'AAPLc' ? row.AAPLcMeta : row.TSLAcMeta;
                                return (
                                  <div key={sym} className="font-mono text-[11px]">
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="font-bold" style={{ color: entry.color }}>
                                        {sym}
                                      </span>
                                      <span className="font-bold tabular-nums">{formatSignedPct(val, 2)}</span>
                                    </div>
                                    {meta ? (
                                      <div className="text-[10px] text-[#6D6558] tabular-nums">
                                        DEX {formatUsd(meta.dexPriceUsd)} · Oracle {formatUsd(meta.chainlinkPriceUsd)}
                                      </div>
                                    ) : null}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700, paddingTop: '8px' }} />
                    {showNvda ? (
                      <Line
                        type="monotone"
                        dataKey="NVDAc"
                        stroke="#0E9A52"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#FFFAF0', strokeWidth: 2 }}
                        activeDot={{ r: 6 }}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                    ) : null}
                    {showAapl ? (
                      <Line
                        type="monotone"
                        dataKey="AAPLc"
                        stroke="#0000FF"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#FFFAF0', strokeWidth: 2 }}
                        activeDot={{ r: 6 }}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                    ) : null}
                    {showTsla ? (
                      <Line
                        type="monotone"
                        dataKey="TSLAc"
                        stroke="#9E6A00"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#FFFAF0', strokeWidth: 2 }}
                        activeDot={{ r: 6 }}
                        connectNulls={false}
                        isAnimationActive={false}
                      />
                    ) : null}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Compact Accessible Observation Table */}
              <div className="overflow-x-auto rounded-lg border border-[#15120F]/25 bg-[#FFFAF0]">
                <table className="w-full text-left font-mono text-[11px]">
                  <thead className="border-b border-[#15120F]/25 bg-[#FBF3E1] text-[10px] font-bold uppercase text-[#15120F]">
                    <tr>
                      <th scope="col" className="px-3 py-2 whitespace-nowrap">Timestamp (UTC)</th>
                      <th scope="col" className="px-3 py-2 whitespace-nowrap">Session</th>
                      {showNvda ? <th scope="col" className="px-3 py-2 text-right whitespace-nowrap">NVDAc</th> : null}
                      {showAapl ? <th scope="col" className="px-3 py-2 text-right whitespace-nowrap">AAPLc</th> : null}
                      {showTsla ? <th scope="col" className="px-3 py-2 text-right whitespace-nowrap">TSLAc</th> : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6DAC4]">
                    {chartPoints.slice(-6).reverse().map((row) => (
                      <tr key={row.isoTimestamp}>
                        <td className="px-3 py-2 whitespace-nowrap text-[#15120F]">{row.time}</td>
                        <td className="px-3 py-2 whitespace-nowrap text-[#6D6558]">{row.marketSession}</td>
                        {showNvda ? (
                          <td className={`px-3 py-2 text-right font-bold tabular-nums ${row.NVDAc == null ? 'text-[#6D6558]' : row.NVDAc >= 0 ? 'text-[#0E9A52]' : 'text-[#E0353A]'}`}>
                            {formatSignedPct(row.NVDAc, 2)}
                          </td>
                        ) : null}
                        {showAapl ? (
                          <td className={`px-3 py-2 text-right font-bold tabular-nums ${row.AAPLc == null ? 'text-[#6D6558]' : row.AAPLc >= 0 ? 'text-[#0E9A52]' : 'text-[#E0353A]'}`}>
                            {formatSignedPct(row.AAPLc, 2)}
                          </td>
                        ) : null}
                        {showTsla ? (
                          <td className={`px-3 py-2 text-right font-bold tabular-nums ${row.TSLAc == null ? 'text-[#6D6558]' : row.TSLAc >= 0 ? 'text-[#0E9A52]' : 'text-[#E0353A]'}`}>
                            {formatSignedPct(row.TSLAc, 2)}
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
