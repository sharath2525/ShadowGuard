'use client';

import { useEffect, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BarChart3, Clock } from 'lucide-react';

import type { SpreadsPayload } from '@/lib/serverData';

export function SpreadsView({ initialData }: { initialData: SpreadsPayload }) {
  const [mounted, setMounted] = useState(false);
  const [showNvda, setShowNvda] = useState(true);
  const [showAapl, setShowAapl] = useState(true);
  const [showTsla, setShowTsla] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  const agg = initialData.gate0?.aggregate;
  const rows = [
    { label: 'Weekend (Fri Close -> Mon Open)', stats: agg?.weekend_fri_mon },
    { label: 'US 3-Day+ Holiday Closures', stats: agg?.holiday_all },
    { label: 'Overnight / Earnings 1-Day Gaps', stats: agg?.overnight_all },
  ];

  const chartPoints = initialData.liveSpreads.snapshots.map((snap) => {
    const nvda = snap.items.find((i) => i.symbol === 'NVDAc');
    const aapl = snap.items.find((i) => i.symbol === 'AAPLc');
    const tsla = snap.items.find((i) => i.symbol === 'TSLAc');
    return {
      time: new Date(snap.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      NVDAc: nvda?.offchainVsChainlinkPct ?? nvda?.dexVsChainlinkPct ?? 0,
      AAPLc: aapl?.offchainVsChainlinkPct ?? aapl?.dexVsChainlinkPct ?? 0,
      TSLAc: tsla?.offchainVsChainlinkPct ?? tsla?.dexVsChainlinkPct ?? 0,
    };
  });

  const latestSnap = initialData.liveSpreads.snapshots[initialData.liveSpreads.snapshots.length - 1];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section aria-labelledby="spreads-heading">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
              background: '#0052FF', animation: 'live-pulse 2s infinite',
            }}
          />
          <p style={{ margin: 0, fontFamily: 'ui-monospace, monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0052FF', fontWeight: 600 }}>
            Empirical Gate 0 + Gate 3 + Live Worker Collector
          </p>
        </div>
        <h1 id="spreads-heading" style={{ margin: '6px 0 0', fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0A0B0D' }}>
          Historical Equity Gaps &amp; Live Oracle Spread Log
        </h1>
        <p className="sg-muted" style={{ marginTop: 6, fontSize: '14px', maxWidth: '48rem', color: '#475569' }}>
          Single-collateral liquidation occurs when an opening drop g exceeds 1 − 1 / HF. Compare 5 years of MAG7
          empirical drops (2021–2026) against live Chainlink vs offchain equity &amp; Aerodrome DEX divergence.
        </p>
      </section>

      {/* Gate 0 Key Insight Cards */}
      <section aria-label="Empirical risk metrics" style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {/* Card 1: Weekend */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #059669' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B' }}>Pure Weekend Max Drop</span>
            <span className="pill pill-green" style={{ fontSize: '10px' }}>100% Defense @ 1.20 HF</span>
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '26px', fontWeight: 700, color: '#0A0B0D', letterSpacing: '-0.02em' }}>
            {agg?.weekend_fri_mon ? `${(agg.weekend_fri_mon.maxDropPct * 100).toFixed(2)}%` : '14.18%'}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            Zero weekend drops out of 1,575 observations breached the 16.67% threshold required to liquidate a 1.20 HF position.
          </p>
        </div>

        {/* Card 2: Overnight */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #D97706' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B' }}>Overnight / Earnings Max Gap</span>
            <span className="pill pill-amber" style={{ fontSize: '10px' }}>Emergency Trigger Req</span>
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '26px', fontWeight: 700, color: '#D97706', letterSpacing: '-0.02em' }}>
            {agg?.overnight_all ? `${(agg.overnight_all.maxDropPct * 100).toFixed(2)}%` : '24.53%'}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            Earnings events can gap &gt;20% overnight; defended by ShadowGuard&apos;s 24/7 active <code>emergencyTriggerHf</code> (1.12).
          </p>
        </div>

        {/* Card 3: Holiday */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #0052FF' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B' }}>Thanksgiving / Holiday Closure</span>
            <span className="pill pill-blue" style={{ fontSize: '10px' }}>76-Hour Gap Ready</span>
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '26px', fontWeight: 700, color: '#0052FF', letterSpacing: '-0.02em' }}>
            76 Hours
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            Nov 25 20:30 UTC &rarr; Nov 30 01:30 UTC one-shot holiday window preset protects against multi-day gap risk.
          </p>
        </div>
      </section>

      {/* Gate 0 Empirical Matrix Table */}
      <section aria-labelledby="gate0-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 id="gate0-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              Gate 0 — 5-Year MAG7 Opening Gap Matrix (n = 1,575 Weekends · 350 Holidays · 6,853 Overnight)
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Statistical drop distributions (2021–2026) across AAPL, AMZN, GOOGL, META, MSFT, NVDA, TSLA.
            </p>
          </div>
          <BarChart3 className="h-5 w-5 shrink-0" style={{ color: '#0052FF' }} aria-hidden="true" />
        </div>

        <div className="sg-table-wrap">
          <table className="sg-table">
            <caption className="sr-only">
              Historical 5-year MAG7 equity drop severity against Health Factor liquidation thresholds
            </caption>
            <thead>
              <tr>
                <th scope="col">Closure Interval</th>
                <th scope="col">Obs</th>
                <th scope="col">p95 Drop</th>
                <th scope="col">p99 Drop</th>
                <th scope="col">Max Drop</th>
                <th scope="col">&gt;9.09% (HF 1.10)</th>
                <th scope="col">&gt;16.67% (HF 1.20)</th>
                <th scope="col">Worst Historical Event</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ label, stats }) => (
                <tr key={label}>
                  <td style={{ fontWeight: 600, fontSize: '13px', color: '#0A0B0D', fontFamily: 'inherit' }}>{label}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace' }}>{stats?.observations ?? '—'}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace' }}>{stats ? `${(stats.p95DropPct * 100).toFixed(2)}%` : '—'}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace' }}>{stats ? `${(stats.p99DropPct * 100).toFixed(2)}%` : '—'}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 700, color: '#DC2626' }}>
                    {stats ? `${(stats.maxDropPct * 100).toFixed(2)}%` : '—'}
                  </td>
                  <td style={{ fontFamily: 'ui-monospace, monospace' }}>{stats?.exceedanceCounts?.['>9.09% (HF 1.10)'] ?? 0}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace' }}>{stats?.exceedanceCounts?.['>16.67% (HF 1.20)'] ?? 0}</td>
                  <td style={{ fontFamily: 'inherit', fontSize: '12px' }}>
                    {stats?.worstEvent
                      ? `${stats.worstEvent.ticker} -${stats.worstEvent.dropPct}% (${stats.worstEvent.prevDate} -> ${stats.worstEvent.currDate})`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="sg-muted" style={{ marginTop: '14px', fontSize: '13px', lineHeight: 1.7, color: '#475569' }}>
          Key Gate 0 insight: Pure weekend drops exceeded 16.67% zero times in 5 years (<code>14.18%</code> NVDA max; <code>-7.27%</code>{' '}
          Nov 6–9, 2026), whereas overnight/earnings gaps reached <strong>-24.53%</strong> — proving why ShadowGuard combines
          scheduled close/Thanksgiving windows with active-hour <code>emergencyTriggerHf</code>.
        </p>
      </section>

      {/* Live Spread Tracker */}
      <section aria-labelledby="tracker-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 id="tracker-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              Live Offchain Equity &amp; Aerodrome DEX vs Chainlink Divergence (%)
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Hourly snapshots logged across EST sessions &amp; Thanksgiving (<code>Nov 25–27</code>). Recorded samples:{' '}
              <strong style={{ color: '#0052FF' }}>{initialData.liveSpreads.snapshots.length}</strong>
              {latestSnap ? ` · Latest Session: ${latestSnap.marketSession}` : ''}
            </p>
          </div>

          {/* Series Toggles */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {[
              { key: 'nvda', label: '● NVDAc', show: showNvda, toggle: () => setShowNvda(!showNvda), activeColor: '#059669', activeBg: '#ECFDF5', activeBorder: '#A7F3D0' },
              { key: 'aapl', label: '● AAPLc', show: showAapl, toggle: () => setShowAapl(!showAapl), activeColor: '#0052FF', activeBg: '#EBF2FF', activeBorder: '#BFDBFE' },
              { key: 'tsla', label: '● TSLAc', show: showTsla, toggle: () => setShowTsla(!showTsla), activeColor: '#D97706', activeBg: '#FFFBEB', activeBorder: '#FDE68A' },
            ].map(({ key, label, show, toggle, activeColor, activeBg, activeBorder }) => (
              <button
                key={key}
                type="button"
                aria-pressed={show}
                onClick={toggle}
                style={{
                  minHeight: '32px', borderRadius: '6px', padding: '0 12px',
                  fontSize: '12px', fontFamily: 'ui-monospace, monospace', fontWeight: 700,
                  border: `1px solid ${show ? activeBorder : '#CBD5E1'}`,
                  background: show ? activeBg : '#FFFFFF',
                  color: show ? activeColor : '#94A3B8',
                  textDecoration: show ? 'none' : 'line-through',
                  cursor: 'pointer', transition: 'all 0.15s ease',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full" role="img" aria-label="Line chart of percentage spread versus Chainlink oracle across time">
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
            <div className="sg-inset" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '8px', fontSize: '13px', color: '#64748B', background: '#F8FAFC' }}>
              Run <code>worker</code> continuously to accumulate hourly spread points into <code>.cache/spreads.json</code>.
            </div>
          )}
        </div>
      </section>

      {/* Gate 3 Aerodrome Liquidity Table */}
      <section aria-labelledby="dex-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 id="dex-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              Gate 3 — B20 Base DEX Liquidity &amp; Latest Spread Snapshot
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Coinbase Catalog: {initialData.gate3?.coinbaseCatalogCount ?? 338} Global &rarr; 8 Base Listed Reserves
            </p>
          </div>
          <Clock className="h-5 w-5 shrink-0" style={{ color: '#0052FF' }} aria-hidden="true" />
        </div>

        <div className="sg-table-wrap">
          <table className="sg-table">
            <caption className="sr-only">Base B20 tokenized stock liquidity and spread vs Chainlink</caption>
            <thead>
              <tr>
                <th scope="col">Asset</th>
                <th scope="col">Chainlink Feed</th>
                <th scope="col">Offchain Equity Quote</th>
                <th scope="col">Top Base DEX</th>
                <th scope="col">DEX Pool Liquidity</th>
                <th scope="col">DEX vs Oracle Spread</th>
              </tr>
            </thead>
            <tbody>
              {(initialData.gate3?.b20Tokens || []).map((t) => {
                const live = latestSnap?.items.find((i) => i.symbol === t.symbol);
                const spreadVal = live?.dexVsChainlinkPct ?? t.dexVsOracleSpreadPct ?? 0;
                const absSpread = Math.abs(spreadVal);
                const spreadColor = absSpread < 0.25 ? '#047857' : absSpread < 1.0 ? '#0052FF' : '#B45309';
                const spreadBg = absSpread < 0.25 ? '#ECFDF5' : absSpread < 1.0 ? '#EBF2FF' : '#FFFBEB';
                const spreadBorder = absSpread < 0.25 ? '#A7F3D0' : absSpread < 1.0 ? '#BFDBFE' : '#FDE68A';
                return (
                  <tr key={t.symbol}>
                    <td style={{ fontWeight: 700, fontSize: '14px', color: '#0A0B0D', fontFamily: 'inherit' }}>{t.symbol}</td>
                    <td style={{ fontFamily: 'ui-monospace, monospace' }}>${(live?.chainlinkPriceUsd ?? t.oracleUsd ?? 0).toFixed(2)}</td>
                    <td style={{ fontFamily: 'ui-monospace, monospace' }}>
                      {live?.offchainQuoteUsd ? `$${live.offchainQuoteUsd.toFixed(2)}` : 'Private / N/A'}
                    </td>
                    <td style={{ fontFamily: 'ui-monospace, monospace' }}>{t.topDexPair?.dexId || 'aero'}</td>
                    <td style={{ fontFamily: 'ui-monospace, monospace' }}>
                      ${Math.round(t.topDexPair?.liquidityUsd || 0).toLocaleString('en-US')}
                    </td>
                    <td>
                      <span style={{ borderRadius: '99px', padding: '3px 10px', fontSize: '11px', fontWeight: 700, fontFamily: 'ui-monospace, monospace', color: spreadColor, background: spreadBg, border: `1px solid ${spreadBorder}` }}>
                        {spreadVal.toFixed(3)}%
                      </span>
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
