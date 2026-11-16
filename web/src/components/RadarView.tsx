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

  // 3-Layer Reality & Live Market State Matrix state
  const [activeLayerTab, setActiveLayerTab] = useState<'matrix' | 'layer1' | 'layer2' | 'layer3'>('matrix');

  const marketStatus = useMemo(() => {
    if (!mounted) {
      return {
        isWeekend: false,
        isRegularHours: true,
        isPreMarket: false,
        isAfterHours: false,
        estTimeFormatted: '— ET',
        dayName: 'Weekday',
      };
    }
    const now = new Date();
    try {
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
  }, [mounted]);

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
    if (!isAddress(clean, { strict: false })) {
      setLookupError('Enter a valid Base wallet address beginning with 0x.');
      setLookupResult(null);
      return;
    }
    setLookupLoading(true);
    setLookupResult(null);
    setLookupError(null);
    try {
      const res = await fetch(`/api/position/${encodeURIComponent(clean)}`);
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

      {/* ── Top Protocol KPI Cards ────────────────────────────────────────── */}
      <section aria-label="Protocol telemetry summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1 */}
        <div className="stat-card stat-card--blue">
          <div className="stat-card__label">Aave V4 USDC Supplied / Debt</div>
          <div className="stat-card__value text-lg">
            {formatUsd(usdcSupplied)} <span className="text-sm font-normal text-[#64748B]">/ {formatUsd(usdcBorrowed)}</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="sg-progress flex-1">
              <div className="sg-progress__bar bg-[#0052FF]" style={{ width: `${Math.min(utilizationNum, 100)}%` }} />
            </div>
            <span className="font-mono text-xs font-semibold text-[#0052FF]">{utilizationPct}% util</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="stat-card stat-card--blue">
          <div className="stat-card__label">Active Single-USDC Borrowers</div>
          <div className="stat-card__value">
            {data.borrowerTelemetryAnonymized.singleUsdcBorrowCount}{' '}
            <span className="text-sm font-normal text-[#64748B]">/ {data.borrowerTelemetryAnonymized.activeBorrowers}</span>
          </div>
          <div className="stat-card__sub flex items-center gap-2">
            <span>Median HF: <strong className="text-[#0A0B0D]">{data.borrowerTelemetryAnonymized.medianHf?.toFixed(2) ?? '—'}</strong></span>
            <span>·</span>
            <span>Min: <strong className="text-[#D97706]">{data.borrowerTelemetryAnonymized.minHf?.toFixed(3) ?? '—'}</strong></span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="stat-card stat-card--amber">
          <div className="stat-card__label">Positions Under 1.30 HF</div>
          <div className="stat-card__value flex items-center gap-2 text-[#D97706]">
            <span>{under130} accounts</span>
            <span className="pill pill-amber text-[10px]">Off-Hours Sensitive</span>
          </div>
          <div className="stat-card__sub">
            {data.borrowerTelemetryAnonymized.giverAuthorizedActiveCount} / {data.borrowerTelemetryAnonymized.activeBorrowers} authorized GIVER router
          </div>
        </div>

        {/* KPI 4 */}
        <div className="stat-card stat-card--green">
          <div className="stat-card__label">Base Tokenized Universe</div>
          <div className="stat-card__value flex items-center gap-2 text-[#059669]">
            <span>{data.allBaseStocks?.filter((s) => s.isMinted).length || 72} Minted</span>
            <span className="text-sm font-normal text-[#64748B]">({data.allBaseStocks?.length || 358} total)</span>
          </div>
          <div className="stat-card__sub text-[#059669]">
            ✓ Backed B20 contracts deployed on Base
          </div>
        </div>
      </section>

      {/* ── HERO FEATURE: Interactive Monday Open Gap & Liquidation Simulator ── */}
      <section
        aria-labelledby="sim-heading"
        className="rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-sm"
        style={{ borderTop: '4px solid #0052FF' }}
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
          <div className="flex rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => setSimMode('single')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                simMode === 'single' ? 'bg-[#0052FF] text-white shadow-sm' : 'text-[#475569] hover:text-[#0A0B0D]'
              }`}
            >
              Single Asset Gap
            </button>
            <button
              type="button"
              onClick={() => setSimMode('portfolio')}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                simMode === 'portfolio' ? 'bg-[#0052FF] text-white shadow-sm' : 'text-[#475569] hover:text-[#0A0B0D]'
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
          <div className="flex flex-col gap-4 rounded-lg bg-[#F8FAFC] p-4 border border-[#E2E8F0] lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">Position Parameters</span>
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
                <label htmlFor="sim-shares" className="mb-1 block text-xs font-semibold text-[#0A0B0D]">
                  Collateral Shares
                </label>
                <input
                  id="sim-shares"
                  type="number"
                  min="0.1"
                  step="1"
                  value={simCollateralShares}
                  onChange={(e) => setSimCollateralShares(Math.max(0.1, Number(e.target.value)))}
                  className="sg-input w-full bg-white font-mono text-xs"
                />
                <span className="mt-1 block text-[10px] text-[#64748B]">
                  ≈ {formatUsd(simCollateralShares * activeSimStockInfo.priceUsd)}
                </span>
              </div>

              <div>
                <label htmlFor="sim-debt" className="mb-1 block text-xs font-semibold text-[#0A0B0D]">
                  USDC Debt ($)
                </label>
                <input
                  id="sim-debt"
                  type="number"
                  min="1"
                  step="100"
                  value={simUsdcDebt}
                  onChange={(e) => setSimUsdcDebt(Math.max(1, Number(e.target.value)))}
                  className="sg-input w-full bg-white font-mono text-xs"
                />
                <span className="mt-1 block text-[10px] text-[#64748B]">
                  Current HF: <strong className="text-[#0A0B0D]">{simCalc.initialHf.toFixed(2)}</strong>
                </span>
              </div>
            </div>

            {/* Gap Slider */}
            <div className="mt-2 border-t border-[#E2E8F0] pt-3">
              <div className="flex items-center justify-between">
                <label htmlFor="sim-gap-slider" className="text-xs font-bold text-[#0A0B0D]">
                  Simulate Monday Open Gap Drop
                </label>
                <span className="font-mono text-sm font-extrabold text-[#DC2626]">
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
                className="mt-2 w-full cursor-pointer accent-[#DC2626]"
              />

              {/* Quick Gap Preset Pills */}
              <div className="mt-2 flex flex-wrap gap-1.5">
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
                    className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[10px] font-semibold text-[#475569] hover:bg-[#F1F5F9]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results Output Column (7 cols) */}
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E2E8F0] p-4 lg:col-span-7">
            {/* Visual Health Gauge After Gap */}
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                  Projected Health Factor (Post -{simGapPct}% Gap)
                </span>
                <span
                  className="font-mono text-2xl font-extrabold"
                  style={{
                    color: simCalc.isLiquidated ? '#DC2626' : simCalc.isAtRisk ? '#D97706' : '#059669',
                  }}
                >
                  {simCalc.simulatedHf > 10 ? '> 10.0' : simCalc.simulatedHf.toFixed(3)}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-[#E2E8F0]">
                <div style={{ width: '20%', background: '#DC2626' }} title="Liquidation Zone (< 1.00)" />
                <div style={{ width: '20%', background: '#F59E0B' }} title="At-Risk Zone (1.00–1.20)" />
                <div style={{ width: '20%', background: '#3B82F6' }} title="Safe Buffer (1.20–1.35)" />
                <div style={{ width: '40%', background: '#10B981' }} title="Fortress (> 1.35)" />
              </div>

              {/* Alert Badge */}
              <div className="mt-3">
                {simCalc.isLiquidated ? (
                  <div className="notice notice--red flex items-center gap-2 text-xs">
                    <ShieldAlert size={16} className="text-[#DC2626]" />
                    <span>
                      <strong>INSTANT LIQUIDATION AT OPEN:</strong> Position breaches HF 1.00. Borrower will incur a 5–10% liquidation bonus penalty.
                    </span>
                  </div>
                ) : simCalc.isAtRisk ? (
                  <div className="notice notice--amber flex items-center gap-2 text-xs">
                    <AlertTriangle size={16} className="text-[#D97706]" />
                    <span>
                      <strong>VULNERABLE POSITION:</strong> Health factor drops below 1.30 safe buffer. A further price decline liquidates this loan.
                    </span>
                  </div>
                ) : (
                  <div className="notice notice--green flex items-center gap-2 text-xs">
                    <CheckCircle2 size={16} className="text-[#059669]" />
                    <span>
                      <strong>SAFE THROUGH GAP:</strong> Position survives a -{simGapPct}% opening drop while maintaining safe margin.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Diagnostic Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="block text-[11px] font-medium text-[#64748B]">Liquidation Price</span>
                <span className="font-mono text-sm font-bold text-[#DC2626]">
                  {formatUsd(simCalc.liquidationPrice)}
                </span>
                <span className="block text-[10px] text-[#64748B] mt-0.5">
                  Current: {formatUsd(simCalc.P0)}
                </span>
              </div>

              <div className="rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="block text-[11px] font-medium text-[#64748B]">Max Gap Tolerance</span>
                <span className="font-mono text-sm font-bold text-[#0A0B0D]">
                  -{simCalc.maxDropTolerancePct.toFixed(1)}%
                </span>
                <span className="block text-[10px] text-[#64748B] mt-0.5">
                  Drop to liquidation
                </span>
              </div>

              <div className="rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="block text-[11px] font-medium text-[#64748B]">Simulated Price</span>
                <span className="font-mono text-sm font-bold text-[#475569]">
                  {formatUsd(simCalc.simulatedPrice)}
                </span>
                <span className="block text-[10px] text-[#64748B] mt-0.5">
                  -{simGapPct}% drop
                </span>
              </div>

              <div className="rounded-lg bg-[#EBF2FF] p-3 border border-[#BFDBFE]">
                <span className="block text-[11px] font-bold text-[#0052FF]">USDC Needed (1.35 HF)</span>
                <span className="font-mono text-sm font-extrabold text-[#0052FF]">
                  {formatUsd(simCalc.requiredRepayUsdc)}
                </span>
                <span className="block text-[10px] text-[#0052FF] mt-0.5 font-medium">
                  ShadowGuard Deficit
                </span>
              </div>
            </div>

            {/* Direct Action Link */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#E2E8F0] pt-3">
              <span className="text-xs text-[#64748B]">
                Configure ShadowGuard to automatically repay <strong>{formatUsd(simCalc.requiredRepayUsdc)}</strong> during off-hours.
              </span>
              <Link
                href="/guard"
                className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 text-xs font-bold"
              >
                <span>Shield in Guard Console</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
        ) : (
        /* ── Feature 3: Multi-Asset Portfolio Stress-Tester Grid ── */
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Portfolio Left Column (5 cols) */}
          <div className="flex flex-col gap-4 rounded-lg bg-[#F8FAFC] p-4 border border-[#E2E8F0] lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Collateral Basket Assets
              </span>
              <span className="text-[11px] font-semibold text-[#0052FF]">
                {portfolioItems.length} Assets
              </span>
            </div>

            {/* Asset Rows */}
            <div className="flex flex-col gap-2">
              {portfolioItems.map((item, idx) => (
                <div
                  key={item.symbol}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white p-2.5 border border-[#E2E8F0]"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EBF2FF] font-mono text-xs font-bold text-[#0052FF]">
                      {item.symbol.slice(0, 2)}
                    </span>
                    <div>
                      <span className="font-bold text-xs text-[#0A0B0D] block">{item.symbol}</span>
                      <span className="text-[10px] text-[#64748B] font-mono">
                        {formatUsd(item.priceUsd)} · {((item.cfBps) / 100).toFixed(0)}% LTV
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-20">
                      <label className="text-[9px] text-[#64748B] block">Shares</label>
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
                        className="sg-input w-full bg-[#F8FAFC] py-0.5 px-1.5 text-xs font-mono font-bold"
                      />
                    </div>
                    {portfolioItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setPortfolioItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-[#94A3B8] hover:text-[#DC2626]"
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
                className="sg-input w-full bg-white text-xs font-mono"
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
            <div className="border-t border-[#E2E8F0] pt-3">
              <label htmlFor="portfolio-debt" className="mb-1 block text-xs font-semibold text-[#0A0B0D]">
                Total USDC Borrowed Debt ($)
              </label>
              <input
                id="portfolio-debt"
                type="number"
                min="100"
                step="500"
                value={portfolioDebtUsdc}
                onChange={(e) => setPortfolioDebtUsdc(Math.max(100, Number(e.target.value)))}
                className="sg-input w-full bg-white font-mono text-xs font-bold"
              />
              <span className="mt-1 block text-[10px] text-[#64748B]">
                Current Basket HF: <strong className="text-[#0A0B0D]">{portfolioCalc.initialHf.toFixed(2)}</strong> · Total Value: <strong className="text-[#0A0B0D]">{formatUsd(portfolioCalc.totalInitialCollateral)}</strong>
              </span>
            </div>

            {/* Historical Crisis Scenarios */}
            <div className="border-t border-[#E2E8F0] pt-3">
              <span className="block text-xs font-bold text-[#0A0B0D] mb-1.5">
                Apply Historical Crisis Shock
              </span>
              <div className="grid grid-cols-2 gap-1.5">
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
                    className={`rounded-lg p-2 text-left transition-all ${
                      portfolioScenario === id
                        ? 'border-2 border-[#0052FF] bg-[#EBF2FF]'
                        : 'border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span className="block text-[11px] font-bold text-[#0A0B0D]">{label}</span>
                    <span className="block text-[9px] text-[#64748B]">{desc}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Portfolio Right Column (7 cols) */}
          <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#E2E8F0] p-4 lg:col-span-7">
            {/* Health Factor Gauge */}
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Projected Portfolio Health Factor (Post-Shock)
                  </span>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    Scenario: <strong className="text-[#0A0B0D] uppercase">{portfolioScenario}</strong>
                  </div>
                </div>
                <div
                  className="font-mono text-3xl font-extrabold tracking-tight"
                  style={{
                    color: portfolioCalc.isLiquidated ? '#DC2626' : portfolioCalc.isAtRisk ? '#D97706' : '#059669',
                  }}
                >
                  {portfolioCalc.shockedHf > 99 ? '∞' : portfolioCalc.shockedHf.toFixed(3)}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full transition-all duration-300 rounded-full"
                  style={{
                    width: `${Math.min(100, (portfolioCalc.shockedHf / 2.0) * 100)}%`,
                    backgroundColor: portfolioCalc.isLiquidated ? '#DC2626' : portfolioCalc.isAtRisk ? '#D97706' : '#059669',
                  }}
                />
              </div>

              {/* Status Notice */}
              <div className="mt-4">
                {portfolioCalc.isLiquidated ? (
                  <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                    <div className="flex items-center gap-1.5 font-bold">
                      <ShieldAlert size={14} className="text-[#DC2626]" />
                      PORTFOLIO LIQUIDATION BREACH AT OPEN
                    </div>
                    <p className="mt-1 text-[11px] text-[#B91C1C]">
                      Combined basket drops below HF 1.00. Institutional bots will liquidate collateral assets with a 5–10% bonus penalty.
                    </p>
                  </div>
                ) : portfolioCalc.isAtRisk ? (
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#92400E]">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle size={14} className="text-[#D97706]" />
                      VULNERABLE BASKET: HF Below 1.30 Safe Threshold
                    </div>
                    <p className="mt-1 text-[11px] text-[#B45309]">
                      A small additional market drop will trigger liquidations. Pre-authorize a buffer below.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#166534]">
                    <div className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 size={14} className="text-[#16A34A]" />
                      RESILIENT BASKET: Survives Historical Shock
                    </div>
                    <p className="mt-1 text-[11px] text-[#15803D]">
                      Diversified collateral maintains safety margin through the simulated market gap.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Asset Breakdown Table */}
            <div className="rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
              <span className="block text-[11px] font-bold text-[#475569] mb-2 uppercase tracking-wider">
                Asset Risk &amp; Value Breakdown
              </span>
              <div className="grid grid-cols-4 gap-2 text-[11px] font-semibold text-[#64748B] border-b border-[#E2E8F0] pb-1">
                <span>Asset</span>
                <span>Shock Drop</span>
                <span>Pre-Value</span>
                <span>Post-Value</span>
              </div>
              <div className="flex flex-col gap-1 mt-1 text-xs">
                {portfolioCalc.breakdown.map((b) => (
                  <div key={b.symbol} className="grid grid-cols-4 gap-2 font-mono text-[11px]">
                    <span className="font-bold text-[#0A0B0D]">{b.symbol}</span>
                    <span className="text-[#DC2626] font-semibold">-{b.shockPct.toFixed(1)}%</span>
                    <span className="text-[#64748B]">{formatUsd(b.initialVal)}</span>
                    <span className="text-[#0A0B0D] font-bold">{formatUsd(b.shockedVal)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="block text-[10px] text-[#64748B]">Initial Value</span>
                <span className="font-mono text-sm font-bold text-[#0A0B0D]">
                  {formatUsd(portfolioCalc.totalInitialCollateral)}
                </span>
                <span className="block text-[10px] text-[#64748B] mt-0.5">HF {portfolioCalc.initialHf.toFixed(2)}</span>
              </div>

              <div className="rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="block text-[10px] text-[#64748B]">Shocked Value</span>
                <span className="font-mono text-sm font-bold text-[#DC2626]">
                  {formatUsd(portfolioCalc.totalShockedCollateral)}
                </span>
                <span className="block text-[10px] text-[#DC2626] mt-0.5">Post-shock</span>
              </div>

              <div className="rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <span className="block text-[10px] text-[#64748B]">Post-Shock HF</span>
                <span className="font-mono text-sm font-bold text-[#0A0B0D]">
                  {portfolioCalc.shockedHf.toFixed(2)}
                </span>
                <span className="block text-[10px] text-[#64748B] mt-0.5">Target: 1.35</span>
              </div>

              <div className="rounded-lg bg-[#EBF2FF] p-3 border border-[#BFDBFE]">
                <span className="block text-[11px] font-bold text-[#0052FF]">USDC Needed (1.35 HF)</span>
                <span className="font-mono text-sm font-extrabold text-[#0052FF]">
                  {formatUsd(portfolioCalc.requiredRepayUsdc)}
                </span>
                <span className="block text-[10px] text-[#0052FF] mt-0.5 font-medium">Shield Deficit</span>
              </div>
            </div>

            {/* Direct Action Link */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#E2E8F0] pt-3">
              <span className="text-xs text-[#64748B]">
                Configure ShadowGuard to automatically repay <strong>{formatUsd(portfolioCalc.requiredRepayUsdc)}</strong> during off-hours.
              </span>
              <Link
                href="/guard"
                className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 text-xs font-bold"
              >
                <span>Shield Basket in Guard Console</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}
      </section>

      {/* ── Feature 2: Off-Hours DEX vs Oracle Spread Radar (Early Warning System) ── */}
      <section
        aria-labelledby="spread-radar-heading"
        className="rounded-xl border border-[#CBD5E1] bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#D97706]">
              <Radio size={18} />
            </span>
            <div>
              <h2 id="spread-radar-heading" className="text-lg font-bold text-[#0A0B0D]">
                Off-Hours DEX vs. Oracle Spread Radar
              </h2>
              <p className="text-xs text-[#64748B]">
                Real-time divergence: 24/7 Aerodrome DEX trading price vs. frozen Friday Chainlink Oracle close.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="pill pill-green flex items-center gap-1.5 text-[11px]">
              <span className="live-dot live-dot--green" />
              Early Warning Active
            </span>
          </div>
        </div>

        {/* Spread Radar Cards Grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {spreadRadarItems.map((item) => {
            const isNegative = item.spreadPct < 0;
            return (
              <div
                key={item.symbol}
                className="group relative flex flex-col justify-between rounded-xl border-2 border-[#CBD5E1] bg-white p-3.5 shadow-xs transition-all hover:border-[#0052FF] hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-extrabold text-[#0A0B0D]">{item.symbol}</span>
                    <span
                      className={`pill text-[10px] font-bold ${
                        item.status === 'critical'
                          ? 'pill-red'
                          : item.status === 'warning'
                          ? 'pill-amber'
                          : item.status === 'watch'
                          ? 'pill-blue'
                          : 'pill-green'
                      }`}
                    >
                      {item.status.toUpperCase()}
                    </span>
                  </div>

                  {/* Prices comparison */}
                  <div className="mt-2.5 flex flex-col gap-1 text-[11px]">
                    <div className="flex items-center justify-between text-[#64748B]">
                      <span>Chainlink Close</span>
                      <span className="font-mono font-semibold text-[#0A0B0D]">{formatUsd(item.oraclePrice)}</span>
                    </div>
                    <div className="flex items-center justify-between text-[#64748B]">
                      <span>Aerodrome DEX</span>
                      <span className="font-mono font-semibold text-[#0052FF]">{formatUsd(item.dexPrice)}</span>
                    </div>
                  </div>

                  {/* Spread Bar */}
                  <div className="mt-2.5 rounded-lg bg-[#F8FAFC] p-2 border border-[#E2E8F0]">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#64748B] text-[10px] font-semibold">DEX DIVERGENCE</span>
                      <span
                        className="font-mono font-bold"
                        style={{ color: isNegative ? (item.spreadPct < -4.5 ? '#DC2626' : '#D97706') : '#059669' }}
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
                  className="mt-3 flex w-full items-center justify-center gap-1 rounded-md border border-[#CBD5E1] bg-white py-1 text-center text-[10px] font-bold text-[#475569] hover:border-[#0052FF] hover:bg-[#EBF2FF] hover:text-[#0052FF] transition-all"
                  title="Simulate this off-hours spread in the Gap Calculator"
                >
                  <Zap size={10} />
                  <span>Test in Simulator</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Bonus: 3-Layer Asymmetry Architecture & Live Market Matrix (Part 1 Explainer) ── */}
      <section
        aria-labelledby="asymmetry-heading"
        className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs"
      >
        {/* Header & Live Market Clock Bar */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-[#E2E8F0] pb-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#0052FF] ring-4 ring-[#EBF2FF]/60">
              <Layers size={20} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="asymmetry-heading" className="text-base font-bold text-[#0A0B0D]">
                  Why Tokenized Stocks Need Gap Defense: The 3-Layer Reality
                </h2>
                <span className="rounded bg-[#0052FF] px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                  24/7 vs 24/5
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5">
                The fundamental structural asymmetry between continuous onchain tokens, institutional custody, and money market oracles.
              </p>
            </div>
          </div>

          {/* Live Dynamic Status Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Layer 1 Status */}
            <div className="flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EBF2FF] px-2.5 py-1 text-[11px] font-medium text-[#1E40AF]">
              <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
              <span>Layer 1: <strong>24/7/365 Onchain Active</strong></span>
            </div>

            {/* Layer 2 Status */}
            <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
              marketStatus.isRegularHours
                ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
                : marketStatus.isWeekend
                ? 'border-[#FECDD3] bg-[#FFE4E6] text-[#9F1239]'
                : 'border-[#FEF08A] bg-[#FEF9C3] text-[#854D0E]'
            }`}>
              <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : marketStatus.isWeekend ? 'bg-[#EF4444]' : 'bg-[#EAB308]'}`} />
              <span>Layer 2: <strong>{marketStatus.isRegularHours ? 'TradFi Regular Open' : marketStatus.isWeekend ? 'TradFi Weekend Frozen' : 'TradFi Closed (After-Hours)'}</strong> ({marketStatus.estTimeFormatted})</span>
            </div>

            {/* Layer 3 Status */}
            <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
              marketStatus.isRegularHours
                ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
                : 'border-[#FED7AA] bg-[#FFEDD5] text-[#9A3412]'
            }`}>
              <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : 'bg-[#F97316]'}`} />
              <span>Layer 3: <strong>{marketStatus.isRegularHours ? 'Spoke Oracle Updating' : 'Spoke Oracle Frozen at Friday Close'}</strong></span>
            </div>
          </div>
        </div>

        {/* Tab Selection Switcher */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-[#F1F5F9] pb-3">
          <button
            type="button"
            onClick={() => setActiveLayerTab('matrix')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeLayerTab === 'matrix'
                ? 'bg-[#0052FF] text-white shadow-xs'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
            }`}
          >
            📊 All 3 Layers Comparison Matrix
          </button>
          <button
            type="button"
            onClick={() => setActiveLayerTab('layer1')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeLayerTab === 'layer1'
                ? 'bg-[#0052FF] text-white shadow-xs'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
            }`}
          >
            🟢 Layer 1: Onchain Token (24/7/365)
          </button>
          <button
            type="button"
            onClick={() => setActiveLayerTab('layer2')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeLayerTab === 'layer2'
                ? 'bg-[#0052FF] text-white shadow-xs'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
            }`}
          >
            🟡 Layer 2: Institutional Custody (24/5)
          </button>
          <button
            type="button"
            onClick={() => setActiveLayerTab('layer3')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeLayerTab === 'layer3'
                ? 'bg-[#0052FF] text-white shadow-xs'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
            }`}
          >
            🔴 Layer 3: Aave V4 & Oracles (24/5 Frozen)
          </button>
        </div>

        {/* Tab 1: Comprehensive Comparison Matrix */}
        {activeLayerTab === 'matrix' && (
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
                  <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Pricing Engine</td>
                  <td className="px-4 py-3 text-[#475569]">Constant product AMM swaps (x · y = k)</td>
                  <td className="px-4 py-3 text-[#475569]">Continuous limit order book auctions</td>
                  <td className="px-4 py-3 text-[#475569]">Chainlink offchain aggregated VWAP feeds</td>
                  <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">Real-time DEX vs. Oracle Spread Radar</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Flash Loan Exploit Risk</td>
                  <td className="px-4 py-3 text-[#DC2626]">High in shallow weekend pools ($10k-$50k)</td>
                  <td className="px-4 py-3 text-[#475569]">Zero (TradFi lacks atomic composition)</td>
                  <td className="px-4 py-3 text-[#16A34A] font-medium">Immune (frozen feeds ignore DEX swings)</td>
                  <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">0% exploit risk (Keeper cannot steal funds)</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Weekend Price Volatility</td>
                  <td className="px-4 py-3 text-[#0052FF] font-medium">Trades freely; drops -8% to -20% on news</td>
                  <td className="px-4 py-3 text-[#475569]">Zero trades recorded (Settlement paused)</td>
                  <td className="px-4 py-3 text-[#D97706] font-medium">Artificially flat at Friday closing price</td>
                  <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">Calculates weekend gap deficit &amp; alerts</td>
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

        {/* Tab 2: Layer 1 Deep Dive */}
        {activeLayerTab === 'layer1' && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#EBF2FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0052FF]">
                CONTINUOUS EXECUTION
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">24/7/365 Onchain Tokens</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                Backed Finance bTokens (like <strong>NVDAc</strong>, <strong>AAPLc</strong>, <strong>TSLAc</strong>) are standard Base ERC-20 tokens. They can be transferred, traded, deposited, and borrowed at 3:00 AM on Sunday with standard 2-second Base block finality.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#EBF2FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0052FF]">
                WEEKEND PRICE DISCOVERY
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Aerodrome DEX Pools</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                When weekend geopolitical events or Sunday earnings leaks occur, global crypto participants trade immediately on Aerodrome DEX. Prices move in real time, establishing a weekend fair value hours before traditional brokerages open.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#DC2626]">
                THE LIQUIDITY CATCH
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Shallow Weekend Depth</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                Off-hours DEX pools hold $10,000–$50,000 in liquidity. While sufficient for retail price discovery, this shallow depth means money markets like Aave V4 cannot use DEX pools directly without risking catastrophic flash loan manipulation.
              </p>
            </div>
          </div>
        )}

        {/* Tab 3: Layer 2 Deep Dive */}
        {activeLayerTab === 'layer2' && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D97706]">
                LEGAL BACKING
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">1:1 Physical Equities</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                Each tokenized stock is 100% asset-backed by real underlying shares deposited in Swiss banking institutions (e.g. InCore Bank, Maerki Baumann &amp; Co). Tracked by official Swiss ISINs and ADGM identifiers.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D97706]">
                SETTLEMENT INFRASTRUCTURE
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">DTCC &amp; T+1 Clearing</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                Real stock shares trade on NASDAQ and NYSE and settle through the Depository Trust &amp; Clearing Corporation (DTCC). Trading strictly halts at Friday 4:00 PM ET (extended till 8:00 PM ET) and stays closed all weekend.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D97706]">
                OPERATIONAL BOUNDARY
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">No Weekend Mint / Redeem</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                Because custodian banks and brokerages are closed over the weekend, no new physical shares can be created or redeemed. Token supply is functionally static from Friday 8:00 PM ET until Monday 9:30 AM ET.
              </p>
            </div>
          </div>
        )}

        {/* Tab 4: Layer 3 Deep Dive */}
        {activeLayerTab === 'layer3' && (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                PROTOCOL SAFETY
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Why Aave Freezes Feeds</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                Aave V4 deliberately relies on institutional Chainlink feeds rather than onchain DEX pools. Freezing prices at Friday 8:00 PM ET completely eliminates the threat of weekend flash loan attacks draining the Spoke lending pool.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#DC2626]">
                THE VULNERABILITY
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">$7.07M USDC Debt at Risk</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                Across 308 active Spoke accounts, 62 borrowers sit with Health Factors below 1.30. Because oracles are frozen over the weekend, borrowers cannot see that off-hours macro news has wiped out their margin buffer.
              </p>
            </div>
            <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
              <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#DC2626]">
                THE MONDAY CLIFF
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Single-Block Liquidation</h3>
              <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                At Monday 9:30 AM ET, Chainlink updates the oracle in one atomic block. If NVDA opens -14% down, borrowers instantly transition from HF 1.25 to HF 0.94, leaving MEV liquidation bots to seize collateral with 5–10% penalties.
              </p>
            </div>
          </div>
        )}

        {/* The ShadowGuard Resolution Callout */}
        <div className="mt-5 rounded-xl border-2 border-[#BFDBFE] bg-[#EBF2FF] p-4 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0052FF] text-white shrink-0 mt-0.5">
                <Shield size={16} />
              </span>
              <div>
                <h4 className="text-sm font-bold text-[#1E3A8A]">
                  How ShadowGuard Bridges 24/7 Crypto Agility with 24/5 Institutional Equities
                </h4>
                <p className="mt-1 text-xs text-[#1E40AF] leading-relaxed">
                  While TradFi clearing (Layer 2) and Aave oracles (Layer 3) sleep over the weekend, ShadowGuard monitors 24/7 Aerodrome DEX pools (Layer 1). If a divergence develops, our non-custodial automated keeper prepares pre-authorized USDC debt repayments (via the GIVER router) to fire in the <em>very first block</em> of Monday market open, restoring the borrower&apos;s Health Factor above 1.20 before external MEV liquidation bots can strike.
                </p>
              </div>
            </div>
            <Link
              href="/guard"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0052FF] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0045D8] transition shrink-0"
            >
              Configure 1-Click Guard <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Mid Section: HF Histogram + Private Position Self-Check ──────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* HF Distribution Histogram */}
        <section aria-labelledby="hist-heading" className="sg-card lg:col-span-7 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="hist-heading" className="text-base font-bold text-[#0A0B0D]">
                Aave V4 Borrower Health Factor Distribution
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Aggregated across {data.borrowerTelemetryAnonymized.activeBorrowers} active Spoke borrowers. Zero third-party wallet addresses published.
              </p>
            </div>
            <Activity size={18} className="text-[#0052FF]" />
          </div>

          <div className="mt-4 h-64 w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="bucket" tick={{ fill: '#64748B', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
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
                  <Bar dataKey="count" name="Active Borrowers" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.bucket} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#64748B]">
                Loading distribution chart…
              </div>
            )}
          </div>
        </section>

        {/* Private Position Self-Check */}
        <section aria-labelledby="lookup-heading" className="sg-card lg:col-span-5 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 id="lookup-heading" className="text-base font-bold text-[#0A0B0D]">
                Private Position Self-Check
              </h2>
              <span className="pill pill-blue text-[10px]">Read-Only RPC</span>
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              Check your connected wallet or enter any Base address to verify Aave debt and idle USDC coverage.
            </p>

            <form onSubmit={handleLookupSubmit} className="mt-4 flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="0x… (Base address)"
                className="sg-input flex-1 font-mono text-xs"
              />
              <button
                type="submit"
                disabled={lookupLoading}
                className="btn-primary shrink-0 text-xs font-semibold"
              >
                {lookupLoading ? 'Scanning…' : 'Inspect'}
              </button>
            </form>

            {lookupError && (
              <div className="notice notice--red mt-3 text-xs">{lookupError}</div>
            )}

            {lookupResult ? (
              <div className="mt-4 rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#475569]">Position Health Factor</span>
                  <span
                    className="font-mono text-lg font-bold"
                    style={{
                      color: !isHfFinite || hfVal >= 1.3 ? '#059669' : hfVal >= 1.1 ? '#D97706' : '#DC2626',
                    }}
                  >
                    {lookupResult.spoke.healthFactor}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded bg-white p-2 border border-[#E2E8F0]">
                    <span className="block text-[10px] text-[#64748B]">USDC Debt</span>
                    <span className="font-mono font-bold text-[#0A0B0D]">
                      {Number(lookupResult.spoke.usdcDebt).toFixed(2)} USDC
                    </span>
                  </div>
                  <div className="rounded bg-white p-2 border border-[#E2E8F0]">
                    <span className="block text-[10px] text-[#64748B]">Wallet USDC</span>
                    <span className="font-mono font-bold text-[#0A0B0D]">
                      {Number(lookupResult.wallet.usdcBalance).toFixed(2)} USDC
                    </span>
                  </div>
                </div>

                <Link
                  href="/guard"
                  className="btn-primary mt-3 flex w-full items-center justify-center gap-1.5 text-xs font-semibold"
                >
                  <span>Shield This Position</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            ) : (
              <p className="mt-4 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center text-xs text-[#64748B]">
                Connect your wallet or enter an address above to inspect debt and health.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* ── MAJOR FEATURE: All Base Tokenized Stocks & Lending Screener ──── */}
      <section aria-labelledby="all-stocks-heading" className="sg-card p-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 id="all-stocks-heading" className="text-xl font-bold text-[#0A0B0D]">
                  Base Tokenized Stocks Screener &amp; Markets
                </h2>
                <span className="pill pill-blue text-[11px] font-bold">
                  {displayedStocks.length} Assets
                </span>
              </div>
              <p className="text-xs text-[#475569] mt-0.5">
                Explore all onchain Backed B20 stocks on Base: view contracts, DEX trading pairs, and active Aave V4 collateral.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* View Mode Toggle */}
              <div className="flex rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  onClick={() => setScreenerMode('aave')}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                    screenerMode === 'aave' ? 'bg-[#0052FF] text-white shadow-sm' : 'text-[#475569] hover:text-[#0A0B0D]'
                  }`}
                >
                  Aave V4 Collateral (8)
                </button>
                <button
                  type="button"
                  onClick={() => setScreenerMode('minted')}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                    screenerMode === 'minted' ? 'bg-[#0052FF] text-white shadow-sm' : 'text-[#475569] hover:text-[#0A0B0D]'
                  }`}
                >
                  Minted Onchain ({data.allBaseStocks?.filter((s) => s.isMinted).length || 72})
                </button>
                <button
                  type="button"
                  onClick={() => setScreenerMode('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-bold transition-all ${
                    screenerMode === 'all' ? 'bg-[#0052FF] text-white shadow-sm' : 'text-[#475569] hover:text-[#0A0B0D]'
                  }`}
                >
                  All Catalog ({data.allBaseStocks?.length || 358})
                </button>
              </div>

              {/* Grid / Table Layout Toggle */}
              <div className="flex rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1">
                <button
                  type="button"
                  onClick={() => setLayoutView('grid')}
                  className={`rounded-md p-1.5 transition-all ${
                    layoutView === 'grid' ? 'bg-[#0052FF] text-white shadow-sm' : 'text-[#64748B] hover:text-[#0A0B0D]'
                  }`}
                  title="Grid View (Stock Boxes)"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutView('table')}
                  className={`rounded-md p-1.5 transition-all ${
                    layoutView === 'table' ? 'bg-[#0052FF] text-white shadow-sm' : 'text-[#64748B] hover:text-[#0A0B0D]'
                  }`}
                  title="Table View"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[#E2E8F0] pt-4">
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
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    selectedSector === id
                      ? 'bg-[#EBF2FF] text-[#0052FF] border border-[#BFDBFE]'
                      : 'bg-white text-[#64748B] border border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" size={14} />
              <input
                type="text"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                placeholder="Search symbol, company, address…"
                className="sg-input w-full pl-9 text-xs"
              />
            </div>
          </div>

          {/* Screener Content: Grid of Stock Boxes or Table */}
          {displayedStocks.length === 0 ? (
            <div className="mt-4 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-12 text-center">
              <Search className="mx-auto mb-2 text-[#94A3B8]" size={28} />
              <p className="text-sm font-semibold text-[#475569]">
                No tokenized stocks found matching &quot;{stockSearch}&quot;
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Try adjusting your search query or switching sector filters.
              </p>
            </div>
          ) : layoutView === 'grid' ? (
            /* ── Stock Boxes Grid View (Thick Borders & Hover Lift) ── */
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {paginatedStocks.map((stock) => {
                const isCopied = copiedAddress === stock.contractAddress;
                const isAdded = walletAddedSymbol === stock.symbol;
                const isAaveActive = stock.isAaveReserve;

                return (
                  <div
                    key={stock.contractAddress || stock.symbol}
                    className="group relative flex flex-col justify-between rounded-xl border-2 border-[#CBD5E1] bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#0052FF] hover:shadow-md"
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
                              className="h-9 w-9 shrink-0 rounded-full border border-[#E2E8F0] bg-white object-contain p-0.5 shadow-xs"
                            />
                          ) : (
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EBF2FF] font-mono text-xs font-bold text-[#0052FF] border border-[#BFDBFE]">
                              {stock.symbol.slice(0, 2)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <span className="font-bold text-[#0A0B0D] text-sm tracking-tight block">
                              {stock.symbol}
                            </span>
                            <p className="truncate text-xs text-[#64748B] max-w-[130px]" title={stock.name}>
                              {stock.name}
                            </p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        {isAaveActive ? (
                          <span className="shrink-0 rounded-md bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#15803D] border border-[#BBF7D0]">
                            Aave Spoke
                          </span>
                        ) : stock.isMinted ? (
                          <span className="shrink-0 rounded-md bg-[#EBF2FF] px-2 py-0.5 text-[10px] font-bold text-[#0052FF] border border-[#BFDBFE]">
                            Minted
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#64748B]">
                            Catalog
                          </span>
                        )}
                      </div>

                      {/* Sector & Contract Row */}
                      <div className="mt-3 flex items-center justify-between border-t border-[#F1F5F9] pt-2 text-[11px]">
                        <span className="rounded bg-[#F8FAFC] px-2 py-0.5 font-medium text-[#475569] border border-[#E2E8F0]">
                          {stock.sector}
                        </span>
                        <div className="flex items-center gap-1 font-mono text-[#64748B]">
                          <span>
                            {stock.contractAddress
                              ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}`
                              : '—'}
                          </span>
                          {stock.contractAddress && (
                            <button
                              type="button"
                              onClick={() => handleCopy(stock.contractAddress)}
                              className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0A0B0D] transition-colors"
                              title="Copy Base contract address"
                            >
                              {isCopied ? (
                                <Check size={12} className="text-[#059669]" />
                              ) : (
                                <Copy size={12} />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Metrics Box (Thick bordered micro-card inside) */}
                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                        <div>
                          <span className="block text-[10px] font-medium uppercase tracking-wider text-[#64748B]">Price</span>
                          <span className="font-mono text-xs font-bold text-[#0A0B0D]">
                            {formatUsd(stock.oraclePriceUsd || stock.dexPriceUsd)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-medium uppercase tracking-wider text-[#64748B]">Supply</span>
                          <span className="font-mono text-xs font-bold text-[#0A0B0D]">
                            {stock.totalSupply && stock.totalSupply > 0
                              ? stock.totalSupply.toLocaleString('en-US', { maximumFractionDigits: 1 })
                              : 'Pre-mint'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions Footer */}
                    <div className="mt-4 flex items-center gap-1.5 border-t border-[#F1F5F9] pt-3">
                      <button
                        type="button"
                        onClick={() => void handleAddToWallet(stock)}
                        className="flex-1 whitespace-nowrap rounded-lg border border-[#CBD5E1] bg-white py-1.5 text-center text-xs font-semibold text-[#475569] shadow-xs hover:bg-[#F8FAFC] hover:border-[#94A3B8] transition-all flex items-center justify-center gap-1"
                        title="Add token to MetaMask or Coinbase Wallet"
                      >
                        <Plus size={11} />
                        <span>{isAdded ? 'Added!' : 'Wallet'}</span>
                      </button>

                      <a
                        href={`https://aerodrome.finance/swap?from=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913&to=${stock.contractAddress}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 whitespace-nowrap rounded-lg border border-[#CBD5E1] bg-white py-1.5 text-center text-xs font-semibold text-[#0052FF] shadow-xs hover:bg-[#EBF2FF] hover:border-[#BFDBFE] transition-all flex items-center justify-center gap-1"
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
                        className="flex-1 whitespace-nowrap rounded-lg bg-[#0052FF] py-1.5 text-center text-xs font-bold text-white shadow-sm hover:bg-[#0045D8] hover:shadow-md transition-all flex items-center justify-center gap-1"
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
            <div className="sg-table-wrap mt-3">
              <table className="sg-table">
                <thead>
                  <tr>
                    <th scope="col" className="min-w-[180px]">Asset</th>
                    <th scope="col" className="min-w-[130px]">Sector</th>
                    <th scope="col" className="min-w-[130px]">Contract (Base)</th>
                    <th scope="col" className="min-w-[100px]">Price</th>
                    <th scope="col" className="min-w-[120px]">Onchain Supply</th>
                    <th scope="col" className="min-w-[110px]">Market Status</th>
                    <th scope="col" className="min-w-[220px] whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStocks.map((stock) => {
                  const isCopied = copiedAddress === stock.contractAddress;
                  const isAdded = walletAddedSymbol === stock.symbol;
                  const isAaveActive = stock.isAaveReserve;

                  return (
                    <tr key={stock.contractAddress || stock.symbol} className="hover:bg-[#F8FAFC]">
                      {/* Asset */}
                      <td>
                        <div className="flex items-center gap-3">
                          {stock.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={stock.iconUrl}
                              alt=""
                              className="h-7 w-7 rounded-full bg-white object-contain border border-[#E2E8F0]"
                            />
                          ) : (
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EBF2FF] font-mono text-xs font-bold text-[#0052FF]">
                              {stock.symbol.slice(0, 2)}
                            </span>
                          )}
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#0A0B0D]">{stock.symbol}</span>
                              {isAaveActive && (
                                <span className="pill pill-green text-[9px] px-1.5 py-0.5">
                                  Aave Spoke
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#64748B] max-w-[160px] truncate sm:max-w-xs">
                              {stock.name}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Sector */}
                      <td>
                        <span className="rounded bg-[#F1F5F9] px-2 py-1 text-[11px] font-semibold text-[#475569]">
                          {stock.sector}
                        </span>
                      </td>

                      {/* Contract Address */}
                      <td>
                        <div className="flex items-center gap-1.5 font-mono text-xs text-[#475569]">
                          <span>
                            {stock.contractAddress ? `${stock.contractAddress.slice(0, 6)}…${stock.contractAddress.slice(-4)}` : '—'}
                          </span>
                          {stock.contractAddress && (
                            <button
                              type="button"
                              onClick={() => handleCopy(stock.contractAddress)}
                              className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]"
                              title="Copy Base token address"
                            >
                              {isCopied ? <Check size={12} className="text-[#059669]" /> : <Copy size={12} />}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Price */}
                      <td className="font-mono font-bold text-[#0A0B0D]">
                        {formatUsd(stock.oraclePriceUsd || stock.dexPriceUsd)}
                      </td>

                      {/* Onchain Supply */}
                      <td className="font-mono text-xs">
                        {stock.totalSupply != null && stock.totalSupply > 0 ? (
                          <span className="font-bold text-[#0A0B0D]">
                            {stock.totalSupply.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">0 (Pre-mint)</span>
                        )}
                      </td>

                      {/* Market Status */}
                      <td>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                          <span className="live-dot live-dot--green" />
                          24/5 Live
                        </span>
                      </td>

                      {/* Interactive Actions */}
                      <td className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          {/* 1. Add to Wallet */}
                          <button
                            type="button"
                            onClick={() => void handleAddToWallet(stock)}
                            className="whitespace-nowrap rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#475569] hover:bg-[#F8FAFC] flex items-center gap-1 shrink-0"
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
                            className="whitespace-nowrap rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0052FF] hover:bg-[#EBF2FF] flex items-center gap-1 shrink-0"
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
                            className="whitespace-nowrap rounded-md bg-[#0052FF] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0045D8] flex items-center gap-1 shrink-0 shadow-sm"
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
        )}

        {/* Clean Pagination Bar */}
        {displayedStocks.length > 0 && (
          <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t-2 border-[#E2E8F0] pt-4 sm:flex-row">
            <div className="text-xs text-[#64748B]">
              Showing <span className="font-bold text-[#0A0B0D]">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span>–
              <span className="font-bold text-[#0A0B0D]">
                {Math.min(currentPage * ITEMS_PER_PAGE, displayedStocks.length)}
              </span>{' '}
              of <span className="font-bold text-[#0A0B0D]">{displayedStocks.length}</span> tokenized stocks
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="flex items-center gap-1 rounded-lg border-2 border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] shadow-xs hover:border-[#0052FF] hover:text-[#0052FF] disabled:pointer-events-none disabled:opacity-40 transition-all"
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
                      className={`h-8 w-8 rounded-lg text-xs font-bold transition-all ${
                        currentPage === pageNum
                          ? 'bg-[#0052FF] text-white shadow-sm'
                          : 'border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <span className="px-1 text-xs text-[#94A3B8]">…</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="flex items-center gap-1 rounded-lg border-2 border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#475569] shadow-xs hover:border-[#0052FF] hover:text-[#0052FF] disabled:pointer-events-none disabled:opacity-40 transition-all"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  </div>
);
}
