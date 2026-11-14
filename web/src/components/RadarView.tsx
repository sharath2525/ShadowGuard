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
    { bucket: '< 1.05', count: hist.lt_1_05, color: '#FF4D2E' },
    { bucket: '1.05–1.15', count: hist.b_1_05_1_15, color: '#FF8C00' },
    { bucket: '1.15–1.30', count: hist.b_1_15_1_30, color: '#FFB800' },
    { bucket: '1.30–1.50', count: hist.b_1_30_1_50, color: '#0052FF' },
    { bucket: '> 1.50', count: hist.gt_1_50, color: '#00C805' },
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
              background: 'var(--success)', animation: 'pulse 2s infinite',
            }}
          />
          <p style={{ fontFamily: 'ui-monospace, monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--blue)', margin: 0 }}>
            Base Mainnet (8453) · Block {data.lastIndexedBlock} · Source: {data.source}
          </p>
          {lastRefreshedAt ? (
            <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '10px', color: 'var(--text-muted)' }}>
              · refreshed {lastRefreshedAt.toLocaleTimeString()}
            </span>
          ) : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 id="radar-heading" style={{ margin: 0, fontSize: 'clamp(1.4rem, 3vw, 1.75rem)', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text)' }}>
              MAG7_SPOKE Risk &amp; Off-Hours Radar
            </h1>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', maxWidth: '48rem' }}>
              Live Aave V4 Equities Hub reserve telemetry, Chainlink 24/5 oracle freshness, ERC-8056 corporate-action
              multipliers, and anonymized borrower Health Factor exposure.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => void fetchLatest()}
              disabled={refreshing}
              title="Refresh live telemetry from Base RPC"
              className="btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '40px' }}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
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

      {/* Top KPI Strip */}
      <section aria-label="Protocol telemetry summary" style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        {/* KPI 1 */}
        <div className="sg-card" style={{ padding: '16px', borderLeft: '3px solid var(--blue)' }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', fontWeight: 500 }}>
            USDC Supplied / Borrowed
          </p>
          <p style={{ margin: '4px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '18px', fontWeight: 700, letterSpacing: '-0.01em', color: 'var(--text)' }}>
            {formatUsd(usdcSupplied)} / {formatUsd(usdcBorrowed)}
          </p>
          <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ flex: 1, height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '2px', overflow: 'hidden' }}>
              <div
                style={{ height: '100%', background: 'var(--blue)', borderRadius: '2px', width: `${Math.min(utilizationNum, 100)}%` }}
              />
            </div>
            <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '11px', color: 'var(--blue)', flexShrink: 0 }}>{utilizationPct}% util</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="sg-card" style={{ padding: '16px', borderLeft: '3px solid var(--blue)' }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', fontWeight: 500 }}>
            Active Single-USDC Borrowers
          </p>
          <p style={{ margin: '4px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '18px', fontWeight: 700, letterSpacing: '-0.01em', color: 'var(--text)' }}>
            {data.borrowerTelemetryAnonymized.singleUsdcBorrowCount} / {data.borrowerTelemetryAnonymized.activeBorrowers}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px' }}>
            Median HF: <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 600, color: 'var(--text)' }}>{data.borrowerTelemetryAnonymized.medianHf?.toFixed(2) ?? '—'}</span>
            {' '}· Min:{' '}
            <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 600, color: 'var(--warning)' }}>{data.borrowerTelemetryAnonymized.minHf?.toFixed(3) ?? '—'}</span>
          </p>
        </div>

        {/* KPI 3 */}
        <div className="sg-card" style={{ padding: '16px', borderLeft: `3px solid ${under130 > 0 ? 'var(--warning)' : 'var(--border-strong)'}` }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', fontWeight: 500 }}>
            Positions Under 1.30 HF
          </p>
          <p style={{ margin: '4px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '18px', fontWeight: 700, letterSpacing: '-0.01em', color: under130 > 0 ? 'var(--warning)' : 'var(--text)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span>{under130} accounts</span>
            {under130 > 0 ? (
              <span style={{ fontSize: '10px', fontFamily: 'ui-sans-serif, sans-serif', fontWeight: 600, padding: '2px 8px', borderRadius: '99px', background: 'var(--warning-bg)', color: 'var(--warning)', border: '1px solid var(--warning-border)', textTransform: 'uppercase' }}>
                Off-Hours Sensitive
              </span>
            ) : null}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px' }}>
            {data.borrowerTelemetryAnonymized.giverAuthorizedActiveCount} /{' '}
            {data.borrowerTelemetryAnonymized.activeBorrowers} authorized GIVER router
          </p>
        </div>

        {/* KPI 4 */}
        <div className="sg-card" style={{ padding: '16px', borderLeft: `3px solid ${data.isGiverActive ? 'var(--success)' : 'var(--danger)'}` }}>
          <p style={{ margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', fontWeight: 500 }}>
            GIVER Position Manager
          </p>
          <p style={{ margin: '4px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '18px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            {data.isGiverActive ? (
              <>
                <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--success)' }} aria-hidden="true" />
                <span style={{ color: 'var(--success)' }}>ACTIVE</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-5 w-5" style={{ color: 'var(--danger)' }} aria-hidden="true" />
                <span style={{ color: 'var(--danger)' }}>INACTIVE</span>
              </>
            )}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontFamily: 'ui-monospace, monospace', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            0x9E81c2fDE4…BAED95F08
          </p>
        </div>
      </section>

      {/* Main 2-col: HF Histogram + Position Lookup */}
      <div style={{ display: 'grid', gap: '24px', gridTemplateColumns: '1fr' }}>
        <div style={{ display: 'grid', gap: '24px' }} className="lg:grid-cols-12">
          {/* HF Distribution Histogram */}
          <section aria-labelledby="hist-heading" className="sg-card lg:col-span-7" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <h2 id="hist-heading" style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'var(--text)' }}>
                  Anonymized Health Factor Distribution
                </h2>
                <p className="sg-muted" style={{ marginTop: 4, fontSize: '12px' }}>
                  Aggregated across {data.borrowerTelemetryAnonymized.activeBorrowers} active MAG7_SPOKE borrowers. Zero
                  third-party addresses or sorted liquidation targets are published.
                </p>
              </div>
              <Activity className="h-5 w-5" style={{ color: 'var(--blue)' }} aria-hidden="true" />
            </div>

            <div className="mt-4 h-64 w-full" role="img" aria-label="Bar chart of borrower counts grouped into 5 Health Factor buckets">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="bucket" tick={{ fill: '#8A9AB5', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#8A9AB5', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#071630',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        color: '#E8EDF5',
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
                <div className="sg-inset" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
                  Loading distribution chart…
                </div>
              )}
            </div>
          </section>

          {/* Private Position Lookup */}
          <section aria-labelledby="lookup-heading" className="sg-card lg:col-span-5" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 id="lookup-heading" style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'var(--text)' }}>
                  Private Position Self-Check
                </h2>
                <span style={{ padding: '2px 8px', borderRadius: '99px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', fontSize: '10px', fontFamily: 'ui-monospace, monospace', color: 'var(--text-muted)' }}>
                  Read-Only RPC
                </span>
              </div>
              <p className="sg-muted" style={{ marginTop: '6px', fontSize: '12px' }}>
                Check your connected wallet or paste any Base address to verify Aave V4 debt parameters, GIVER authorization, and idle USDC coverage.
              </p>

              <form onSubmit={handleLookupSubmit} style={{ marginTop: '16px' }}>
                <label htmlFor="lookup-addr" style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' }}>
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
                    className="sg-input"
                    style={{ flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: '12px', minHeight: '40px' }}
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0, minHeight: '40px', fontSize: '12px' }}
                  >
                    <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lookupLoading ? 'Checking…' : 'Inspect'}</span>
                  </button>
                </div>
              </form>
            </div>

            <div aria-live="polite">
              {lookupError ? (
                <div role="alert" className="notice notice--red" style={{ fontSize: '12px' }}>
                  {lookupError}
                </div>
              ) : null}

              {lookupResult ? (
                <div className="sg-inset" style={{ padding: '14px', borderRadius: '8px' }}>
                  {/* Visual Health Factor Gauge */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Position Health Factor</span>
                      <span
                        style={{
                          fontFamily: 'ui-monospace, monospace', fontSize: '16px', fontWeight: 700,
                          color: !isHfFinite || hfVal >= 1.30 ? 'var(--success)' : hfVal >= 1.10 ? 'var(--warning)' : 'var(--danger)',
                        }}
                      >
                        {lookupResult.spoke.healthFactor}
                      </span>
                    </div>

                    {/* Multi-zone gauge */}
                    <div style={{ position: 'relative', marginBottom: '4px' }}>
                      <div style={{ display: 'flex', height: '10px', borderRadius: '5px', overflow: 'hidden', background: 'rgba(255,255,255,0.05)' }}>
                        <div style={{ width: '10%', background: 'var(--danger)', opacity: 0.8 }} title="Critical Zone (< 1.10)" />
                        <div style={{ width: '20%', background: 'var(--warning)', opacity: 0.8 }} title="At-Risk Zone (1.10–1.30)" />
                        <div style={{ width: '70%', background: 'var(--success)', opacity: 0.6 }} title="Safe Buffer (> 1.30)" />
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
                              borderBottom: '5px solid #E8EDF5',
                            }}
                          />
                        </div>
                      ) : null}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'ui-monospace, monospace', paddingTop: '4px' }}>
                      <span>1.00 (Liquidates)</span>
                      <span>1.10</span>
                      <span>1.30</span>
                      <span>2.00+</span>
                    </div>

                    {/* Risk badge */}
                    <div style={{ marginTop: '10px' }}>
                      {isHfFinite && hfVal < 1.10 ? (
                        <div className="notice notice--red" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                          <ShieldAlert className="h-4 w-4 shrink-0" style={{ color: 'var(--danger)' }} />
                          <span><strong>CRITICAL LIQUIDATION RISK:</strong> Position will liquidate on a minor price move.</span>
                        </div>
                      ) : isHfFinite && hfVal < 1.30 ? (
                        <div className="notice notice--amber" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                          <AlertTriangle className="h-4 w-4 shrink-0" style={{ color: 'var(--warning)' }} />
                          <span><strong>OFF-HOURS GAP RISK:</strong> Vulnerable to weekend equity drop &gt; 9.09%.</span>
                        </div>
                      ) : (
                        <div className="notice notice--green" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
                          <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--success)' }} />
                          <span><strong>PROTECTED BUFFER:</strong> Position maintains &gt; 1.30 HF safety zone.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Telemetry micro-grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                    {[
                      { label: 'USDC Debt', value: `${Number(lookupResult.spoke.usdcDebt).toFixed(2)} USDC` },
                      { label: 'Wallet USDC', value: `${Number(lookupResult.wallet.usdcBalance).toFixed(2)} USDC` },
                      {
                        label: 'GIVER Authorized',
                        value: lookupResult.spoke.isGiverAuthorized ? 'YES (Ready)' : 'NO (Setup Req)',
                        color: lookupResult.spoke.isGiverAuthorized ? 'var(--success)' : 'var(--warning)',
                      },
                      { label: 'Borrow Count', value: `${lookupResult.spoke.borrowCount} (Single USDC)` },
                    ].map(({ label, value, color }) => (
                      <div key={label} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '6px', padding: '8px' }}>
                        <span style={{ display: 'block', fontSize: '10px', color: 'var(--text-muted)', marginBottom: '2px' }}>{label}</span>
                        <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '11px', fontWeight: 600, color: color || 'var(--text)' }}>{value}</span>
                      </div>
                    ))}
                  </div>

                  <Link
                    href="/guard"
                    className="btn-primary"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '12px', textDecoration: 'none', fontSize: '12px' }}
                  >
                    <span>Configure Guard for this Address</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <p className="sg-muted" style={{ padding: '16px', textAlign: 'center', fontSize: '12px', border: '1px dashed var(--border)', borderRadius: '8px' }}>
                  Connect your wallet or enter an address above to inspect Aave V4 MAG7_SPOKE debt status and live health gauge.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Live Reserves & Chainlink Table */}
      <section aria-labelledby="reserves-heading" className="sg-card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 id="reserves-heading" style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'var(--text)' }}>
              MAG7_SPOKE Listed Reserves, Chainlink 24/5 Feeds &amp; ERC-8056 State
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '12px' }}>
              Onchain listed reserves (0–8) on MAG7_SPOKE — unminted offchain Coinbase items strictly filtered out.
            </p>
          </div>

          {/* Quick Search */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ position: 'relative' }}>
              <Search style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              <input
                type="text"
                value={reserveSearch}
                onChange={(e) => setReserveSearch(e.target.value)}
                placeholder="Filter by ticker (e.g. NVDA, AAPL)..."
                className="sg-input"
                style={{ paddingLeft: '32px', height: '36px', fontFamily: 'ui-monospace, monospace', fontSize: '12px', width: '220px' }}
              />
            </div>
            {reserveSearch ? (
              <button
                type="button"
                onClick={() => setReserveSearch('')}
                style={{ fontSize: '12px', color: 'var(--blue)', background: 'none', border: 'none', cursor: 'pointer', padding: '0 4px' }}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="sg-table-wrap">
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
                        <span style={{ display: 'inline-flex', width: '24px', height: '24px', alignItems: 'center', justifyContent: 'center', borderRadius: '5px', background: 'var(--blue-muted)', color: 'var(--blue)', fontFamily: 'ui-monospace, monospace', fontSize: '10px', border: '1px solid var(--border-blue)', flexShrink: 0 }}>
                          {r.symbol.slice(0, 2)}
                        </span>
                        <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text)' }}>{r.symbol}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text)', fontFamily: 'ui-monospace, monospace' }}>{formatUsd(r.oraclePriceUsd)}</td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: isStale ? 'var(--warning)' : 'var(--success)', fontFamily: 'ui-monospace, monospace' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: isStale ? 'var(--warning)' : 'var(--success)', flexShrink: 0 }} />
                        {r.symbol === 'USDC' ? 'Spoke Fixed' : formatAge(r.chainlinkAgeSec)}
                      </span>
                    </td>
                    <td>
                      {r.collateralFactorBps > 0 ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '48px', height: '5px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', background: 'var(--blue)', borderRadius: '3px', width: `${cfPercent}%` }} />
                          </div>
                          <span style={{ fontFamily: 'ui-monospace, monospace' }}>{cfPercent.toFixed(0)}%</span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>0% (Debt)</span>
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
                        <span style={{ marginLeft: '6px', borderRadius: '4px', background: 'var(--blue-muted)', padding: '2px 6px', fontSize: '10px', color: 'var(--blue)' }}>
                          Corp Action Pending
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
