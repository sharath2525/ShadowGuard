'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, RefreshCw, Search, ShieldAlert } from 'lucide-react';
import { useAccount } from 'wagmi';
import { isAddress } from 'viem';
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
  const [refreshError, setRefreshError] = useState<string | null>(null);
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
    setRefreshError(null);
    try {
      const res = await fetch('/api/radar', { cache: 'no-store' });
      if (!res.ok) throw new Error('Refresh unavailable');
      if (res.ok) {
        const json = await res.json() as RadarPayload;
        setData(json);
        setLastRefreshedAt(new Date());
      }
    } catch {
      setRefreshError('Refresh failed. The previous snapshot is still shown; its values may be out of date.');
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

  const usdcReserve = data.reserves.find((r) => r.reserveId === data.usdcReserveId);
  const usdcSupplied = usdcReserve ? Number(usdcReserve.suppliedFormatted) : 0;
  const usdcBorrowed = usdcReserve ? Number(usdcReserve.totalDebtFormatted) : data.borrowerTelemetryAnonymized.totalUsdcDebt;
  const utilizationNum = usdcSupplied > 0 ? (usdcBorrowed / usdcSupplied) * 100 : 0;
  const utilizationPct = utilizationNum.toFixed(1);

  const hist = data.borrowerTelemetryAnonymized.hfHistogram;
  const chartData = [
    { bucket: '< 1.05', count: hist.lt_1_05, color: '#DC2626' },
    { bucket: '1.05–1.15', count: hist.b_1_05_1_15, color: '#EA580C' },
    { bucket: '1.15–1.30', count: hist.b_1_15_1_30, color: '#D97706' },
    { bucket: '1.30–1.50', count: hist.b_1_30_1_50, color: '#0052FF' },
    { bucket: '> 1.50', count: hist.gt_1_50, color: '#059669' },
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
      {/* Page Header */}
      <section aria-labelledby="radar-heading" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
              background: data.source === 'gate1-baseline' ? '#B45309' : '#0052FF',
            }}
          />
          <p style={{ fontFamily: 'ui-monospace, monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0052FF', fontWeight: 600, margin: 0 }}>
            Base Mainnet (8453) · Block {data.lastIndexedBlock} · Source: {data.source}
          </p>
          {lastRefreshedAt ? (
            <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '10px', color: '#64748B' }}>
              · refreshed {lastRefreshedAt.toLocaleTimeString()}
            </span>
          ) : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 id="radar-heading" style={{ margin: 0, fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0A0B0D' }}>
              Market Radar
            </h1>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '14px', maxWidth: '48rem', color: '#475569' }}>
              Reserve balances, oracle updates, and aggregate borrower exposure for the Aave V4 equities market.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => void fetchLatest()}
              disabled={refreshing}
              aria-label={refreshing ? 'Refreshing market data' : 'Refresh market data'}
              title="Refresh live telemetry from Base RPC"
              className="btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '40px' }}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} style={{ color: '#475569' }} aria-hidden="true" />
              <span className="hidden sm:inline">{refreshing ? 'Refreshing…' : 'Refresh'}</span>
            </button>

            <Link
              href="/guard"
              className="btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '40px', textDecoration: 'none' }}
            >
              <span>Configure Guard</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <div className="data-provenance">
        <Activity size={16} aria-hidden="true" className="shrink-0" />
        <p><strong>{data.source === 'gate1-baseline' ? 'Historical baseline · live reserve data unavailable' : data.source === 'worker-cache' ? 'Worker snapshot' : 'RPC reserve snapshot'}</strong><br />
          Recorded {data.updatedAt} · Block {data.lastIndexedBlock}. Borrower aggregates can come from an earlier indexer or research snapshot; refreshing reserves does not rescan borrowers.
        </p>
      </div>
      {refreshError ? <div role="alert" className="notice notice--amber">{refreshError}</div> : null}

      {/* Top KPI Strip */}
      <section aria-label="Protocol telemetry summary" style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {/* KPI 1 */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #0052FF' }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B', fontWeight: 600 }}>
            USDC Supplied / Borrowed
          </p>
          <p style={{ margin: '6px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '20px', fontWeight: 700, letterSpacing: '-0.01em', color: '#0A0B0D' }}>
            {formatUsd(usdcSupplied)} / {formatUsd(usdcBorrowed)}
          </p>
          <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ flex: 1, height: '5px', background: '#E2E8F0', borderRadius: '3px', overflow: 'hidden' }}>
              <div
                style={{ height: '100%', background: '#0052FF', borderRadius: '3px', width: `${Math.min(utilizationNum, 100)}%` }}
              />
            </div>
            <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '11px', fontWeight: 600, color: '#0052FF', flexShrink: 0 }}>{utilizationPct}% util</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #0052FF' }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B', fontWeight: 600 }}>
            Active Single-USDC Borrowers
          </p>
          <p style={{ margin: '6px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '20px', fontWeight: 700, letterSpacing: '-0.01em', color: '#0A0B0D' }}>
            {data.borrowerTelemetryAnonymized.singleUsdcBorrowCount} / {data.borrowerTelemetryAnonymized.activeBorrowers}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            Median HF: <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700, color: '#0A0B0D' }}>{data.borrowerTelemetryAnonymized.medianHf?.toFixed(2) ?? '—'}</span>
            {' '}· Min:{' '}
            <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700, color: '#D97706' }}>{data.borrowerTelemetryAnonymized.minHf?.toFixed(3) ?? '—'}</span>
          </p>
        </div>

        {/* KPI 3 */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: `4px solid ${under130 > 0 ? '#D97706' : '#CBD5E1'}` }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B', fontWeight: 600 }}>
            Positions Under 1.30 HF
          </p>
          <p style={{ margin: '6px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '20px', fontWeight: 700, letterSpacing: '-0.01em', color: under130 > 0 ? '#D97706' : '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span>{under130} accounts</span>
            {under130 > 0 ? (
              <span className="pill pill-amber" style={{ fontSize: '10px' }}>
                Off-Hours Sensitive
              </span>
            ) : null}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            {data.borrowerTelemetryAnonymized.giverAuthorizedActiveCount} /{' '}
            {data.borrowerTelemetryAnonymized.activeBorrowers} authorized GIVER router
          </p>
        </div>

        {/* KPI 4 */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: `4px solid ${data.isGiverActive ? '#059669' : '#DC2626'}` }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B', fontWeight: 600 }}>
            GIVER Position Manager
          </p>
          <p style={{ margin: '6px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '20px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            {data.isGiverActive ? (
              <>
                <CheckCircle2 className="h-5 w-5" style={{ color: '#059669' }} aria-hidden="true" />
                <span style={{ color: '#059669' }}>ACTIVE</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5" style={{ color: '#DC2626' }} aria-hidden="true" />
                <span style={{ color: '#DC2626' }}>INACTIVE</span>
              </>
            )}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontFamily: 'ui-monospace, monospace', fontSize: '11px', color: '#64748B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            0x9E81c2fDE4…BAED95F08
          </p>
        </div>
      </section>

      {/* Main 2-col: HF Histogram + Position Lookup */}
      <div style={{ display: 'grid', gap: '24px', gridTemplateColumns: '1fr' }}>
        <div style={{ display: 'grid', gap: '24px' }} className="lg:grid-cols-12">
          {/* HF Distribution Histogram */}
          <section aria-labelledby="hist-heading" className="sg-card lg:col-span-7" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <h2 id="hist-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
                  Borrower health factors
                </h2>
                <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
                  Aggregated across {data.borrowerTelemetryAnonymized.activeBorrowers} active MAG7_SPOKE borrowers. Zero
                  third-party addresses or sorted liquidation targets are published.
                </p>
              </div>
              <Activity className="h-5 w-5" style={{ color: '#0052FF' }} aria-hidden="true" />
            </div>

            <div className="mt-4 h-64 w-full" role="img" aria-label="Bar chart of borrower counts grouped into 5 Health Factor buckets">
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
                <div className="sg-inset" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', fontSize: '13px', color: '#64748B' }}>
                  Loading distribution chart…
                </div>
              )}
            </div>
            <details className="chart-summary"><summary>View distribution as a table</summary><div className="sg-table-wrap" role="region" aria-label="Borrower distribution" tabIndex={0}><table className="sg-table"><caption className="sr-only">Borrower health factor distribution</caption><thead><tr><th scope="col">Health factor</th><th scope="col">Borrowers</th></tr></thead><tbody>{chartData.map(row => <tr key={row.bucket}><th scope="row">{row.bucket}</th><td>{row.count}</td></tr>)}</tbody></table></div></details>
          </section>

          {/* Private Position Lookup */}
          <section aria-labelledby="lookup-heading" className="sg-card lg:col-span-5" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 id="lookup-heading" tabIndex={-1} style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
                  Private Position Self-Check
                </h2>
                <span className="pill pill-blue" style={{ fontSize: '10px' }}>
                  Read-Only RPC
                </span>
              </div>
              <p className="sg-muted" style={{ marginTop: '6px', fontSize: '13px', color: '#475569' }}>
                Check your connected wallet or paste any Base address to verify Aave V4 debt parameters, GIVER authorization, and idle USDC coverage.
              </p>

              <form onSubmit={handleLookupSubmit} style={{ marginTop: '16px' }}>
                <label htmlFor="lookup-addr" style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>
                  Wallet Address (Base `0x…`)
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    id="lookup-addr"
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="0x…"
                    required
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={Boolean(lookupError)}
                    aria-describedby={lookupError ? 'lookup-error' : undefined}
                    className="sg-input"
                    style={{ flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: '13px', minHeight: '42px' }}
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0, minHeight: '42px', fontSize: '13px' }}
                  >
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lookupLoading ? 'Checking…' : 'Inspect'}</span>
                  </button>
                </div>
              </form>
            </div>

            <div aria-live="polite">
              {lookupError ? (
                <div id="lookup-error" role="alert" className="notice notice--red" style={{ fontSize: '12px' }}>
                  {lookupError}
                </div>
              ) : null}

              {lookupResult ? (
                <div className="sg-inset" style={{ padding: '16px', borderRadius: '8px', background: '#F8FAFC' }}>
                  {/* Visual Health Factor Gauge */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>Position Health Factor</span>
                      <span
                        style={{
                          fontFamily: 'ui-monospace, monospace', fontSize: '17px', fontWeight: 700,
                          color: !isHfFinite || hfVal >= 1.30 ? '#059669' : hfVal >= 1.10 ? '#D97706' : '#DC2626',
                        }}
                      >
                        {lookupResult.spoke.healthFactor}
                      </span>
                    </div>

                    {/* Multi-zone gauge */}
                    <div style={{ position: 'relative', marginBottom: '4px' }}>
                      <div style={{ display: 'flex', height: '10px', borderRadius: '5px', overflow: 'hidden', background: '#E2E8F0' }}>
                        <div style={{ width: '10%', background: '#F87171' }} title="Critical Zone (< 1.10)" />
                        <div style={{ width: '20%', background: '#FBBF24' }} title="At-Risk Zone (1.10–1.30)" />
                        <div style={{ width: '70%', background: '#34D399' }} title="Safe Buffer (> 1.30)" />
                      </div>
                      {isHfFinite ? (
                        <div style={{ position: 'relative', height: '8px' }}>
                          <div
                            style={{
                              position: 'absolute', top: 2, transform: 'translateX(-50%)',
                              left: `${hfPercentClamped}%`,
                              width: 0, height: 0,
                              borderLeft: '4px solid transparent',
                              borderRight: '4px solid transparent',
                              borderBottom: '5px solid #0A0B0D',
                            }}
                          />
                        </div>
                      ) : null}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#64748B', fontFamily: 'ui-monospace, monospace', paddingTop: '4px' }}>
                      <span>1.00 (Liquidates)</span>
                      <span>1.10</span>
                      <span>1.30</span>
                      <span>2.00+</span>
                    </div>

                    {/* Risk badge */}
                    <div style={{ marginTop: '10px' }}>
                      {isHfFinite && hfVal < 1.10 ? (
                        <div className="notice notice--red" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                          <ShieldAlert className="h-4 w-4 shrink-0" style={{ color: '#DC2626' }} />
                          <span><strong>CRITICAL LIQUIDATION RISK:</strong> Position will liquidate on a minor price move.</span>
                        </div>
                      ) : isHfFinite && hfVal < 1.30 ? (
                        <div className="notice notice--amber" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                          <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: '#D97706' }} />
                          <span><strong>OFF-HOURS GAP RISK:</strong> Vulnerable to weekend equity drop &gt; 9.09%.</span>
                        </div>
                      ) : (
                        <div className="notice notice--green" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                          <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: '#059669' }} />
                          <span><strong>PROTECTED BUFFER:</strong> Position maintains &gt; 1.30 HF safety zone.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Telemetry micro-grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #E2E8F0' }}>
                    {[
                      { label: 'USDC Debt', value: `${Number(lookupResult.spoke.usdcDebt).toFixed(2)} USDC` },
                      { label: 'Wallet USDC', value: `${Number(lookupResult.wallet.usdcBalance).toFixed(2)} USDC` },
                      {
                        label: 'GIVER Authorized',
                        value: lookupResult.spoke.isGiverAuthorized ? 'YES (Ready)' : 'NO (Setup Req)',
                        color: lookupResult.spoke.isGiverAuthorized ? '#059669' : '#D97706',
                      },
                      { label: 'Borrow Count', value: `${lookupResult.spoke.borrowCount} (Single USDC)` },
                    ].map(({ label, value, color }) => (
                      <div key={label} style={{ background: '#FFFFFF', borderRadius: '6px', padding: '8px 10px', border: '1px solid #E2E8F0' }}>
                        <span style={{ display: 'block', fontSize: '10px', color: '#64748B', marginBottom: '2px', fontWeight: 500 }}>{label}</span>
                        <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', fontWeight: 700, color: color || '#0A0B0D' }}>{value}</span>
                      </div>
                    ))}
                  </div>

                  <Link
                    href="/guard"
                    className="btn-primary"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '14px', textDecoration: 'none', fontSize: '13px' }}
                  >
                    <span>Configure Guard for this Address</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <p className="sg-muted" style={{ padding: '20px', textAlign: 'center', fontSize: '13px', border: '1px dashed #CBD5E1', borderRadius: '8px', background: '#F8FAFC', color: '#64748B' }}>
                  Connect your wallet or enter an address above to inspect Aave V4 MAG7_SPOKE debt status and live health gauge.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Live Reserves & Chainlink Table */}
      <section aria-labelledby="reserves-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 id="reserves-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              MAG7_SPOKE Listed Reserves, Chainlink 24/5 Feeds &amp; ERC-8056 State
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Onchain listed reserves (0–8) on MAG7_SPOKE — unminted offchain Coinbase items strictly filtered out.
            </p>
          </div>

          {/* Quick Search */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ position: 'relative' }}>
              <Search style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '14px', height: '14px', color: '#64748B', pointerEvents: 'none' }} />
              <input
                type="text"
                value={reserveSearch}
                onChange={(e) => setReserveSearch(e.target.value)}
                placeholder="Filter by ticker…"
                aria-label="Filter reserves by ticker"
                className="sg-input"
                style={{ paddingLeft: '32px', height: '38px', fontFamily: 'ui-monospace, monospace', fontSize: '12px', width: 'min(230px, 100%)' }}
              />
            </div>
            {reserveSearch ? (
              <button
                type="button"
                onClick={() => setReserveSearch('')}
                style={{ fontSize: '12px', color: '#0052FF', background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px', fontWeight: 600 }}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="sg-table-wrap" role="region" aria-label="Reserve data" tabIndex={0}>
          <table className="sg-table">
            <caption className="sr-only">
              Aave V4 MAG7_SPOKE reserve parameters, Chainlink feed prices and freshness, and ERC-8056 multipliers
            </caption>
            <thead>
              <tr>
                <th scope="col">Reserve</th>
                <th scope="col">Oracle USD</th>
                <th scope="col">Feed Age</th>
                <th scope="col">Max LTV (CF)</th>
                <th scope="col">Supplied</th>
                <th scope="col">Debt</th>
                <th scope="col">ERC-8056 Multiplier</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredReserves.length === 0 ? <tr><td colSpan={8}><div className="empty-state">No reserves match your search. Try another ticker or clear the filter.</div></td></tr> : null}
              {filteredReserves.map((r) => {
                const multDisplay = r.uiMultiplier
                  ? (Number(r.uiMultiplier) / 1e18).toFixed(6)
                  : 'N/A';
                const pendingMult =
                  r.newUIMultiplier && r.uiMultiplier && r.newUIMultiplier !== r.uiMultiplier && r.effectiveAt;
                const isStale = r.chainlinkAgeSec != null && r.chainlinkAgeSec > 3600;
                const cfPercent = r.collateralFactorBps > 0 ? (r.collateralFactorBps / 100) : 0;

                return (
                  <tr key={r.reserveId}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ display: 'inline-flex', width: '26px', height: '26px', alignItems: 'center', justifyContent: 'center', borderRadius: '6px', background: '#EBF2FF', color: '#0052FF', fontFamily: 'ui-monospace, monospace', fontSize: '11px', fontWeight: 700, border: '1px solid #BFDBFE', flexShrink: 0 }}>
                          {r.symbol.slice(0, 2)}
                        </span>
                        <span style={{ fontWeight: 700, fontSize: '14px', color: '#0A0B0D' }}>{r.symbol}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 700, color: '#0A0B0D', fontFamily: 'ui-monospace, monospace' }}>{formatUsd(r.oraclePriceUsd)}</td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isStale ? '#D97706' : '#059669', fontFamily: 'ui-monospace, monospace', fontWeight: 600 }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: isStale ? '#D97706' : '#059669', flexShrink: 0 }} />
                        {r.symbol === 'USDC' ? 'Spoke Fixed' : formatAge(r.chainlinkAgeSec)}
                      </span>
                    </td>
                    <td>
                      {r.collateralFactorBps > 0 ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '56px', height: '5px', background: '#E2E8F0', borderRadius: '3px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', background: '#0052FF', borderRadius: '3px', width: `${cfPercent}%` }} />
                          </div>
                          <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 600 }}>{cfPercent.toFixed(0)}%</span>
                        </div>
                      ) : (
                        <span style={{ color: '#94A3B8' }}>0% (Debt)</span>
                      )}
                    </td>
                    <td style={{ fontFamily: 'ui-monospace, monospace' }}>
                      {Number(r.suppliedFormatted).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td style={{ fontFamily: 'ui-monospace, monospace' }}>
                      {Number(r.totalDebtFormatted).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </td>
                    <td style={{ fontFamily: 'ui-monospace, monospace' }}>
                      <span>{multDisplay}</span>
                      {pendingMult ? (
                        <span style={{ marginLeft: '6px', borderRadius: '4px', background: '#EBF2FF', padding: '2px 6px', fontSize: '10px', color: '#0052FF', fontWeight: 600 }}>
                          Corp Action
                        </span>
                      ) : null}
                    </td>
                    <td>
                      {r.paused ? (
                        <span className="pill pill-red">PAUSED</span>
                      ) : r.frozen ? (
                        <span className="pill pill-amber">FROZEN (REPAY OK)</span>
                      ) : (
                        <span className="pill pill-green">ACTIVE</span>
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
