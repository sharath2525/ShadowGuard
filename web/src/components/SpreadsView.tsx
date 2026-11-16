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
      NVDAc: nvda?.offchainVsChainlinkPct ?? nvda?.dexVsChainlinkPct ?? null,
      AAPLc: aapl?.offchainVsChainlinkPct ?? aapl?.dexVsChainlinkPct ?? null,
      TSLAc: tsla?.offchainVsChainlinkPct ?? tsla?.dexVsChainlinkPct ?? null,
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
            RESEARCH / HISTORICAL GAPS & RECORDED SPREADS
          </p>
        </div>
        <h1 id="spreads-heading" style={{ margin: '6px 0 0', fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0A0B0D' }}>
          What happens while markets are closed?
        </h1>
        <p className="sg-muted" style={{ marginTop: 6, fontSize: '14px', maxWidth: '48rem', color: '#475569' }}>
          Single-collateral liquidation occurs when an opening drop g exceeds 1 − 1 / HF. Compare 5 years of MAG7
          empirical drops (2021–2026) against live Chainlink vs offchain equity &amp; Aerodrome DEX divergence.
        </p>
      </section>

      <div className="data-provenance"><p><strong>Historical research, not a protection guarantee.</strong><br />Gap dataset recorded {initialData.gate0?.generatedAt ?? 'at an unknown time'}. External prices are UNVERIFIED until confirmed by direct onchain reads. Missing observations are not zero-price movements.</p></div>
      {/* Gate 0 Key Insight Cards */}
      <section aria-label="Empirical risk metrics" style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {/* Card 1: Weekend */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #059669' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B' }}>Pure Weekend Max Drop</span>
            <span className="pill pill-green" style={{ fontSize: '10px' }}>Historical sample</span>
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '26px', fontWeight: 700, color: '#0A0B0D', letterSpacing: '-0.02em' }}>
            {agg?.weekend_fri_mon ? `${(agg.weekend_fri_mon.maxDropPct * 100).toFixed(2)}%` : 'Unavailable'}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            Historical observations: {agg?.weekend_fri_mon?.observations ?? 'Unavailable'}. Past gaps do not bound future losses or guarantee protection.
          </p>
        </div>

        {/* Card 2: Overnight */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #D97706' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B' }}>Overnight / Earnings Max Gap</span>
            <span className="pill pill-amber" style={{ fontSize: '10px' }}>Tail risk</span>
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '26px', fontWeight: 700, color: '#D97706', letterSpacing: '-0.02em' }}>
            {agg?.overnight_all ? `${(agg.overnight_all.maxDropPct * 100).toFixed(2)}%` : 'Unavailable'}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            A configured emergency trigger depends on oracle updates, available USDC, and keeper execution. It cannot guarantee a repayment before liquidation.
          </p>
        </div>

        {/* Card 3: Holiday */}
        <div className="sg-card" style={{ padding: '18px 20px', borderLeft: '4px solid #0052FF' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B' }}>Holiday gap research</span>
            <span className="pill pill-blue" style={{ fontSize: '10px' }}>Historical sample</span>
          </div>
          <p style={{ margin: '8px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: '26px', fontWeight: 700, color: '#0052FF', letterSpacing: '-0.02em' }}>
            {agg?.holiday_all ? `${(agg.holiday_all.maxDropPct * 100).toFixed(2)}%` : 'Unavailable'}
          </p>
          <p className="sg-muted" style={{ marginTop: '8px', fontSize: '12px', color: '#475569' }}>
            Maximum observed holiday drop. Historical observations: {agg?.holiday_all?.observations ?? 'Unavailable'}. Review configured windows separately.
          </p>
        </div>
      </section>

      {/* Gate 0 Empirical Matrix Table */}
      <section aria-labelledby="gate0-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 id="gate0-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              Historical opening gap matrix
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Statistical drop distributions (2021–2026) across AAPL, AMZN, GOOGL, META, MSFT, NVDA, TSLA.
            </p>
          </div>
          <BarChart3 className="h-5 w-5 shrink-0" style={{ color: '#0052FF' }} aria-hidden="true" />
        </div>

        <div className="sg-table-wrap" role="region" aria-label="Research data table" tabIndex={0}>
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
                  <td style={{ fontFamily: 'ui-monospace, monospace' }}>{stats?.exceedanceCounts?.['>9.09% (HF 1.10)'] ?? 'Unavailable'}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace' }}>{stats?.exceedanceCounts?.['>16.67% (HF 1.20)'] ?? 'Unavailable'}</td>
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
          Use these observations to compare closure types. Historical coverage is not a prediction of future gaps, and a configured trigger is not a guarantee of execution.
        </p>
      </section>

      {/* Live Spread Tracker */}
      <section aria-labelledby="tracker-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div>
            <h2 id="tracker-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              Recorded equity &amp; DEX divergence from Chainlink (%)
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Recorded spread observations. Samples:{' '}
              <strong style={{ color: '#0052FF' }}>{initialData.liveSpreads.snapshots.length}</strong>
              {latestSnap ? ` · Latest: ${latestSnap.timestamp} · ${latestSnap.marketSession}` : ''}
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
                  minHeight: '44px', borderRadius: '6px', padding: '0 12px',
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

        {!showNvda && !showAapl && !showTsla ? <p role="status" className="notice notice--blue">Select a stock above to display its spread series.</p> : null}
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
              {!mounted ? 'Loading spread chart…' : 'No spread observations are available yet. Historical gap research remains available above.'}
            </div>
          )}
        </div>
      </section>

        <details className="chart-summary"><summary>View recorded spreads as a table</summary><div className="sg-table-wrap" role="region" aria-label="Recorded spread observations" tabIndex={0}><table className="sg-table"><caption className="sr-only">Recorded percentage spreads</caption><thead><tr><th scope="col">Time</th><th scope="col">NVDAc</th><th scope="col">AAPLc</th><th scope="col">TSLAc</th></tr></thead><tbody>{chartPoints.length ? chartPoints.map((point, index) => <tr key={index}><th scope="row">{initialData.liveSpreads.snapshots[index].timestamp}</th>{[point.NVDAc, point.AAPLc, point.TSLAc].map((value, column) => <td key={column}>{value == null ? 'Unavailable' : value.toFixed(3) + '%'}</td>)}</tr>) : <tr><td colSpan={4}>No observations available.</td></tr>}</tbody></table></div></details>
      {/* Gate 3 Aerodrome Liquidity Table */}
      <section aria-labelledby="dex-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '14px' }}>
          <div>
            <h2 id="dex-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              Gate 3 — B20 Base DEX Liquidity &amp; Latest Spread Snapshot
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Catalog snapshot: {initialData.gate3?.coinbaseCatalogCount ?? 'Unavailable'} items · Recorded {initialData.gate3?.generatedAt ?? 'at an unknown time'}
            </p>
          </div>
          <Clock className="h-5 w-5 shrink-0" style={{ color: '#0052FF' }} aria-hidden="true" />
        </div>

        <div className="sg-table-wrap" role="region" aria-label="Research data table" tabIndex={0}>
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
              {!initialData.gate3?.b20Tokens?.length ? <tr><td colSpan={6} className="empty-state">No liquidity snapshot is available.</td></tr> : null}
              {(initialData.gate3?.b20Tokens || []).map((t) => {
                const live = latestSnap?.items.find((i) => i.symbol === t.symbol);
                const spreadVal = live?.dexVsChainlinkPct ?? t.dexVsOracleSpreadPct;
                const oraclePrice = live?.chainlinkPriceUsd ?? t.oracleUsd;
                const absSpread = Math.abs(spreadVal ?? 0);
                const spreadColor = spreadVal == null ? '#475569' : absSpread < 0.25 ? '#047857' : absSpread < 1.0 ? '#0052FF' : '#B45309';
                return (
                  <tr key={t.symbol}>
                    <td style={{ fontWeight: 700 }}>{t.symbol}</td>
                    <td>{oraclePrice == null ? 'Unavailable' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(oraclePrice)}</td>
                    <td>{live?.offchainQuoteUsd == null ? 'Unavailable' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(live.offchainQuoteUsd)}</td>
                    <td>{t.topDexPair?.dexId || 'Unavailable'}</td>
                    <td>{t.topDexPair?.liquidityUsd == null ? 'Unavailable' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(t.topDexPair.liquidityUsd)}</td>
                    <td><span className="pill pill-muted" style={{ color: spreadColor }}>{spreadVal == null ? 'Unavailable' : spreadVal.toFixed(3) + '%'}</span></td>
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
