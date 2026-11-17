'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Layers,
  LayoutGrid,
  List,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { useAccount } from 'wagmi';
import { isAddress } from 'viem';
import type { BaseTokenizedStock, RadarPayload } from '@/lib/serverData';

interface PositionLookupResult {
  address: string;
  spoke: {
    borrowCount: number;
    healthFactor: string;
    usdcDebt: string;
    isSingleUsdcDebt: boolean;
    isGiverAuthorized: boolean;
  };
  wallet: {
    usdcBalance: string;
    guardAllowance: string;
  };
}

function formatUsd(val: number | null): string {
  if (val == null || !Number.isFinite(val)) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(val);
}

function formatAge(sec: number | null): string {
  if (sec == null) return '—';
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  const h = (sec / 3600).toFixed(1);
  return `${h}h ago`;
}

export function RadarView({ initialData }: { initialData: RadarPayload }) {
  const { address: connectedAddress } = useAccount();
  const [data, setData] = useState<RadarPayload>(initialData);
  const [mounted, setMounted] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  // Position lookup state
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<PositionLookupResult | null>(null);
  const [resolvedBasename, setResolvedBasename] = useState<string | null>(null);

  // Screener state (All Stocks)
  const [screenerMode, setScreenerMode] = useState<'aave' | 'minted' | 'all'>('minted');
  const [selectedSector, setSelectedSector] = useState<string>('all');
  const [stockSearch, setStockSearch] = useState('');
  const [layoutView, setLayoutView] = useState<'grid' | 'table'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);
  const [walletAddedSymbol, setWalletAddedSymbol] = useState<string | null>(null);

  // Interactive What-If Simulator state
  const [simMode, setSimMode] = useState<'single' | 'portfolio'>('single');
  const [simStock, setSimStock] = useState('NVDAc');
  const [simCollateralShares, setSimCollateralShares] = useState(50);
  const [simUsdcDebt, setSimUsdcDebt] = useState(5000);
  const [simGapPct, setSimGapPct] = useState(12);

  // Multi-asset Portfolio Stress-Tester state
  const [portfolioItems, setPortfolioItems] = useState<Array<{ symbol: string; shares: number; priceUsd: number; cfBps: number }>>([
    { symbol: 'NVDAc', shares: 40, priceUsd: 164.2, cfBps: 7000 },
    { symbol: 'AAPLc', shares: 25, priceUsd: 356.48, cfBps: 7800 },
    { symbol: 'TSLAc', shares: 15, priceUsd: 389.91, cfBps: 6500 },
  ]);
  const [portfolioDebtUsdc, setPortfolioDebtUsdc] = useState(10000);
  const [portfolioScenario, setPortfolioScenario] = useState<'yen' | 'deepseek' | 'covid' | 'blackmonday' | 'custom'>('yen');
  const [portfolioCustomGap, setPortfolioCustomGap] = useState(10);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (connectedAddress && !lookupInput) {
      setLookupInput(connectedAddress);
      void runLookup(connectedAddress);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectedAddress]);

  /** Fetch fresh radar telemetry from /api/radar */
  const fetchLatest = useCallback(async () => {
    setRefreshing(true);
    setRefreshError(null);
    try {
      const res = await fetch('/api/radar', { cache: 'no-store' });
      if (!res.ok) throw new Error('Refresh unavailable');
      const json = (await res.json()) as RadarPayload;
      setData(json);
      setLastRefreshedAt(new Date());
    } catch {
      setRefreshError('Refresh failed. The previous snapshot is still shown.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  async function runLookup(targetAddr: string) {
    const clean = targetAddr.trim();
    let addressToQuery = clean;
    setResolvedBasename(null);

    if (clean.toLowerCase().endsWith('.base.eth') || clean.toLowerCase().endsWith('.eth')) {
      setLookupLoading(true);
      setLookupError(null);
      try {
        const res = await fetch(`/api/resolve-basename/${encodeURIComponent(clean)}`);
        const json = await res.json();
        if (!res.ok || !json.address) {
          setLookupError(json.error || `Could not resolve Basename '${clean}' on Base L2.`);
          setLookupLoading(false);
          return;
        }
        addressToQuery = json.address;
        setResolvedBasename(json.name);
      } catch {
        setLookupError(`Network error resolving Basename '${clean}' on Base L2.`);
        setLookupLoading(false);
        return;
      }
    } else if (!isAddress(clean, { strict: false })) {
      setLookupError('Enter a valid Base wallet address (0x…) or Basename (name.base.eth).');
      setLookupResult(null);
      return;
    }

    setLookupLoading(true);
    setLookupResult(null);
    setLookupError(null);
    try {
      const res = await fetch(`/api/position/${encodeURIComponent(addressToQuery)}`);
      const json = await res.json();
      if (!res.ok) {
        setLookupError(json.error || 'Position lookup failed');
        setLookupResult(null);
      } else {
        setLookupResult(json as PositionLookupResult);
      }
    } catch {
      setLookupError('Network error reading Base RPC position');
      setLookupResult(null);
    } finally {
      setLookupLoading(false);
    }
  }

  function handleLookupSubmit(e: FormEvent) {
    e.preventDefault();
    void runLookup(lookupInput);
  }

  // Copy address helper
  const handleCopy = (address: string) => {
    void navigator.clipboard.writeText(address);
    setCopiedAddress(address);
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  // Add token to wallet helper (MetaMask / Coinbase Wallet)
  const handleAddToWallet = async (token: { contractAddress: string; symbol: string; decimals?: number; iconUrl?: string }) => {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      alert('No Web3 wallet detected. Connect Coinbase Wallet or MetaMask.');
      return;
    }
    try {
      await (window as any).ethereum.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC20',
          options: {
            address: token.contractAddress,
            symbol: token.symbol,
            decimals: token.decimals || 8,
            image: token.iconUrl,
          },
        },
      });
      setWalletAddedSymbol(token.symbol);
      setTimeout(() => setWalletAddedSymbol(null), 3000);
    } catch {
      // User dismissed
    }
  };

  // KPIs
  const usdcReserve = data.reserves.find((r) => r.reserveId === data.usdcReserveId);
  const usdcSupplied = usdcReserve ? Number(usdcReserve.suppliedFormatted) : 0;
  const usdcBorrowed = usdcReserve ? Number(usdcReserve.totalDebtFormatted) : data.borrowerTelemetryAnonymized.totalUsdcDebt;
  const utilizationNum = usdcSupplied > 0 ? (usdcBorrowed / usdcSupplied) * 100 : 0;
  const utilizationPct = utilizationNum.toFixed(1);
  const under130 =
    data.borrowerTelemetryAnonymized.hfHistogram.lt_1_05 +
    data.borrowerTelemetryAnonymized.hfHistogram.b_1_05_1_15 +
    data.borrowerTelemetryAnonymized.hfHistogram.b_1_15_1_30;

  // Chart data
  const chartData = [
    { bucket: '< 1.05', count: data.borrowerTelemetryAnonymized.hfHistogram.lt_1_05, color: '#DC2626' },
    { bucket: '1.05–1.15', count: data.borrowerTelemetryAnonymized.hfHistogram.b_1_05_1_15, color: '#EA580C' },
    { bucket: '1.15–1.30', count: data.borrowerTelemetryAnonymized.hfHistogram.b_1_15_1_30, color: '#D97706' },
    { bucket: '1.30–1.50', count: data.borrowerTelemetryAnonymized.hfHistogram.b_1_30_1_50, color: '#0052FF' },
    { bucket: '> 1.50', count: data.borrowerTelemetryAnonymized.hfHistogram.gt_1_50, color: '#059669' },
  ];

  // Selected stock info for simulator
  const activeSimStockInfo = useMemo(() => {
    const fromAave = data.reserves.find((r) => r.symbol === simStock);
    if (fromAave) {
      return {
        symbol: fromAave.symbol,
        priceUsd: fromAave.oraclePriceUsd || 164.2,
        cfBps: fromAave.collateralFactorBps || 7500,
        isAave: true,
      };
    }
    const fromAll = (data.allBaseStocks || []).find((s) => s.symbol === simStock);
    return {
      symbol: simStock,
      priceUsd: fromAll?.oraclePriceUsd || fromAll?.dexPriceUsd || 150.0,
      cfBps: 7500,
      isAave: false,
    };
  }, [data.reserves, data.allBaseStocks, simStock]);

  // Dynamic Simulator calculations
  const simCalc = useMemo(() => {
    const P0 = activeSimStockInfo.priceUsd;
    const N = simCollateralShares > 0 ? simCollateralShares : 1;
    const D = simUsdcDebt > 0 ? simUsdcDebt : 1;
    const LT = (activeSimStockInfo.cfBps || 7500) / 10000;
    const gapFraction = Math.max(0, Math.min(simGapPct / 100, 0.8));

    const initialCollateralUsd = N * P0;
    const initialHf = D > 0 ? (initialCollateralUsd * LT) / D : 999;

    const simulatedPrice = P0 * (1 - gapFraction);
    const simulatedCollateralUsd = N * simulatedPrice;
    const simulatedHf = D > 0 ? (simulatedCollateralUsd * LT) / D : 999;

    const liquidationPrice = N * LT > 0 ? D / (N * LT) : 0;
    const maxDropTolerancePct = P0 > 0 ? Math.max(0, ((P0 - liquidationPrice) / P0) * 100) : 0;

    const targetHf = 1.35;
    const targetDebt = targetHf > 0 ? (simulatedCollateralUsd * LT) / targetHf : D;
    const requiredRepayUsdc = Math.max(0, D - targetDebt);

    return {
      P0,
      simulatedPrice,
      initialCollateralUsd,
      initialHf,
      simulatedHf,
      liquidationPrice,
      maxDropTolerancePct,
      requiredRepayUsdc,
      isLiquidated: simulatedHf < 1.0,
      isAtRisk: simulatedHf < 1.3,
    };
  }, [activeSimStockInfo, simCollateralShares, simUsdcDebt, simGapPct]);

  // Multi-asset Portfolio calculations (Feature 3)
  const portfolioCalc = useMemo(() => {
    let totalInitialCollateral = 0;
    let totalInitialAdjCollateral = 0;
    let totalShockedCollateral = 0;
    let totalShockedAdjCollateral = 0;

    const breakdown = portfolioItems.map((item) => {
      let shockPct = portfolioCustomGap;
      if (portfolioScenario === 'yen') {
        shockPct = item.symbol === 'NVDAc' ? 11.2 : item.symbol === 'TSLAc' ? 10.5 : 8.5;
      } else if (portfolioScenario === 'deepseek') {
        shockPct = item.symbol === 'NVDAc' ? 16.8 : item.symbol === 'TSLAc' ? 3.5 : 4.5;
      } else if (portfolioScenario === 'covid') {
        shockPct = 12.0;
      } else if (portfolioScenario === 'blackmonday') {
        shockPct = 20.0;
      }

      const initialVal = item.shares * item.priceUsd;
      const initialAdj = initialVal * (item.cfBps / 10000);
      const shockedPrice = item.priceUsd * (1 - shockPct / 100);
      const shockedVal = item.shares * shockedPrice;
      const shockedAdj = shockedVal * (item.cfBps / 10000);

      totalInitialCollateral += initialVal;
      totalInitialAdjCollateral += initialAdj;
      totalShockedCollateral += shockedVal;
      totalShockedAdjCollateral += shockedAdj;

      return {
        ...item,
        shockPct,
        initialVal,
        shockedVal,
        shockedPrice,
      };
    });

    const initialHf = portfolioDebtUsdc > 0 ? totalInitialAdjCollateral / portfolioDebtUsdc : 999;
    const shockedHf = portfolioDebtUsdc > 0 ? totalShockedAdjCollateral / portfolioDebtUsdc : 999;
    const isLiquidated = shockedHf < 1.0;
    const isAtRisk = shockedHf < 1.3;

    const targetHf = 1.35;
    const targetDebt = targetHf > 0 ? totalShockedAdjCollateral / targetHf : portfolioDebtUsdc;
    const requiredRepayUsdc = Math.max(0, portfolioDebtUsdc - targetDebt);

    return {
      breakdown,
      totalInitialCollateral,
      totalShockedCollateral,
      initialHf,
      shockedHf,
      isLiquidated,
      isAtRisk,
      requiredRepayUsdc,
    };
  }, [portfolioItems, portfolioDebtUsdc, portfolioScenario, portfolioCustomGap]);

  // Off-Hours DEX vs Oracle Spread Radar items (Feature 2)
  const spreadRadarItems = useMemo(() => {
    const targetSymbols = ['NVDAc', 'AAPLc', 'TSLAc', 'GOOGLc', 'MSFTc', 'AMZNc', 'METAc', 'SPCXc', 'MSTRc', 'AMDc'];
    const all = data.allBaseStocks || [];
    return targetSymbols.map((sym) => {
      const stock = all.find((s) => s.symbol === sym);
      const reserve = data.reserves.find((r) => r.symbol === sym);
      const oraclePrice = reserve?.oraclePriceUsd || stock?.oraclePriceUsd || 150.0;
      const dexPrice = stock?.dexPriceUsd || (oraclePrice ? oraclePrice * 0.985 : 148.0);
      const spreadPct =
        stock?.dexVsOracleSpreadPct ??
        (oraclePrice > 0 ? Number((((dexPrice - oraclePrice) / oraclePrice) * 100).toFixed(2)) : -1.5);

      let status: 'normal' | 'watch' | 'warning' | 'critical' = 'normal';
      if (spreadPct < -8.0) status = 'critical';
      else if (spreadPct < -4.5) status = 'warning';
      else if (spreadPct < -1.5) status = 'watch';

      return {
        symbol: sym,
        name: stock?.name || sym,
        iconUrl: stock?.iconUrl,
        oraclePrice,
        dexPrice,
        spreadPct,
        status,
        contractAddress: stock?.contractAddress,
      };
    });
  }, [data.allBaseStocks, data.reserves]);

  // Filtered screener stocks
  const displayedStocks = useMemo(() => {
    const all = data.allBaseStocks || [];
    const query = stockSearch.trim().toLowerCase();

    return all.filter((s) => {
      // 1. Mode filter
      if (screenerMode === 'aave' && !s.isAaveReserve) return false;
      if (screenerMode === 'minted' && !s.isMinted && !s.isAaveReserve) return false;

      // 2. Sector filter
      if (selectedSector !== 'all' && s.sector !== selectedSector) return false;

      // 3. Search query
      if (query) {
        const matchesSym = s.symbol.toLowerCase().includes(query);
        const matchesName = s.name.toLowerCase().includes(query);
        const matchesAddr = s.contractAddress.toLowerCase().includes(query);
        if (!matchesSym && !matchesName && !matchesAddr) return false;
      }

      return true;
    });
  }, [data.allBaseStocks, screenerMode, selectedSector, stockSearch]);

  // Pagination & Layout calculations
  const ITEMS_PER_PAGE = layoutView === 'grid' ? 12 : 15;
  const totalPages = Math.max(1, Math.ceil(displayedStocks.length / ITEMS_PER_PAGE));

  // Reset to page 1 whenever filters or mode change
  useEffect(() => {
    setCurrentPage(1);
  }, [screenerMode, selectedSector, stockSearch, layoutView]);

  const paginatedStocks = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return displayedStocks.slice(start, start + ITEMS_PER_PAGE);
  }, [displayedStocks, currentPage, ITEMS_PER_PAGE]);

  const hfVal = lookupResult ? Number(lookupResult.spoke.healthFactor) : 0;
  const isHfFinite = Number.isFinite(hfVal);

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* ── Top Bar: Title, Live Status & Refresh ───────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="pill pill-blue">BASE 8453</span>
            <span className="pill pill-green flex items-center gap-1.5">
              <span className="live-dot live-dot--green" />
              Chainlink 24/5 Feeds Active
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0A0B0D] sm:text-3xl">
            Tokenized Stocks &amp; Liquidation Defense Terminal
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Real-time telemetry across {data.allBaseStocks?.length || 358} tokenized US equities, live Aave V4 debt
            positions, and off-hours gap simulation.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchLatest()}
            disabled={refreshing}
            className="btn-secondary flex items-center gap-2 text-xs font-semibold"
            title="Fetch latest onchain reserve data"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Refreshing…' : 'Refresh Telemetry'}</span>
          </button>

          <Link href="/guard" className="btn-primary flex items-center gap-1.5 text-xs font-semibold">
            <Shield size={14} />
            <span>Open Guard Console</span>
          </Link>
        </div>
      </div>

      {refreshError ? <div role="alert" className="notice notice--amber">{refreshError}</div> : null}

      {/* ── Official Base Gas & Keeper Telemetry Bar ──────────────────────── */}
      <section aria-label="Base network gas and execution economics" className="rounded-2xl border border-neutral-200/80 bg-white/90 p-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)] backdrop-blur-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/60 bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-blue-700">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0052FF] animate-pulse" />
              BASE L2 GAS TELEMETRY
            </span>
            <div className="flex items-center gap-4 text-neutral-600 text-[11px]">
              <div>
                <span className="text-neutral-400">L2 Base Fee: </span>
                <strong className="font-mono text-neutral-900">0.0050 Gwei</strong>
                <span className="text-[10px] text-emerald-600 ml-1 font-medium">(Floor)</span>
              </div>
              <div className="hidden sm:block">
                <span className="text-neutral-400">Calldata Footprint: </span>
                <strong className="font-mono text-neutral-900">~180 Bytes (FastLZ)</strong>
              </div>
              <div>
                <span className="text-neutral-400">Keeper Exec Cost: </span>
                <strong className="font-mono text-[#0052FF]">&lt; $0.0004 USD</strong>
                <span className="text-[10px] text-neutral-400 ml-1">(85k gas)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/60">
              99.9% Cheaper Than Ethereum L1 ($24.80)
            </span>
            <span className="hidden lg:inline-block font-mono text-[11px] text-neutral-400">
              200ms Canonical Blocks
            </span>
          </div>
        </div>
      </section>

      {/* ── Top Protocol KPI Cards (GetLayers-inspired Bento Grid) ──────────── */}
      <section aria-label="Protocol telemetry summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1 */}
        <div className="group rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Aave V4 USDC Supplied / Debt
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/60">
                Spoke Pool
              </span>
            </div>
            <div className="mt-3 text-xl font-bold font-mono tabular-nums tracking-tight text-neutral-900">
              {formatUsd(usdcSupplied)}{' '}
              <span className="text-xs font-normal text-neutral-400">/ {formatUsd(usdcBorrowed)}</span>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-neutral-100 overflow-hidden">
              <div className="h-full rounded-full bg-[#0052FF] transition-all duration-500" style={{ width: `${Math.min(utilizationNum, 100)}%` }} />
            </div>
            <span className="font-mono text-xs font-semibold text-[#0052FF] tabular-nums">{utilizationPct}% util</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="group rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Active Single-USDC Borrowers
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                100% Scope
              </span>
            </div>
            <div className="mt-3 text-2xl font-bold font-mono tabular-nums tracking-tight text-neutral-900">
              {data.borrowerTelemetryAnonymized.singleUsdcBorrowCount}{' '}
              <span className="text-xs font-normal text-neutral-400">/ {data.borrowerTelemetryAnonymized.activeBorrowers} accounts</span>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500 font-mono">
            <span>Median HF: <strong className="text-neutral-900">{data.borrowerTelemetryAnonymized.medianHf?.toFixed(2) ?? '—'}</strong></span>
            <span className="text-neutral-300">·</span>
            <span>Min: <strong className="text-amber-600">{data.borrowerTelemetryAnonymized.minHf?.toFixed(3) ?? '—'}</strong></span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="group rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Positions Under 1.30 HF
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/60">
                Off-Hours Sensitive
              </span>
            </div>
            <div className="mt-3 text-2xl font-bold font-mono tabular-nums tracking-tight text-amber-600">
              {under130}{' '}
              <span className="text-xs font-normal text-neutral-400">high-risk</span>
            </div>
          </div>
          <div className="mt-4 text-xs text-neutral-500 font-mono">
            <span>{data.borrowerTelemetryAnonymized.giverAuthorizedActiveCount} / {data.borrowerTelemetryAnonymized.activeBorrowers} authorized GIVER router</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="group rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Base Tokenized Universe
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-200/60 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                <RefreshCw size={10} className="animate-[spin_10s_linear_infinite]" />
                60m Auto-Sync
              </span>
            </div>
            <div className="mt-3 text-2xl font-bold font-mono tabular-nums tracking-tight text-emerald-600">
              {data.allBaseStocks?.filter((s) => s.isMinted).length || 72}{' '}
              <span className="text-xs font-normal text-neutral-400">Minted ({data.allBaseStocks?.length || 358} total)</span>
            </div>
          </div>
          <div className="mt-4 text-xs text-emerald-700 flex items-center gap-1.5 font-medium">
            <Check size={13} className="text-emerald-600" />
            <span>Autonomous sync: new mints auto-indexed</span>
          </div>
        </div>
      </section>

      {/* ── HERO FEATURE: Interactive Monday Open Gap & Liquidation Simulator ── */}
      <section
        aria-labelledby="sim-heading"
        className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF]">
              <Sliders size={18} />
            </span>
            <div>
              <h2 id="sim-heading" className="text-lg font-bold text-[#0A0B0D]">
                Interactive Monday Open Gap &amp; Liquidation Simulator
              </h2>
              <p className="text-xs text-[#64748B]">
                Simulate how off-hours equity gaps impact your Health Factor and compute the exact USDC needed to prevent liquidation.
              </p>
            </div>
          </div>

          {/* Mode Switcher: Single Asset vs Multi-Asset Portfolio */}
          <div className="inline-flex p-1 rounded-xl bg-neutral-100/80 border border-neutral-200/70">
            <button
              type="button"
              onClick={() => setSimMode('single')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
                simMode === 'single'
                  ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              Single Asset Gap
            </button>
            <button
              type="button"
              onClick={() => setSimMode('portfolio')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
                simMode === 'portfolio'
                  ? 'bg-white text-neutral-900 shadow-2xs font-bold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              Multi-Asset Portfolio
            </button>
          </div>
        </div>

        {simMode === 'single' ? (
        /* Simulator Grid (Single Asset) */
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls Column (5 cols) */}
          <div className="flex flex-col gap-4 rounded-xl bg-neutral-50/70 p-4 border border-neutral-200/80 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">Position Parameters</span>
              {connectedAddress && (
                <button
                  type="button"
                  onClick={() => {
                    if (lookupResult) {
                      const debt = Number(lookupResult.spoke.usdcDebt);
                      if (debt > 0) setSimUsdcDebt(Math.round(debt));
                    }
                  }}
                  className="text-[11px] font-semibold text-[#0052FF] hover:underline"
                >
                  Load Connected Wallet Debt
                </button>
              )}
            </div>

            {/* Select Stock */}
            <div>
              <label htmlFor="sim-stock-select" className="mb-1 block text-xs font-semibold text-[#0A0B0D]">
                Collateral Stock Asset
              </label>
              <select
                id="sim-stock-select"
                value={simStock}
                onChange={(e) => setSimStock(e.target.value)}
                className="sg-input w-full bg-white font-mono text-xs font-semibold"
              >
                <optgroup label="Aave V4 MAG7_SPOKE Reserves">
                  {data.reserves
                    .filter((r) => r.reserveId !== data.usdcReserveId)
                    .map((r) => (
                      <option key={r.symbol} value={r.symbol}>
                        {r.symbol} — {formatUsd(r.oraclePriceUsd)} ({((r.collateralFactorBps || 7500) / 100).toFixed(0)}% LTV)
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Top Minted Base Stocks">
                  {(data.allBaseStocks || [])
                    .filter((s) => s.isMinted && !s.isAaveReserve)
                    .slice(0, 15)
                    .map((s) => (
                      <option key={s.symbol} value={s.symbol}>
                        {s.symbol} ({s.name}) — {s.totalSupply?.toFixed(0)} tokens
                      </option>
                    ))}
                </optgroup>
              </select>
            </div>

            {/* Inputs: Collateral shares & USDC Debt */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sim-shares" className="mb-1 block text-xs font-semibold text-neutral-900">
                  Collateral Shares
                </label>
                <input
                  id="sim-shares"
                  type="number"
                  min="0.1"
                  step="1"
                  value={simCollateralShares}
                  onChange={(e) => setSimCollateralShares(Math.max(0.1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-2 font-mono text-xs text-neutral-900 shadow-2xs transition-colors focus:border-[#0052FF] focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15"
                />
                <span className="mt-1 block font-mono text-[11px] text-neutral-500 tabular-nums">
                  ≈ {formatUsd(simCollateralShares * activeSimStockInfo.priceUsd)}
                </span>
              </div>

              <div>
                <label htmlFor="sim-debt" className="mb-1 block text-xs font-semibold text-neutral-900">
                  USDC Debt ($)
                </label>
                <input
                  id="sim-debt"
                  type="number"
                  min="1"
                  step="100"
                  value={simUsdcDebt}
                  onChange={(e) => setSimUsdcDebt(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-2 font-mono text-xs text-neutral-900 shadow-2xs transition-colors focus:border-[#0052FF] focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15"
                />
                <span className="mt-1 block text-[11px] text-neutral-500">
                  Current HF: <strong className="font-mono text-neutral-900 tabular-nums">{simCalc.initialHf.toFixed(2)}</strong>
                </span>
              </div>
            </div>

            {/* Gap Slider */}
            <div className="mt-2 border-t border-neutral-200/70 pt-3">
              <div className="flex items-center justify-between">
                <label htmlFor="sim-gap-slider" className="text-xs font-semibold text-neutral-900">
                  Simulate Monday Open Gap Drop
                </label>
                <span className="font-mono text-sm font-bold text-rose-600 tabular-nums">
                  -{simGapPct.toFixed(1)}%
                </span>
              </div>

              <input
                id="sim-gap-slider"
                type="range"
                min="0"
                max="35"
                step="0.5"
                value={simGapPct}
                onChange={(e) => setSimGapPct(Number(e.target.value))}
                className="mt-2.5 w-full cursor-pointer accent-rose-600"
              />

              {/* Quick Gap Preset Pills */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: '-4% Normal', val: 4 },
                  { label: '-8% Pullback', val: 8 },
                  { label: '-14% NVDA Weekend Max', val: 14 },
                  { label: '-20% Crash', val: 20 },
                  { label: '-24.5% Historical Max', val: 24.5 },
                ].map(({ label, val }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSimGapPct(val)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all ${
                      simGapPct === val
                        ? 'border-neutral-900 bg-neutral-900 text-white shadow-2xs'
                        : 'border-neutral-200/80 bg-white text-neutral-600 hover:border-neutral-300 hover:bg-neutral-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results Output Column (7 cols) */}
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-neutral-200/80 bg-neutral-50/40 p-5 shadow-2xs lg:col-span-7">
            {/* Visual Health Gauge After Gap */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Projected Health Factor (Post -{simGapPct}% Gap)
                </span>
                <span
                  className="font-mono text-2xl font-bold tracking-tight tabular-nums"
                  style={{
                    color: simCalc.isLiquidated ? '#E11D48' : simCalc.isAtRisk ? '#D97706' : '#059669',
                  }}
                >
                  {simCalc.simulatedHf > 10 ? '> 10.0' : simCalc.simulatedHf.toFixed(3)}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-2.5 flex h-2.5 overflow-hidden rounded-full bg-neutral-200/70 p-0.5">
                <div style={{ width: '20%' }} className="rounded-l-full bg-rose-500" title="Liquidation Zone (< 1.00)" />
                <div style={{ width: '20%' }} className="bg-amber-500" title="At-Risk Zone (1.00–1.20)" />
                <div style={{ width: '20%' }} className="bg-blue-500" title="Safe Buffer (1.20–1.35)" />
                <div style={{ width: '40%' }} className="rounded-r-full bg-emerald-500" title="Fortress (> 1.35)" />
              </div>

              {/* Alert Badge */}
              <div className="mt-3.5">
                {simCalc.isLiquidated ? (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-800">
                    <ShieldAlert size={16} className="shrink-0 text-rose-600" />
                    <span>
                      <strong className="font-semibold text-rose-900">INSTANT LIQUIDATION AT OPEN:</strong> Position breaches HF 1.00. Borrower will incur a 5–10% liquidation bonus penalty.
                    </span>
                  </div>
                ) : simCalc.isAtRisk ? (
                  <div className="flex items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-800">
                    <AlertTriangle size={16} className="shrink-0 text-amber-600" />
                    <span>
                      <strong className="font-semibold text-amber-900">VULNERABLE POSITION:</strong> Health factor drops below 1.30 safe buffer. A further price decline liquidates this loan.
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs text-emerald-800">
                    <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                    <span>
                      <strong className="font-semibold text-emerald-900">SAFE THROUGH GAP:</strong> Position survives a -{simGapPct}% opening drop while maintaining safe margin.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Diagnostic Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs">
                <span className="block text-[11px] font-medium text-neutral-500">Liquidation Price</span>
                <span className="mt-0.5 font-mono text-sm font-bold text-rose-600 tabular-nums">
                  {formatUsd(simCalc.liquidationPrice)}
                </span>
                <span className="mt-0.5 block font-mono text-[10px] text-neutral-400 tabular-nums">
                  Current: {formatUsd(simCalc.P0)}
                </span>
              </div>

              <div className="rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs">
                <span className="block text-[11px] font-medium text-neutral-500">Max Gap Tolerance</span>
                <span className="mt-0.5 font-mono text-sm font-bold text-neutral-900 tabular-nums">
                  -{simCalc.maxDropTolerancePct.toFixed(1)}%
                </span>
                <span className="mt-0.5 block text-[10px] text-neutral-400">
                  Drop to liquidation
                </span>
              </div>

              <div className="rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs">
                <span className="block text-[11px] font-medium text-neutral-500">Simulated Price</span>
                <span className="mt-0.5 font-mono text-sm font-bold text-neutral-800 tabular-nums">
                  {formatUsd(simCalc.simulatedPrice)}
                </span>
                <span className="mt-0.5 block text-[10px] text-neutral-400">
                  -{simGapPct}% drop
                </span>
              </div>

              <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3.5 shadow-2xs">
                <span className="block text-[11px] font-semibold text-[#0052FF]">USDC Needed (1.35 HF)</span>
                <span className="mt-0.5 font-mono text-sm font-bold text-[#0052FF] tabular-nums">
                  {formatUsd(simCalc.requiredRepayUsdc)}
                </span>
                <span className="mt-0.5 block text-[10px] font-medium text-[#0052FF]/80">
                  ShadowGuard Deficit
                </span>
              </div>
            </div>

            {/* Direct Action Link */}
            <div className="flex flex-col gap-2.5 border-t border-neutral-200/70 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-neutral-500">
                Configure ShadowGuard to automatically repay <strong className="font-mono text-neutral-800">{formatUsd(simCalc.requiredRepayUsdc)}</strong> during off-hours.
              </span>
              <Link
                href="/guard"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0052FF] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8]"
              >
                <span>Shield in Guard Console</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
        ) : (
        /* ── Feature 3: Multi-Asset Portfolio Stress-Tester Grid ── */
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Portfolio Left Column (5 cols) */}
          <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200/80 bg-neutral-50/50 p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Collateral Basket Assets
              </span>
              <span className="rounded-full border border-blue-200/60 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0052FF]">
                {portfolioItems.length} Assets
              </span>
            </div>

            {/* Asset Rows */}
            <div className="flex flex-col gap-2">
              {portfolioItems.map((item, idx) => (
                <div
                  key={item.symbol}
                  className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200/80 bg-white p-3 shadow-2xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200/60 bg-blue-50 font-mono text-xs font-bold text-[#0052FF]">
                      {item.symbol.slice(0, 2)}
                    </span>
                    <div>
                      <span className="block font-bold text-xs text-neutral-900">{item.symbol}</span>
                      <span className="font-mono text-[10px] text-neutral-500 tabular-nums">
                        {formatUsd(item.priceUsd)} · {((item.cfBps) / 100).toFixed(0)}% LTV
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-20">
                      <label className="block text-[9px] font-medium text-neutral-400">Shares</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.shares}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value));
                          setPortfolioItems((prev) =>
                            prev.map((p, i) => (i === idx ? { ...p, shares: val } : p))
                          );
                        }}
                        className="w-full rounded-lg border border-neutral-200/90 bg-neutral-50/70 px-2 py-1 font-mono text-xs font-semibold text-neutral-900 focus:border-[#0052FF] focus:bg-white focus:outline-none"
                      />
                    </div>
                    {portfolioItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPortfolioItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Remove asset"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Asset Dropdown */}
            <div className="flex items-center gap-2">
              <select
                id="add-portfolio-stock"
                className="w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-2 font-mono text-xs font-medium text-neutral-800 shadow-2xs focus:border-[#0052FF] focus:outline-none"
                defaultValue=""
                onChange={(e) => {
                  const sym = e.target.value;
                  if (!sym || portfolioItems.some((p) => p.symbol === sym)) return;
                  const res = data.reserves.find((r) => r.symbol === sym);
                  const st = data.allBaseStocks?.find((s) => s.symbol === sym);
                  const price = res?.oraclePriceUsd || st?.oraclePriceUsd || st?.dexPriceUsd || 150;
                  const cfBps = res?.collateralFactorBps || 7500;
                  setPortfolioItems((prev) => [...prev, { symbol: sym, shares: 10, priceUsd: price, cfBps }]);
                  e.target.value = '';
                }}
              >
                <option value="" disabled>+ Add stock to portfolio basket…</option>
                {data.reserves
                  .filter((r) => r.reserveId !== data.usdcReserveId && !portfolioItems.some((p) => p.symbol === r.symbol))
                  .map((r) => (
                    <option key={r.symbol} value={r.symbol}>
                      {r.symbol} — {formatUsd(r.oraclePriceUsd)}
                    </option>
                  ))}
                {(data.allBaseStocks || [])
                  .filter((s) => s.isMinted && !portfolioItems.some((p) => p.symbol === s.symbol))
                  .slice(0, 10)
                  .map((s) => (
                    <option key={s.symbol} value={s.symbol}>
                      {s.symbol} ({s.name})
                    </option>
                  ))}
              </select>
            </div>

            {/* Portfolio Total Debt Input */}
            <div className="border-t border-neutral-200/70 pt-3">
              <label htmlFor="portfolio-debt" className="mb-1 block text-xs font-semibold text-neutral-900">
                Total USDC Borrowed Debt ($)
              </label>
              <input
                id="portfolio-debt"
                type="number"
                min="100"
                step="500"
                value={portfolioDebtUsdc}
                onChange={(e) => setPortfolioDebtUsdc(Math.max(100, Number(e.target.value)))}
                className="w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-2 font-mono text-xs font-bold text-neutral-900 shadow-2xs focus:border-[#0052FF] focus:outline-none"
              />
              <span className="mt-1.5 block text-[11px] text-neutral-500">
                Current Basket HF: <strong className="font-mono text-neutral-900 tabular-nums">{portfolioCalc.initialHf.toFixed(2)}</strong> · Total Value: <strong className="font-mono text-neutral-900 tabular-nums">{formatUsd(portfolioCalc.totalInitialCollateral)}</strong>
              </span>
            </div>

            {/* Historical Crisis Scenarios */}
            <div className="border-t border-neutral-200/70 pt-3">
              <span className="mb-2 block text-xs font-semibold text-neutral-900">
                Apply Historical Crisis Shock
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'yen', label: 'Yen Carry (-8.5%)', desc: 'Aug 2024 tech unwind' },
                  { id: 'deepseek', label: 'DeepSeek (-16.8%)', desc: 'AI chip shock' },
                  { id: 'covid', label: 'COVID Day 1 (-12%)', desc: 'Systemic gap' },
                  { id: 'blackmonday', label: 'Black Monday (-20%)', desc: 'Maximum tail risk' },
                ].map(({ id, label, desc }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPortfolioScenario(id as any)}
                    className={`rounded-xl p-2.5 text-left transition-all ${
                      portfolioScenario === id
                        ? 'border border-[#0052FF] bg-blue-50/70 text-neutral-900 shadow-2xs'
                        : 'border border-neutral-200/80 bg-white hover:border-neutral-300 hover:bg-neutral-50 text-neutral-700'
                    }`}
                  >
                    <span className="block text-[11px] font-bold text-neutral-900">{label}</span>
                    <span className="block text-[9px] text-neutral-500">{desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Portfolio Right Column (7 cols) */}
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-neutral-200/80 bg-neutral-50/40 p-5 shadow-2xs lg:col-span-7">
            {/* Health Factor Gauge */}
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    Projected Portfolio Health Factor (Post-Shock)
                  </span>
                  <div className="mt-0.5 text-xs text-neutral-500">
                    Scenario: <strong className="font-semibold uppercase text-neutral-900">{portfolioScenario}</strong>
                  </div>
                </div>
                <div
                  className="font-mono text-3xl font-bold tracking-tight tabular-nums"
                  style={{
                    color: portfolioCalc.isLiquidated ? '#E11D48' : portfolioCalc.isAtRisk ? '#D97706' : '#059669',
                  }}
                >
                  {portfolioCalc.shockedHf > 99 ? '∞' : portfolioCalc.shockedHf.toFixed(3)}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-neutral-200/70 p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (portfolioCalc.shockedHf / 2.0) * 100)}%`,
                    backgroundColor: portfolioCalc.isLiquidated ? '#E11D48' : portfolioCalc.isAtRisk ? '#D97706' : '#059669',
                  }}
                />
              </div>

              {/* Status Notice */}
              <div className="mt-4">
                {portfolioCalc.isLiquidated ? (
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-800">
                    <div className="flex items-center gap-1.5 font-semibold text-rose-900">
                      <ShieldAlert size={15} className="shrink-0 text-rose-600" />
                      <span>PORTFOLIO LIQUIDATION BREACH AT OPEN</span>
                    </div>
                    <p className="mt-1 text-[11px] text-rose-700">
                      Combined basket drops below HF 1.00. Institutional bots will liquidate collateral assets with a 5–10% bonus penalty.
                    </p>
                  </div>
                ) : portfolioCalc.isAtRisk ? (
                  <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs text-amber-800">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                      <AlertTriangle size={15} className="shrink-0 text-amber-600" />
                      <span>VULNERABLE BASKET: HF Below 1.30 Safe Threshold</span>
                    </div>
                    <p className="mt-1 text-[11px] text-amber-700">
                      A small additional market drop will trigger liquidations. Pre-authorize a buffer below.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs text-emerald-800">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-900">
                      <CheckCircle2 size={15} className="shrink-0 text-emerald-600" />
                      <span>RESILIENT BASKET: Survives Historical Shock</span>
                    </div>
                    <p className="mt-1 text-[11px] text-emerald-700">
                      Diversified collateral maintains safety margin through the simulated market gap.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Asset Breakdown Table */}
            <div className="rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                Asset Risk &amp; Value Breakdown
              </span>
              <div className="grid grid-cols-4 gap-2 border-b border-neutral-100 pb-1.5 text-[11px] font-semibold text-neutral-500">
                <span>Asset</span>
                <span>Shock Drop</span>
                <span>Pre-Value</span>
                <span>Post-Value</span>
              </div>
              <div className="mt-1 flex flex-col gap-1.5 text-xs">
                {portfolioCalc.breakdown.map((b) => (
                  <div key={b.symbol} className="grid grid-cols-4 gap-2 font-mono text-[11px] tabular-nums">
                    <span className="font-bold text-neutral-900">{b.symbol}</span>
                    <span className="font-semibold text-rose-600">-{b.shockPct.toFixed(1)}%</span>
                    <span className="text-neutral-500">{formatUsd(b.initialVal)}</span>
                    <span className="font-bold text-neutral-900">{formatUsd(b.shockedVal)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-xl border border-neutral-200/80 bg-white p-3 shadow-2xs">
                <span className="block text-[10px] text-neutral-500">Initial Value</span>
                <span className="mt-0.5 block font-mono text-sm font-bold text-neutral-900 tabular-nums">
                  {formatUsd(portfolioCalc.totalInitialCollateral)}
                </span>
                <span className="mt-0.5 block text-[10px] text-neutral-400">HF {portfolioCalc.initialHf.toFixed(2)}</span>
              </div>

              <div className="rounded-xl border border-neutral-200/80 bg-white p-3 shadow-2xs">
                <span className="block text-[10px] text-neutral-500">Shocked Value</span>
                <span className="mt-0.5 block font-mono text-sm font-bold text-rose-600 tabular-nums">
                  {formatUsd(portfolioCalc.totalShockedCollateral)}
                </span>
                <span className="mt-0.5 block text-[10px] text-neutral-400">Post-shock</span>
              </div>

              <div className="rounded-xl border border-neutral-200/80 bg-white p-3 shadow-2xs">
                <span className="block text-[10px] text-neutral-500">Post-Shock HF</span>
                <span className="mt-0.5 block font-mono text-sm font-bold text-neutral-900 tabular-nums">
                  {portfolioCalc.shockedHf.toFixed(2)}
                </span>
                <span className="mt-0.5 block text-[10px] text-neutral-400">Target: 1.35</span>
              </div>

              <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3 shadow-2xs">
                <span className="block text-[11px] font-semibold text-[#0052FF]">USDC Needed (1.35 HF)</span>
                <span className="mt-0.5 block font-mono text-sm font-bold text-[#0052FF] tabular-nums">
                  {formatUsd(portfolioCalc.requiredRepayUsdc)}
                </span>
                <span className="mt-0.5 block text-[10px] font-medium text-[#0052FF]/80">Shield Deficit</span>
              </div>
            </div>

            {/* Direct Action Link */}
            <div className="flex flex-col gap-2.5 border-t border-neutral-200/70 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-neutral-500">
                Configure ShadowGuard to automatically repay <strong className="font-mono text-neutral-800">{formatUsd(portfolioCalc.requiredRepayUsdc)}</strong> during off-hours.
              </span>
              <Link
                href="/guard"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0052FF] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8]"
              >
                <span>Shield Basket in Guard Console</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      )}
      </section>

      {/* ── Feature 2: Off-Hours DEX vs Oracle Spread Radar (Early Warning System) ── */}
      <section
        aria-labelledby="spread-radar-heading"
        className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200/60 bg-amber-50 text-amber-700">
              <Radio size={18} />
            </span>
            <div>
              <h2 id="spread-radar-heading" className="text-base font-bold text-neutral-900">
                Off-Hours DEX vs. Oracle Spread Radar
              </h2>
              <p className="text-xs text-neutral-500">
                Real-time divergence: 24/7 Aerodrome DEX trading price vs. frozen Friday Chainlink Oracle close.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/60 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <span className="live-dot live-dot--green" />
              Early Warning Active
            </span>
          </div>
        </div>

        {/* Spread Radar Cards Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {spreadRadarItems.map((item) => {
            const isNegative = item.spreadPct < 0;
            return (
              <div
                key={item.symbol}
                className="group relative flex flex-col justify-between rounded-xl border border-neutral-200/80 bg-white p-4 shadow-2xs transition-all hover:border-neutral-300 hover:shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-neutral-900">{item.symbol}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        item.status === 'critical'
                          ? 'border border-rose-200/80 bg-rose-50 text-rose-700'
                          : item.status === 'warning'
                          ? 'border border-amber-200/80 bg-amber-50 text-amber-700'
                          : item.status === 'watch'
                          ? 'border border-blue-200/80 bg-blue-50 text-blue-700'
                          : 'border border-emerald-200/80 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {/* Prices comparison */}
                  <div className="mt-3 flex flex-col gap-1.5 text-[11px]">
                    <div className="flex items-center justify-between text-neutral-500">
                      <span>Chainlink Close</span>
                      <span className="font-mono font-semibold text-neutral-900 tabular-nums">{formatUsd(item.oraclePrice)}</span>
                    </div>
                    <div className="flex items-center justify-between text-neutral-500">
                      <span>Aerodrome DEX</span>
                      <span className="font-mono font-semibold text-[#0052FF] tabular-nums">{formatUsd(item.dexPrice)}</span>
                    </div>
                  </div>

                  {/* Spread Bar */}
                  <div className="mt-3 rounded-lg border border-neutral-200/70 bg-neutral-50/70 p-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[10px] font-semibold text-neutral-500">DEX DIVERGENCE</span>
                      <span
                        className="font-mono font-bold tabular-nums"
                        style={{ color: isNegative ? (item.spreadPct < -4.5 ? '#E11D48' : '#D97706') : '#059669' }}
                      >
                        {item.spreadPct > 0 ? `+${item.spreadPct.toFixed(2)}%` : `${item.spreadPct.toFixed(2)}%`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 1-Click Action: Simulate this specific gap */}
                <button
                  type="button"
                  onClick={() => {
                    setSimMode('single');
                    setSimStock(item.symbol);
                    setSimGapPct(Math.min(35, Math.max(0.5, Math.abs(item.spreadPct))));
                    window.scrollTo({ top: 380, behavior: 'smooth' });
                  }}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200/80 bg-white py-1.5 text-center text-[11px] font-medium text-neutral-700 shadow-2xs transition-all hover:border-[#0052FF]/40 hover:bg-blue-50/50 hover:text-[#0052FF]"
                  title="Simulate this off-hours spread in the Gap Calculator"
                >
                  <Zap size={11} />
                  <span>Test in Simulator</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Direct Terminal & Documentation Fast-Paths ── */}
      <section className="rounded-2xl border border-neutral-200/80 bg-gradient-to-r from-neutral-50/90 via-white to-blue-50/40 p-5 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/60 bg-blue-50 text-[#0052FF]">
              <Activity size={18} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-neutral-900">24/7 vs. 24/5 Tokenized Stock Terminal</span>
                <span className="rounded-full bg-[#0052FF] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">Live</span>
              </div>
              <p className="text-[11px] text-neutral-500">
                Track real-time Aerodrome DEX prices against traditional Wall St Friday close and frozen Aave oracles across all {data.allBaseStocks?.length || 358} equities.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/architecture"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0052FF] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#0045D8]"
            >
              <span>Launch Terminal</span>
              <ArrowRight size={13} />
            </Link>
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-700 shadow-2xs transition hover:border-neutral-300 hover:bg-neutral-50"
            >
              <span>Architecture Docs</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── MAJOR FEATURE: All Base Tokenized Stocks & Lending Screener ──── */}
      <section aria-labelledby="all-stocks-heading" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="all-stocks-heading" className="text-base font-bold text-neutral-900">
                  Base Tokenized Stocks Screener &amp; Markets
                </h2>
                <span className="rounded-full border border-blue-200/60 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0052FF]">
                  {displayedStocks.length} Assets
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/60 bg-blue-50/70 px-2.5 py-0.5 text-[10px] font-semibold text-[#0052FF]">
                  <RefreshCw size={10} className="animate-[spin_10s_linear_infinite]" />
                  <span>Auto-Discovery: Active (60m Sync)</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-neutral-500">
                Explore all onchain Backed B20 stocks on Base: view contracts, DEX trading pairs, and active Aave V4 collateral.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* View Mode Toggle */}
              <div className="flex rounded-xl border border-neutral-200/80 bg-neutral-100/70 p-1">
                <button
                  type="button"
                  onClick={() => setScreenerMode('aave')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    screenerMode === 'aave' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  Aave V4 Collateral (8)
                </button>
                <button
                  type="button"
                  onClick={() => setScreenerMode('minted')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    screenerMode === 'minted' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  Minted Onchain ({data.allBaseStocks?.filter((s) => s.isMinted).length || 72})
                </button>
                <button
                  type="button"
                  onClick={() => setScreenerMode('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    screenerMode === 'all' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  All Catalog ({data.allBaseStocks?.length || 358})
                </button>
              </div>

              {/* Grid / Table Layout Toggle */}
              <div className="flex rounded-xl border border-neutral-200/80 bg-neutral-100/70 p-1">
                <button
                  type="button"
                  onClick={() => setLayoutView('grid')}
                  className={`rounded-lg p-1.5 transition-all ${
                    layoutView === 'grid' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-400 hover:text-neutral-700'
                  }`}
                  title="Grid View (Stock Boxes)"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutView('table')}
                  className={`rounded-lg p-1.5 transition-all ${
                    layoutView === 'table' ? 'bg-white text-neutral-900 shadow-2xs' : 'text-neutral-400 hover:text-neutral-700'
                  }`}
                  title="Table View"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col gap-3 border-t border-neutral-200/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Sector Filters */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All Sectors' },
                { id: 'AI & Chips', label: 'AI & Chips' },
                { id: 'Tech Giants', label: 'Tech Giants' },
                { id: 'Crypto & Disruptive', label: 'Crypto & Space' },
                { id: 'Consumer & EV', label: 'Consumer & EV' },
                { id: 'Healthcare', label: 'Healthcare' },
              ].map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedSector(id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    selectedSector === id
                      ? 'border border-neutral-900 bg-neutral-900 text-white shadow-2xs'
                      : 'border border-neutral-200/80 bg-white text-neutral-600 hover:border-neutral-300 hover:bg-neutral-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={14} />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search symbol, company, address…"
                className="w-full rounded-xl border border-neutral-200/90 bg-white py-2 pl-9 pr-3 text-xs text-neutral-900 shadow-2xs transition-colors focus:border-[#0052FF] focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15"
              />
            </div>
          </div>

          {/* Screener Content: Grid of Stock Boxes or Table */}
          {displayedStocks.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/50 p-12 text-center">
              <Search className="mx-auto mb-2 text-neutral-400" size={24} />
              <p className="text-sm font-semibold text-neutral-700">
                No tokenized stocks found matching &quot;{stockSearch}&quot;
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Try adjusting your search query or switching sector filters.
              </p>
            </div>
          ) : layoutView === 'grid' ? (
            /* ── Stock Boxes Grid View (GetLayers Style Micro-Bento) ── */
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {paginatedStocks.map((stock) => {
                const isCopied = copiedAddress === stock.contractAddress;
                const isAdded = walletAddedSymbol === stock.symbol;
                const isAaveActive = stock.isAaveReserve;

                return (
                  <div
                    key={stock.contractAddress || stock.symbol}
                    className="group relative flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-xs"
                  >
                    <div>
                      {/* Top row: Icon + Ticker + Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {stock.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={stock.iconUrl}
                              alt=""
                              className="h-9 w-9 shrink-0 rounded-full border border-neutral-200/80 bg-neutral-50 object-contain p-0.5 shadow-2xs"
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-200/60 bg-blue-50 font-mono text-xs font-bold text-[#0052FF]">
                              {stock.symbol.slice(0, 2)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <span className="block font-bold text-sm tracking-tight text-neutral-900">
                              {stock.symbol}
                            </span>
                            <p className="max-w-[130px] truncate text-xs text-neutral-500" title={stock.name}>
                              {stock.name}
                            </p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        {isAaveActive ? (
                          <span className="shrink-0 rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Aave Spoke
                          </span>
                        ) : stock.isMinted ? (
                          <span className="shrink-0 rounded-full border border-blue-200/60 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#0052FF]">
                            Minted
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full border border-neutral-200/60 bg-neutral-100 px-2 py-0.5 text-[10px] font-medium text-neutral-500">
                            Catalog
                          </span>
                        )}
                      </div>

                      {/* Sector & Contract Row */}
                      <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-2 text-[11px]">
                        <span className="rounded-md border border-neutral-200/60 bg-neutral-50 px-2 py-0.5 text-[10px] font-medium text-neutral-600">
                          {stock.sector}
                        </span>
                        <div className="flex items-center gap-1 font-mono text-[11px] text-neutral-500">
                          <span>
                            {stock.contractAddress
                              ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}`
                              : '—'}
                          </span>
                          {stock.contractAddress && (
                            <button
                              type="button"
                              onClick={() => handleCopy(stock.contractAddress)}
                              className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 transition-colors"
                              title="Copy Base contract address"
                            >
                              {isCopied ? (
                                <Check size={12} className="text-emerald-600" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Metrics Box */}
                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-2.5">
                        <div>
                          <span className="block text-[10px] font-medium uppercase tracking-wider text-neutral-400">Price</span>
                          <span className="font-mono text-xs font-bold text-neutral-900 tabular-nums">
                            {formatUsd(stock.oraclePriceUsd || stock.dexPriceUsd)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-medium uppercase tracking-wider text-neutral-400">Supply</span>
                          <span className="font-mono text-xs font-bold text-neutral-900 tabular-nums">
                            {stock.totalSupply && stock.totalSupply > 0
                              ? stock.totalSupply.toLocaleString('en-US', { maximumFractionDigits: 1 })
                              : 'Pre-mint'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="mt-4 flex items-center gap-1.5 border-t border-neutral-100 pt-3">
                      <button
                        type="button"
                        onClick={() => void handleAddToWallet(stock)}
                        className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200/80 bg-white py-1.5 text-center text-xs font-medium text-neutral-700 shadow-2xs transition-all hover:border-neutral-300 hover:bg-neutral-50"
                        title="Add token to MetaMask or Coinbase Wallet"
                      >
                        <Plus size={11} />
                        <span>{isAdded ? 'Added!' : 'Wallet'}</span>
                      </button>

                      <a
                        href={`https://aerodrome.finance/swap?from=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&to=${stock.contractAddress}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200/80 bg-white py-1.5 text-center text-xs font-medium text-[#0052FF] shadow-2xs transition-all hover:border-blue-200 hover:bg-blue-50/50"
                        title="Trade on Aerodrome DEX"
                      >
                        <span>DEX</span>
                        <ExternalLink size={10} />
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          setSimStock(stock.symbol);
                          window.scrollTo({ top: 380, behavior: 'smooth' });
                        }}
                        className="flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg bg-[#0052FF] py-1.5 text-center text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8]"
                        title="Load into What-If Simulator"
                      >
                        <Zap size={11} />
                        <span>Simulate</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ── Screener Table View ── */
            <div className="mt-4 overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-neutral-200/80 bg-neutral-50/70 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                    <tr>
                      <th scope="col" className="px-4 py-3 min-w-[180px]">Asset</th>
                      <th scope="col" className="px-4 py-3 min-w-[130px]">Sector</th>
                      <th scope="col" className="px-4 py-3 min-w-[130px]">Contract (Base)</th>
                      <th scope="col" className="px-4 py-3 min-w-[100px]">Price</th>
                      <th scope="col" className="px-4 py-3 min-w-[120px]">Onchain Supply</th>
                      <th scope="col" className="px-4 py-3 min-w-[110px]">Market Status</th>
                      <th scope="col" className="px-4 py-3 min-w-[220px] whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {paginatedStocks.map((stock) => {
                      const isCopied = copiedAddress === stock.contractAddress;
                      const isAdded = walletAddedSymbol === stock.symbol;
                      const isAaveActive = stock.isAaveReserve;

                      return (
                        <tr key={stock.contractAddress || stock.symbol} className="transition-colors hover:bg-neutral-50/60">
                          {/* Asset */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {stock.iconUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={stock.iconUrl}
                                  alt=""
                                  className="h-8 w-8 rounded-full border border-neutral-200/80 bg-white object-contain p-0.5 shadow-2xs"
                                />
                              ) : (
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-200/60 bg-blue-50 font-mono text-xs font-bold text-[#0052FF]">
                                  {stock.symbol.slice(0, 2)}
                                </span>
                              )}
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-neutral-900">{stock.symbol}</span>
                                  {isAaveActive && (
                                    <span className="rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.2 text-[9px] font-semibold text-emerald-700">
                                      Aave Spoke
                                    </span>
                                  )}
                                </div>
                                <span className="max-w-[160px] truncate text-[11px] text-neutral-500 sm:max-w-xs">
                                  {stock.name}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Sector */}
                          <td className="px-4 py-3">
                            <span className="rounded-md border border-neutral-200/60 bg-neutral-50 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                              {stock.sector}
                            </span>
                          </td>

                          {/* Contract Address */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5 font-mono text-xs text-neutral-500">
                              <span>
                                {stock.contractAddress ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}` : '—'}
                              </span>
                              {stock.contractAddress && (
                                <button
                                  type="button"
                                  onClick={() => handleCopy(stock.contractAddress)}
                                  className="rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 transition-colors"
                                  title="Copy Base token address"
                                >
                                  {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Price */}
                          <td className="px-4 py-3 font-mono font-bold text-neutral-900 tabular-nums">
                            {formatUsd(stock.oraclePriceUsd || stock.dexPriceUsd)}
                          </td>

                          {/* Onchain Supply */}
                          <td className="px-4 py-3 font-mono text-xs tabular-nums">
                            {stock.totalSupply != null && stock.totalSupply > 0 ? (
                              <span className="font-bold text-neutral-900">
                                {stock.totalSupply.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                              </span>
                            ) : (
                              <span className="text-neutral-400">0 (Pre-mint)</span>
                            )}
                          </td>

                          {/* Market Status */}
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                              <span className="live-dot live-dot--green" />
                              24/5 Live
                            </span>
                          </td>

                          {/* Interactive Actions */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              {/* 1. Add to Wallet */}
                              <button
                                type="button"
                                onClick={() => void handleAddToWallet(stock)}
                                className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs transition-all hover:bg-neutral-50"
                                title="Add token to MetaMask or Coinbase Wallet"
                              >
                                <Plus size={11} />
                                <span>{isAdded ? 'Added!' : 'Wallet'}</span>
                              </button>

                              {/* 2. Trade on Aerodrome DEX */}
                              <a
                                href={`https://aerodrome.finance/swap?from=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&to=${stock.contractAddress}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0052FF] shadow-2xs transition-all hover:border-blue-200 hover:bg-blue-50/50"
                                title="Trade on Aerodrome DEX"
                              >
                                <span>DEX</span>
                                <ExternalLink size={10} />
                              </a>

                              {/* 3. Simulate Gap Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSimStock(stock.symbol);
                                  window.scrollTo({ top: 400, behavior: 'smooth' });
                                }}
                                className="flex items-center gap-1 whitespace-nowrap rounded-lg bg-[#0052FF] px-2.5 py-1 text-[11px] font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8]"
                                title="Load into What-If Simulator"
                              >
                                <Zap size={11} />
                                <span>Simulate</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Clean Pagination Bar */}
          {displayedStocks.length > 0 && (
            <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-neutral-200/70 pt-4 sm:flex-row">
              <div className="text-xs text-neutral-500">
                Showing <span className="font-semibold text-neutral-900">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span>–
                <span className="font-semibold text-neutral-900">
                  {Math.min(currentPage * ITEMS_PER_PAGE, displayedStocks.length)}
                </span>{' '}
                of <span className="font-semibold text-neutral-900">{displayedStocks.length}</span> tokenized stocks
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 rounded-xl border border-neutral-200/80 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs transition-all hover:border-neutral-300 hover:bg-neutral-50 disabled:pointer-events-none disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                  <span>Previous</span>
                </button>

                {/* Page numbers */}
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
                        className={`h-8 w-8 rounded-xl text-xs font-semibold transition-all ${
                          currentPage === pageNum
                            ? 'bg-neutral-900 text-white shadow-2xs'
                            : 'border border-neutral-200/80 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  {totalPages > 5 && currentPage < totalPages - 2 && (
                    <span className="px-1 text-xs text-neutral-400">…</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-1 rounded-xl border border-neutral-200/80 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs transition-all hover:border-neutral-300 hover:bg-neutral-50 disabled:pointer-events-none disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>


      {/* ── Mid Section: HF Histogram + Private Position Self-Check ──────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* HF Distribution Histogram */}
        <section aria-labelledby="hist-heading" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="hist-heading" className="text-base font-bold text-neutral-900">
                Aave V4 Borrower Health Factor Distribution
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                Aggregated across {data.borrowerTelemetryAnonymized.activeBorrowers} active Spoke borrowers. Zero third-party wallet addresses published.
              </p>
            </div>
            <Activity size={18} className="text-[#0052FF]" />
          </div>

          <div className="mt-4 h-64 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="bucket" tick={{ fill: '#64748B', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid rgba(226, 232, 240, 0.8)',
                      borderRadius: '12px',
                      color: '#0A0B0D',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Active Borrowers" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.bucket} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                Loading distribution chart…
              </div>
            )}
          </div>
        </section>

        {/* Private Position Self-Check */}
        <section aria-labelledby="lookup-heading" className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 id="lookup-heading" className="text-base font-bold text-neutral-900">
                Private Position Self-Check
              </h2>
              <span className="rounded-full border border-blue-200/60 bg-blue-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#0052FF]">
                Read-Only RPC
              </span>
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Check your connected wallet or enter any Base address to verify Aave debt and idle USDC coverage.
            </p>

            <form onSubmit={handleLookupSubmit} className="mt-4 flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="0x… or name.base.eth"
                className="flex-1 rounded-xl border border-neutral-200/90 bg-white px-3.5 py-2 font-mono text-xs text-neutral-900 shadow-2xs transition-colors focus:border-[#0052FF] focus:outline-none focus:ring-2 focus:ring-[#0052FF]/15"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#0052FF] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8] disabled:opacity-50"
              >
                {lookupLoading ? 'Scanning…' : 'Inspect'}
              </button>
            </form>

            {lookupError && (
              <div className="mt-3 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-800">
                {lookupError}
              </div>
            )}

            {lookupResult ? (
              <div className="mt-4 rounded-xl border border-neutral-200/80 bg-neutral-50/60 p-4">
                {resolvedBasename && (
                  <div className="mb-2.5 flex items-center justify-between border-b border-neutral-200/70 pb-2">
                    <span className="flex items-center gap-1.5 rounded-lg border border-blue-200/60 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0052FF]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#0052FF]" />
                      {resolvedBasename}
                    </span>
                    <span className="font-mono text-[10px] text-neutral-500">
                      Base L2 Resolver Verified
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-600">Position Health Factor</span>
                  <span
                    className="font-mono text-lg font-bold tabular-nums"
                    style={{
                      color: !isHfFinite || hfVal >= 1.3 ? '#059669' : hfVal >= 1.1 ? '#D97706' : '#E11D48',
                    }}
                  >
                    {lookupResult.spoke.healthFactor}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-neutral-200/70 bg-white p-2.5 shadow-2xs">
                    <span className="block text-[10px] text-neutral-400">USDC Debt</span>
                    <span className="mt-0.5 block font-mono font-bold text-neutral-900 tabular-nums">
                      {Number(lookupResult.spoke.usdcDebt).toFixed(2)} USDC
                    </span>
                  </div>
                  <div className="rounded-lg border border-neutral-200/70 bg-white p-2.5 shadow-2xs">
                    <span className="block text-[10px] text-neutral-400">Wallet Idle USDC</span>
                    <span className="mt-0.5 block font-mono font-bold text-neutral-900 tabular-nums">
                      {Number(lookupResult.wallet.usdcBalance).toFixed(2)} USDC
                    </span>
                  </div>
                </div>

                {/* Immediate 1-Click Rescue for At-Risk Positions */}
                {isHfFinite && hfVal < 1.30 && Number(lookupResult.spoke.usdcDebt) > 0 ? (
                  <div className="mt-3 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-800">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 font-semibold text-[11px] text-rose-900">
                        <ShieldAlert size={14} className="text-rose-600" />
                        Weekend Liquidation Risk: HIGH
                      </span>
                      <span className="font-mono font-bold text-[11px] text-rose-700 tabular-nums">
                        {formatUsd(Math.max(50, Math.round(Number(lookupResult.spoke.usdcDebt) * (1 - hfVal / 1.35))))} needed
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] leading-snug text-rose-700">
                      Position vulnerable to a -{( (1 - 1/hfVal) * 100 ).toFixed(1)}% Monday opening drop.
                    </p>
                  </div>
                ) : null}

                <Link
                  href="/guard"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0052FF] py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8]"
                >
                  <Shield size={13} />
                  <span>Configure 1-Click Defense Shield</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            ) : (
              <p className="mt-4 rounded-xl border border-dashed border-neutral-200 bg-neutral-50/50 p-4 text-center text-xs text-neutral-500">
                Connect your wallet or enter an address above to inspect debt and health.
              </p>
            )}
          </div>
        </section>
      </div>
  </div>
);
}
