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
      <section aria-labelledby="spreads-heading">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-blue-400 animate-pulse"></span>
          <p className="font-mono text-xs uppercase tracking-wider text-blue-400">
            Empirical Gate 0 + Gate 3 + Live Worker Collector
          </p>
        </div>
        <h1 id="spreads-heading" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl text-white">
          Historical Equity Gaps &amp; Live Oracle Spread Log
        </h1>
        <p className="sg-muted mt-1 max-w-3xl text-xs sm:text-sm">
          Single-collateral liquidation occurs when an opening drop g exceeds 1 - 1 / HF. Compare 5 years of MAG7
          empirical drops (2021–2026) against live Chainlink vs offchain equity &amp; Aerodrome DEX divergence.
        </p>
      </section>

      {/* Gate 0 Key Insights Cards */}
      <section aria-label="Empirical risk metrics" className="grid gap-4 sm:grid-cols-3">
        <div className="sg-glass-card rounded-xl p-4 border border-slate-700/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Pure Weekend Max Drop</span>
            <span className="rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono font-semibold">
              100% Defense @ 1.20 HF
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-100">
            {agg?.weekend_fri_mon ? `${(agg.weekend_fri_mon.maxDropPct * 100).toFixed(2)}%` : '14.18%'}
          </p>
          <p className="sg-muted mt-1 text-xs">
            Zero weekend drops out of 1,575 observations breached the 16.67% threshold required to liquidate a 1.20 HF position.
          </p>
        </div>

        <div className="sg-glass-card rounded-xl p-4 border border-slate-700/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Overnight / Earnings Max Gap</span>
            <span className="rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 text-[10px] font-mono font-semibold">
              Emergency Trigger Req
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-400">
            {agg?.overnight_all ? `${(agg.overnight_all.maxDropPct * 100).toFixed(2)}%` : '24.53%'}
          </p>
          <p className="sg-muted mt-1 text-xs">
            Earnings events can gap &gt;20% overnight; defended by ShadowGuard&apos;s 24/7 active `emergencyTriggerHf` (1.12).
          </p>
        </div>

        <div className="sg-glass-card rounded-xl p-4 border border-slate-700/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Thanksgiving / Holiday Closure</span>
            <span className="rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 text-[10px] font-mono font-semibold">
              76-Hour Gap Ready
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-blue-400">
            76 Hours
          </p>
          <p className="sg-muted mt-1 text-xs">
            Nov 25 20:30 UTC &rarr; Nov 30 01:30 UTC one-shot holiday window preset protects against multi-day gap risk.
          </p>
        </div>
      </section>

      {/* Gate 0 Empirical Matrix Table */}
      <section aria-labelledby="gate0-heading" className="sg-surface rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 id="gate0-heading" className="text-base font-semibold text-white">
              Gate 0 — 5-Year MAG7 Opening Gap Matrix (n = 1,575 Weekends · 350 Holidays · 6,853 Overnight)
            </h2>
            <p className="sg-muted text-xs">
              Statistical drop distributions (2021–2026) across AAPL, AMZN, GOOGL, META, MSFT, NVDA, TSLA.
            </p>
          </div>
          <BarChart3 className="h-5 w-5 text-blue-400" aria-hidden="true" />
        </div>

        <div className="sg-table-container">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Historical 5-year MAG7 equity drop severity against Health Factor liquidation thresholds
            </caption>
            <thead>
              <tr className="border-b border-slate-700/60 text-xs uppercase sg-muted">
                <th scope="col" className="py-2.5 pr-4">Closure Interval</th>
                <th scope="col" className="py-2.5 pr-4">Obs</th>
                <th scope="col" className="py-2.5 pr-4">p95 Drop</th>
                <th scope="col" className="py-2.5 pr-4">p99 Drop</th>
                <th scope="col" className="py-2.5 pr-4">Max Drop</th>
                <th scope="col" className="py-2.5 pr-4">&gt;9.09% (HF 1.10)</th>
                <th scope="col" className="py-2.5 pr-4">&gt;16.67% (HF 1.20)</th>
                <th scope="col" className="py-2.5">Worst Historical Event</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono text-xs">
              {rows.map(({ label, stats }) => (
                <tr key={label} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 pr-4 font-sans text-sm font-medium text-slate-200">{label}</td>
                  <td className="py-3 pr-4">{stats?.observations ?? '—'}</td>
                  <td className="py-3 pr-4">{stats ? `${(stats.p95DropPct * 100).toFixed(2)}%` : '—'}</td>
                  <td className="py-3 pr-4">{stats ? `${(stats.p99DropPct * 100).toFixed(2)}%` : '—'}</td>
                  <td className="py-3 pr-4 font-bold text-red-400">
                    {stats ? `${(stats.maxDropPct * 100).toFixed(2)}%` : '—'}
                  </td>
                  <td className="py-3 pr-4">{stats?.exceedanceCounts?.['>9.09% (HF 1.10)'] ?? 0}</td>
                  <td className="py-3 pr-4">{stats?.exceedanceCounts?.['>16.67% (HF 1.20)'] ?? 0}</td>
                  <td className="py-3 font-sans">
                    {stats?.worstEvent
                      ? `${stats.worstEvent.ticker} -${stats.worstEvent.dropPct}% (${stats.worstEvent.prevDate} -> ${stats.worstEvent.currDate})`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="sg-muted mt-3 text-xs leading-relaxed">
          Key Gate 0 insight: Pure weekend drops exceeded 16.67% zero times in 5 years (`14.18%` NVDA max; `-7.27%`
          Nov 6–9, 2026), whereas overnight/earnings gaps reached **`-24.53%`** — proving why ShadowGuard combines
          scheduled close/Thanksgiving windows with active-hour `emergencyTriggerHf`.
        </p>
      </section>

      {/* Live Thanksgiving & Off-Hours Tracker */}
      <section aria-labelledby="tracker-heading" className="sg-surface rounded-xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="tracker-heading" className="text-base font-semibold text-white">
              Live Offchain Equity &amp; Aerodrome DEX vs Chainlink Divergence (%)
            </h2>
            <p className="sg-muted text-xs">
              Hourly snapshots logged across EST sessions &amp; Thanksgiving (`Nov 25–27`). Recorded samples:{' '}
              <strong className="text-blue-400">{initialData.liveSpreads.snapshots.length}</strong>
              {latestSnap ? ` · Latest Session: ${latestSnap.marketSession}` : ''}
            </p>
          </div>

          {/* Interactive Series Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={showNvda}
              onClick={() => setShowNvda(!showNvda)}
              className={`min-h-9 rounded-lg px-3 py-1 text-xs font-mono font-semibold transition-all border ${
                showNvda
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800/60 text-slate-500 border-slate-700/50 line-through'
              }`}
            >
              ● NVDAc
            </button>
            <button
              type="button"
              aria-pressed={showAapl}
              onClick={() => setShowAapl(!showAapl)}
              className={`min-h-9 rounded-lg px-3 py-1 text-xs font-mono font-semibold transition-all border ${
                showAapl
                  ? 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                  : 'bg-slate-800/60 text-slate-500 border-slate-700/50 line-through'
              }`}
            >
              ● AAPLc
            </button>
            <button
              type="button"
              aria-pressed={showTsla}
              onClick={() => setShowTsla(!showTsla)}
              className={`min-h-9 rounded-lg px-3 py-1 text-xs font-mono font-semibold transition-all border ${
                showTsla
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-slate-800/60 text-slate-500 border-slate-700/50 line-through'
              }`}
            >
              ● TSLAc
            </button>
          </div>
        </div>

        <div className="h-64 w-full" role="img" aria-label="Line chart of percentage spread versus Chainlink oracle across time">
          {mounted && chartPoints.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartPoints} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis unit="%" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e1522',
                    border: '1px solid rgba(148,163,184,0.28)',
                    borderRadius: '0.5rem',
                    color: '#f1f5f9',
                  }}
                />
                <Legend />
                {showNvda ? <Line type="monotone" dataKey="NVDAc" stroke="#10b981" strokeWidth={2} dot /> : null}
                {showAapl ? <Line type="monotone" dataKey="AAPLc" stroke="#3b82f6" strokeWidth={2} dot /> : null}
                {showTsla ? <Line type="monotone" dataKey="TSLAc" stroke="#f59e0b" strokeWidth={2} dot /> : null}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="sg-elevated flex h-full items-center justify-center rounded-lg text-sm sg-muted">
              Run `worker` continuously to accumulate hourly spread points into `.cache/spreads.json`.
            </div>
          )}
        </div>
      </section>

      {/* Gate 3 Aerodrome Liquidity & Latest Quote Table */}
      <section aria-labelledby="dex-heading" className="sg-surface rounded-xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 id="dex-heading" className="text-base font-semibold text-white">
              Gate 3 — B20 Base DEX Liquidity &amp; Latest Spread Snapshot
            </h2>
            <p className="sg-muted text-xs">
              Coinbase Catalog: {initialData.gate3?.coinbaseCatalogCount ?? 338} Global &rarr; 8 Base Listed Reserves
            </p>
          </div>
          <Clock className="h-5 w-5 text-blue-400" aria-hidden="true" />
        </div>

        <div className="sg-table-container">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <caption className="sr-only">Base B20 tokenized stock liquidity and spread vs Chainlink</caption>
            <thead>
              <tr className="border-b border-slate-700/60 text-xs uppercase sg-muted">
                <th scope="col" className="py-2.5 pr-4">Asset</th>
                <th scope="col" className="py-2.5 pr-4">Chainlink Feed</th>
                <th scope="col" className="py-2.5 pr-4">Offchain Equity Quote</th>
                <th scope="col" className="py-2.5 pr-4">Top Base DEX</th>
                <th scope="col" className="py-2.5 pr-4">DEX Pool Liquidity</th>
                <th scope="col" className="py-2.5">DEX vs Oracle Spread</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono text-xs">
              {(initialData.gate3?.b20Tokens || []).map((t) => {
                const live = latestSnap?.items.find((i) => i.symbol === t.symbol);
                const spreadVal = live?.dexVsChainlinkPct ?? t.dexVsOracleSpreadPct ?? 0;
                return (
                  <tr key={t.symbol} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 pr-4 font-sans text-sm font-semibold text-slate-200">{t.symbol}</td>
                    <td className="py-3 pr-4">${(live?.chainlinkPriceUsd ?? t.oracleUsd ?? 0).toFixed(2)}</td>
                    <td className="py-3 pr-4">
                      {live?.offchainQuoteUsd ? `$${live.offchainQuoteUsd.toFixed(2)}` : 'Private / N/A'}
                    </td>
                    <td className="py-3 pr-4">{t.topDexPair?.dexId || 'aero'}</td>
                    <td className="py-3 pr-4">
                      ${Math.round(t.topDexPair?.liquidityUsd || 0).toLocaleString('en-US')}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          Math.abs(spreadVal) < 0.25
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : Math.abs(spreadVal) < 1.0
                            ? 'bg-blue-500/20 text-blue-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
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
