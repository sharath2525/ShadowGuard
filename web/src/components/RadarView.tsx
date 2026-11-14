'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { useAccount } from 'wagmi';
import type { RadarPayload } from '@/lib/serverData';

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
  const [reserveSearch, setReserveSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResult, setLookupResult] = useState<PositionLookupResult | null>(null);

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
    try {
      const res = await fetch('/api/radar', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json() as RadarPayload;
        setData(json);
        setLastRefreshedAt(new Date());
      }
    } catch {
      // silent — keep showing stale data
    } finally {
      setRefreshing(false);
    }
  }, []);

  async function runLookup(targetAddr: string) {
    const clean = targetAddr.trim();
    if (!clean) return;
    setLookupLoading(true);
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

  const usdcReserve = data.reserves.find((r) => r.reserveId === data.usdcReserveId);
  const usdcSupplied = usdcReserve ? Number(usdcReserve.suppliedFormatted) : 0;
  const usdcBorrowed = usdcReserve ? Number(usdcReserve.totalDebtFormatted) : data.borrowerTelemetryAnonymized.totalUsdcDebt;
  const utilizationNum = usdcSupplied > 0 ? (usdcBorrowed / usdcSupplied) * 100 : 0;
  const utilizationPct = utilizationNum.toFixed(1);

  const hist = data.borrowerTelemetryAnonymized.hfHistogram;
  const chartData = [
    { bucket: '< 1.05', count: hist.lt_1_05, color: '#ef4444' },
    { bucket: '1.05–1.15', count: hist.b_1_05_1_15, color: '#f97316' },
    { bucket: '1.15–1.30', count: hist.b_1_15_1_30, color: '#f59e0b' },
    { bucket: '1.30–1.50', count: hist.b_1_30_1_50, color: '#3b82f6' },
    { bucket: '> 1.50', count: hist.gt_1_50, color: '#10b981' },
  ];

  const under130 = hist.lt_1_05 + hist.b_1_05_1_15 + hist.b_1_15_1_30;

  // Filter reserves by search term
  const filteredReserves = data.reserves.filter((r) =>
    r.symbol.toLowerCase().includes(reserveSearch.toLowerCase().trim())
  );

  // Compute HF meter metrics for lookupResult
  const hfVal = lookupResult ? parseFloat(lookupResult.spoke.healthFactor) : NaN;
  const isHfFinite = !Number.isNaN(hfVal) && Number.isFinite(hfVal);
  // Map HF 1.00..2.00 to percentage 0%..100%
  const hfPercentClamped = isHfFinite ? Math.min(Math.max(((hfVal - 1.0) / 1.0) * 100, 0), 100) : 100;

  return (
    <div className="space-y-6">
      <section aria-labelledby="radar-heading" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <p className="font-mono text-xs uppercase tracking-wider text-blue-400">
              Base Mainnet (8453) · Block {data.lastIndexedBlock} · Source: {data.source}
            </p>
            {lastRefreshedAt ? (
              <span className="font-mono text-[10px] text-slate-500">
                · refreshed {lastRefreshedAt.toLocaleTimeString()}
              </span>
            ) : null}
          </div>
          <h1 id="radar-heading" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl text-white">
            MAG7_SPOKE Risk &amp; Off-Hours Radar
          </h1>
          <p className="sg-muted mt-1 max-w-3xl text-xs sm:text-sm">
            Live Aave V4 Equities Hub reserve telemetry, Chainlink 24/5 oracle freshness, ERC-8056 corporate-action
            multipliers, and anonymized borrower Health Factor exposure.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Refresh button */}
          <button
            type="button"
            onClick={() => void fetchLatest()}
            disabled={refreshing}
            title="Refresh live telemetry from Base RPC"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl sg-elevated px-4 text-sm font-semibold hover:border-slate-600 disabled:opacity-50 transition-all"
          >
            <RefreshCw className={`h-4 w-4 text-slate-400 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden sm:inline">{refreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>

          <Link
            href="/guard"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 hover:from-blue-500 hover:to-indigo-500 transition-all"
          >
            <span>Configure Guard</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Top Strip KPIs */}
      <section aria-label="Protocol telemetry summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* KPI 1 */}
        <div className="sg-glass-card relative overflow-hidden rounded-xl p-4">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400"></div>
          <p className="sg-muted text-[11px] font-medium uppercase tracking-wider">USDC Supplied / Borrowed</p>
          <p className="mt-1 font-mono text-xl font-bold tracking-tight">
            {formatUsd(usdcSupplied)} / {formatUsd(usdcBorrowed)}
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <div className="h-1.5 w-full bg-slate-700/60 rounded-full overflow-hidden">
              <div
                className="h-full bg-cyan-400 rounded-full"
                style={{ width: `${Math.min(utilizationNum, 100)}%` }}
              ></div>
            </div>
            <span className="font-mono text-[11px] text-cyan-300 shrink-0">{utilizationPct}% util</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="sg-glass-card relative overflow-hidden rounded-xl p-4">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-400"></div>
          <p className="sg-muted text-[11px] font-medium uppercase tracking-wider">Active Single-USDC Borrowers</p>
          <p className="mt-1 font-mono text-xl font-bold tracking-tight">
            {data.borrowerTelemetryAnonymized.singleUsdcBorrowCount} / {data.borrowerTelemetryAnonymized.activeBorrowers}
          </p>
          <p className="sg-muted mt-2 text-xs">
            Median HF: <span className="font-mono font-semibold text-slate-200">{data.borrowerTelemetryAnonymized.medianHf?.toFixed(2) ?? '—'}</span> · Min:{' '}
            <span className="font-mono font-semibold text-amber-300">{data.borrowerTelemetryAnonymized.minHf?.toFixed(3) ?? '—'}</span>
          </p>
        </div>

        {/* KPI 3 */}
        <div className="sg-glass-card relative overflow-hidden rounded-xl p-4">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-red-400"></div>
          <p className="sg-muted text-[11px] font-medium uppercase tracking-wider">Positions Under 1.30 HF</p>
          <p className="mt-1 font-mono text-xl font-bold tracking-tight text-amber-400 flex items-center gap-2">
            <span>{under130} accounts</span>
            {under130 > 0 ? (
              <span className="text-[10px] uppercase font-sans font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Off-Hours Sensitive
              </span>
            ) : null}
          </p>
          <p className="sg-muted mt-2 text-xs">
            {data.borrowerTelemetryAnonymized.giverAuthorizedActiveCount} /{' '}
            {data.borrowerTelemetryAnonymized.activeBorrowers} authorized GIVER router
          </p>
        </div>

        {/* KPI 4 */}
        <div className="sg-glass-card relative overflow-hidden rounded-xl p-4">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400"></div>
          <p className="sg-muted text-[11px] font-medium uppercase tracking-wider">GIVER Position Manager</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-xl font-bold tracking-tight">
            {data.isGiverActive ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-400">GOVERNED ACTIVE</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5 text-red-500" aria-hidden="true" />
                <span className="text-red-400">INACTIVE</span>
              </>
            )}
          </p>
          <p className="sg-muted mt-2 truncate font-mono text-[11px]">0x9E81c2fDE4…BAED95F08</p>
        </div>
      </section>

      {/* Main 2-column grid: Anonymized HF Histogram + Private Position Lookup */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* HF Distribution Histogram */}
        <section aria-labelledby="hist-heading" className="sg-surface rounded-xl p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="hist-heading" className="text-base font-semibold">
                Anonymized Health Factor Distribution
              </h2>
              <p className="sg-muted text-xs">
                Aggregated across {data.borrowerTelemetryAnonymized.activeBorrowers} active MAG7_SPOKE borrowers. Zero
                third-party addresses or sorted liquidation targets are published.
              </p>
            </div>
            <Activity className="h-5 w-5 text-blue-400" aria-hidden="true" />
          </div>

          <div className="mt-4 h-64 w-full" role="img" aria-label="Bar chart of borrower counts grouped into 5 Health Factor buckets">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis dataKey="bucket" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e1522',
                      border: '1px solid rgba(148,163,184,0.28)',
                      borderRadius: '0.5rem',
                      color: '#f1f5f9',
                    }}
                  />
                  <Bar dataKey="count" name="Active Borrowers" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.bucket} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="sg-elevated flex h-full items-center justify-center rounded-lg text-sm sg-muted">
                Loading distribution chart…
              </div>
            )}
          </div>
        </section>

        {/* Private Position Lookup with Interactive Visual HF Meter */}
        <section aria-labelledby="lookup-heading" className="sg-surface rounded-xl p-5 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 id="lookup-heading" className="text-base font-semibold">
                Private Position Self-Check
              </h2>
              <span className="rounded-full bg-slate-800 border border-slate-700/60 px-2 py-0.5 text-[10px] font-mono text-slate-400">
                Read-Only RPC
              </span>
            </div>
            <p className="sg-muted mt-1 text-xs">
              Check your connected wallet or paste any Base address to verify Aave V4 debt parameters, GIVER authorization, and idle USDC coverage.
            </p>

            <form onSubmit={handleLookupSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="lookup-addr" className="block text-xs font-medium text-slate-300">
                  Wallet Address (Base `0x…`)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id="lookup-addr"
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="0x…"
                    required
                    className="sg-elevated min-h-10 w-full rounded-lg px-3 font-mono text-xs focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50 transition-all"
                  >
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lookupLoading ? 'Checking…' : 'Inspect'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>

          <div aria-live="polite" className="mt-4">
            {lookupError ? (
              <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {lookupError}
              </div>
            ) : null}

            {lookupResult ? (
              <div className="sg-glass-card space-y-3 rounded-xl p-4 text-xs border border-slate-700/80">
                {/* Visual Health Factor Gauge / Meter */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300">Position Health Factor</span>
                    <span
                      className={`font-mono text-base font-bold ${
                        !isHfFinite || hfVal >= 1.30
                          ? 'text-emerald-400'
                          : hfVal >= 1.10
                          ? 'text-amber-400'
                          : 'text-red-400'
                      }`}
                    >
                      {lookupResult.spoke.healthFactor}
                    </span>
                  </div>

                  {/* Multi-Zone Colored Progress Meter */}
                  <div className="mt-2 space-y-1">
                    <div className="relative h-3 w-full rounded-full bg-slate-800 overflow-hidden flex">
                      <div className="h-full bg-red-500/80" style={{ width: '10%' }} title="Critical Zone (< 1.10)" />
                      <div className="h-full bg-amber-500/80" style={{ width: '20%' }} title="At-Risk Zone (1.10 - 1.30)" />
                      <div className="h-full bg-emerald-500/80" style={{ width: '70%' }} title="Safe Buffer (> 1.30)" />
                    </div>

                    {/* Indicator Marker */}
                    {isHfFinite ? (
                      <div className="relative w-full h-2">
                        <div
                          className="absolute -top-1 transform -translate-x-1/2 flex flex-col items-center"
                          style={{ left: `${hfPercentClamped}%` }}
                        >
                          <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[5px] border-b-white"></div>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex justify-between text-[10px] text-slate-400 font-mono pt-0.5">
                      <span>1.00 (Liquidates)</span>
                      <span>1.10</span>
                      <span>1.30 (Recommended)</span>
                      <span>2.00+</span>
                    </div>
                  </div>

                  {/* Risk Badge */}
                  <div className="mt-2">
                    {isHfFinite && hfVal < 1.10 ? (
                      <div className="flex items-center gap-1.5 rounded-lg bg-red-500/20 border border-red-500/40 p-2 text-[11px] text-red-200">
                        <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
                        <span><strong>CRITICAL LIQUIDATION RISK:</strong> Position will liquidate on a minor price move.</span>
                      </div>
                    ) : isHfFinite && hfVal < 1.30 ? (
                      <div className="flex items-center gap-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 p-2 text-[11px] text-amber-200">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                        <span><strong>OFF-HOURS GAP RISK:</strong> Vulnerable to weekend equity drop &gt; 9.09%.</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 p-2 text-[11px] text-emerald-200">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        <span><strong>PROTECTED BUFFER:</strong> Position maintains &gt; 1.30 HF safety zone.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Telemetry Micro-Grid */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700/60 font-mono text-[11px]">
                  <div className="bg-slate-800/40 rounded p-2">
                    <span className="sg-muted block text-[10px] font-sans">USDC Debt</span>
                    <span className="font-semibold text-slate-200">{Number(lookupResult.spoke.usdcDebt).toFixed(2)} USDC</span>
                  </div>
                  <div className="bg-slate-800/40 rounded p-2">
                    <span className="sg-muted block text-[10px] font-sans">Wallet USDC</span>
                    <span className="font-semibold text-slate-200">{Number(lookupResult.wallet.usdcBalance).toFixed(2)} USDC</span>
                  </div>
                  <div className="bg-slate-800/40 rounded p-2">
                    <span className="sg-muted block text-[10px] font-sans">GIVER Authorized</span>
                    <span className={lookupResult.spoke.isGiverAuthorized ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                      {lookupResult.spoke.isGiverAuthorized ? 'YES (Ready)' : 'NO (Setup Req)'}
                    </span>
                  </div>
                  <div className="bg-slate-800/40 rounded p-2">
                    <span className="sg-muted block text-[10px] font-sans">Borrow Reserve Count</span>
                    <span className="text-slate-200 font-semibold">{lookupResult.spoke.borrowCount} (Single USDC)</span>
                  </div>
                </div>

                {/* Direct Action Link */}
                <Link
                  href="/guard"
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600/90 hover:bg-blue-600 px-3 py-2 text-center text-xs font-semibold text-white shadow-sm transition-all"
                >
                  <span>Configure Guard for this Address</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <p className="sg-muted rounded-xl border border-dashed border-slate-800 p-4 text-xs text-center">
                Connect your wallet or enter an address above to inspect Aave V4 MAG7_SPOKE debt status and live health gauge.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Live Reserves & Chainlink/ERC-8056 Ticker Table */}
      <section aria-labelledby="reserves-heading" className="sg-surface rounded-xl p-5">
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 id="reserves-heading" className="text-base font-semibold text-white">
              MAG7_SPOKE Listed Reserves, Chainlink 24/5 Feeds &amp; ERC-8056 State
            </h2>
            <p className="sg-muted text-xs">
              Onchain listed reserves (0–8) on MAG7_SPOKE — unminted offchain Coinbase items strictly filtered out.
            </p>
          </div>

          {/* Quick Search Input */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={reserveSearch}
                onChange={(e) => setReserveSearch(e.target.value)}
                placeholder="Filter by ticker (e.g. NVDA, AAPL)..."
                className="sg-elevated h-9 rounded-lg pl-8 pr-3 font-mono text-xs placeholder:text-slate-500 focus:ring-1 focus:ring-blue-500 w-56 sm:w-64"
              />
            </div>
            {reserveSearch ? (
              <button
                type="button"
                onClick={() => setReserveSearch('')}
                className="text-xs text-blue-400 hover:text-blue-300 font-mono px-1.5"
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="sg-table-container">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Aave V4 MAG7_SPOKE reserve parameters, Chainlink feed prices and freshness, and ERC-8056 multipliers
            </caption>
            <thead>
              <tr className="border-b border-slate-700/60 text-xs uppercase sg-muted">
                <th scope="col" className="py-2.5 pr-4">Reserve</th>
                <th scope="col" className="py-2.5 pr-4">Oracle USD</th>
                <th scope="col" className="py-2.5 pr-4">Feed Age</th>
                <th scope="col" className="py-2.5 pr-4">Max LTV (CF)</th>
                <th scope="col" className="py-2.5 pr-4">Supplied</th>
                <th scope="col" className="py-2.5 pr-4">Debt</th>
                <th scope="col" className="py-2.5 pr-4">ERC-8056 Multiplier</th>
                <th scope="col" className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono text-xs">
              {filteredReserves.map((r) => {
                const multDisplay = r.uiMultiplier
                  ? (Number(r.uiMultiplier) / 1e18).toFixed(6)
                  : 'N/A';
                const pendingMult =
                  r.newUIMultiplier && r.uiMultiplier && r.newUIMultiplier !== r.uiMultiplier && r.effectiveAt;
                const isStale = r.chainlinkAgeSec != null && r.chainlinkAgeSec > 3600;
                const cfPercent = r.collateralFactorBps > 0 ? (r.collateralFactorBps / 100) : 0;

                return (
                  <tr key={r.reserveId} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 pr-4 font-sans text-sm font-semibold flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10 text-blue-400 font-mono text-xs border border-blue-500/20">
                        {r.symbol.slice(0, 2)}
                      </span>
                      <span>{r.symbol}</span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-200">{formatUsd(r.oraclePriceUsd)}</td>
                    <td className={`py-3 pr-4 ${isStale ? 'text-amber-400' : 'text-emerald-400'}`}>
                      <span className="flex items-center gap-1">
                        <span className={`h-1.5 w-1.5 rounded-full ${isStale ? 'bg-amber-400' : 'bg-emerald-400'}`}></span>
                        {r.symbol === 'USDC' ? 'Spoke Fixed' : formatAge(r.chainlinkAgeSec)}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      {r.collateralFactorBps > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-700/60 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-400 rounded-full"
                              style={{ width: `${cfPercent}%` }}
                            ></div>
                          </div>
                          <span>{cfPercent.toFixed(0)}%</span>
                        </div>
                      ) : (
                        <span className="text-slate-500">0% (Debt)</span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      {Number(r.suppliedFormatted).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 pr-4">
                      {Number(r.totalDebtFormatted).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 pr-4">
                      <span>{multDisplay}</span>
                      {pendingMult ? (
                        <span className="ml-1.5 rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] text-blue-300">
                          Corp Action Pending
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3">
                      {r.paused ? (
                        <span className="rounded bg-red-500/20 px-2 py-0.5 text-red-300 font-semibold">PAUSED</span>
                      ) : r.frozen ? (
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 text-amber-300 font-semibold">FROZEN (REPAY OK)</span>
                      ) : (
                        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300 font-semibold">ACTIVE</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
