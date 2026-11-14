import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const DATA_DIR = resolve(ROOT_DIR, 'data');

const TICKERS = ['AAPL', 'AMZN', 'GOOGL', 'META', 'MSFT', 'NVDA', 'TSLA'];

const THRESHOLDS = [
  { label: '>4.76% (HF 1.05)', drop: 1 - 1 / 1.05 },
  { label: '>5.00%', drop: 0.05 },
  { label: '>9.09% (HF 1.10)', drop: 1 - 1 / 1.10 },
  { label: '>13.04% (HF 1.15)', drop: 1 - 1 / 1.15 },
  { label: '>16.67% (HF 1.20)', drop: 1 - 1 / 1.20 },
  { label: '>23.08% (HF 1.30)', drop: 1 - 1 / 1.30 },
];

function toUtcDateStr(unixSec) {
  return new Date(unixSec * 1000).toISOString().slice(0, 10);
}

function parseDateUtc(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function daysBetween(dateA, dateB) {
  return Math.round((parseDateUtc(dateB) - parseDateUtc(dateA)) / 86_400_000);
}

function utcDayOfWeek(dateStr) {
  return new Date(parseDateUtc(dateStr)).getUTCDay(); // 0=Sun..5=Fri..6=Sat
}

async function fetchYahoo5y(ticker) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?range=5y&interval=1d&events=div%2Csplits`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`Yahoo HTTP ${res.status} for ${ticker}`);
  }
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(`Missing chart result for ${ticker}`);

  const timestamps = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const adj = result.indicators?.adjclose?.[0]?.adjclose || [];

  const rows = [];
  for (let i = 0; i < timestamps.length; i++) {
    const o = quote.open?.[i];
    const h = quote.high?.[i];
    const l = quote.low?.[i];
    const c = quote.close?.[i];
    if (o == null || c == null || o <= 0 || c <= 0) continue;
    rows.push({
      date: toUtcDateStr(timestamps[i]),
      open: Number(o),
      high: Number(h ?? Math.max(o, c)),
      low: Number(l ?? Math.min(o, c)),
      close: Number(c),
      adjClose: adj[i] != null ? Number(adj[i]) : Number(c),
    });
  }

  // Deduplicate by date (keep latest) and sort ascending
  const byDate = new Map();
  for (const r of rows) byDate.set(r.date, r);
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchStooqFallback(ticker) {
  const url = `https://stooq.com/q/d/l/?s=${ticker.toLowerCase()}.us&i=d`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`Stooq HTTP ${res.status} for ${ticker}`);
  const text = await res.text();
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 10) throw new Error(`Stooq insufficient rows for ${ticker}`);

  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 5);
  const cutoffStr = cutoff.toISOString().slice(0, 10);

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const [date, open, high, low, close] = lines[i].split(',');
    if (!date || date < cutoffStr) continue;
    const o = Number(open);
    const c = Number(close);
    if (!Number.isFinite(o) || !Number.isFinite(c) || o <= 0 || c <= 0) continue;
    rows.push({
      date,
      open: o,
      high: Number(high),
      low: Number(low),
      close: c,
      adjClose: c,
    });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

async function fetchTickerOhlcv(ticker) {
  try {
    const rows = await fetchYahoo5y(ticker);
    if (rows.length >= 1000) return { source: 'yahoo', rows };
    throw new Error(`Too few Yahoo rows (${rows.length})`);
  } catch (err) {
    console.warn(`[warn] Yahoo failed for ${ticker} (${err.message}), trying Stooq fallback...`);
    const rows = await fetchStooqFallback(ticker);
    return { source: 'stooq', rows };
  }
}

function quantile(sortedAsc, q) {
  if (sortedAsc.length === 0) return null;
  const idx = (sortedAsc.length - 1) * q;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

function summarizeDrops(events) {
  const drops = events.map((e) => e.dropPct).sort((a, b) => a - b); // positive = downside drop, negative = gap up
  const downsideOnly = drops.filter((d) => d > 0);
  const counts = {};
  for (const t of THRESHOLDS) {
    counts[t.label] = events.filter((e) => e.dropPct > t.drop).length;
  }
  const worst = events.length
    ? [...events].sort((a, b) => b.dropPct - a.dropPct)[0]
    : null;

  return {
    observations: events.length,
    downsideCount: downsideOnly.length,
    p95DropPct: quantile(drops, 0.95),
    p99DropPct: quantile(drops, 0.99),
    maxDropPct: drops.length ? drops[drops.length - 1] : null,
    worstEvent: worst
      ? {
          ticker: worst.ticker,
          prevDate: worst.prevDate,
          currDate: worst.currDate,
          deltaDays: worst.deltaDays,
          dropPct: Number((worst.dropPct * 100).toFixed(2)),
        }
      : null,
    exceedanceCounts: counts,
  };
}

function classifyInterval(prevDate, currDate) {
  const deltaDays = daysBetween(prevDate, currDate);
  const prevDow = utcDayOfWeek(prevDate);
  const currDow = utcDayOfWeek(currDate);

  if (deltaDays === 1) {
    return { category: 'overnight_1d', deltaDays };
  }
  if (deltaDays === 3 && prevDow === 5 && currDow === 1) {
    return { category: 'weekend_fri_mon', deltaDays };
  }
  if (deltaDays >= 4) {
    return { category: 'holiday_3d_plus', deltaDays };
  }
  // deltaDays === 2 (e.g. Wed -> Fri Thanksgiving, or midweek 1-day holiday) or unusual 3-day non-Fri-Mon
  return { category: 'holiday_midweek', deltaDays };
}

function fmtPct(v) {
  return v == null ? 'n/a' : `${(v * 100).toFixed(2)}%`;
}

async function main() {
  await mkdir(DATA_DIR, { recursive: true });

  const allEvents = [];
  const perTicker = {};
  const sources = {};

  for (const ticker of TICKERS) {
    const { source, rows } = await fetchTickerOhlcv(ticker);
    sources[ticker] = { source, tradingDays: rows.length, startDate: rows[0]?.date, endDate: rows[rows.length - 1]?.date };

    const tickerEvents = [];
    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1];
      const curr = rows[i];
      const { category, deltaDays } = classifyInterval(prev.date, curr.date);
      const gapReturn = (curr.open - prev.close) / prev.close;
      const dropPct = -gapReturn; // positive when curr.open < prev.close

      const ev = {
        ticker,
        prevDate: prev.date,
        currDate: curr.date,
        deltaDays,
        category,
        prevClose: Number(prev.close.toFixed(4)),
        currOpen: Number(curr.open.toFixed(4)),
        gapReturn,
        dropPct,
      };
      tickerEvents.push(ev);
      allEvents.push(ev);
    }

    perTicker[ticker] = {
      meta: sources[ticker],
      weekend_fri_mon: summarizeDrops(tickerEvents.filter((e) => e.category === 'weekend_fri_mon')),
      holiday_all: summarizeDrops(
        tickerEvents.filter((e) => e.category === 'holiday_3d_plus' || e.category === 'holiday_midweek')
      ),
      holiday_3d_plus: summarizeDrops(tickerEvents.filter((e) => e.category === 'holiday_3d_plus')),
      overnight_1d: summarizeDrops(tickerEvents.filter((e) => e.category === 'overnight_1d')),
    };
  }

  const aggregate = {
    weekend_fri_mon: summarizeDrops(allEvents.filter((e) => e.category === 'weekend_fri_mon')),
    holiday_all: summarizeDrops(
      allEvents.filter((e) => e.category === 'holiday_3d_plus' || e.category === 'holiday_midweek')
    ),
    holiday_3d_plus: summarizeDrops(allEvents.filter((e) => e.category === 'holiday_3d_plus')),
    overnight_1d: summarizeDrops(allEvents.filter((e) => e.category === 'overnight_1d')),
  };

  // Top 15 worst weekend + holiday gaps across MAG7
  const topClosedMarketDrops = [...allEvents]
    .filter((e) => e.category !== 'overnight_1d')
    .sort((a, b) => b.dropPct - a.dropPct)
    .slice(0, 15)
    .map((e) => ({
      ticker: e.ticker,
      category: e.category,
      prevDate: e.prevDate,
      currDate: e.currDate,
      deltaDays: e.deltaDays,
      dropPct: Number((e.dropPct * 100).toFixed(2)),
    }));

  // Thanksgiving historical windows specifically (late November Wed->Fri and Fri->Mon)
  const thanksgivingDrops = allEvents
    .filter((e) => {
      const m = Number(e.prevDate.slice(5, 7));
      const d = Number(e.prevDate.slice(8, 10));
      return m === 11 && d >= 20 && d <= 28 && e.category !== 'overnight_1d';
    })
    .sort((a, b) => b.dropPct - a.dropPct)
    .slice(0, 15)
    .map((e) => ({
      ticker: e.ticker,
      category: e.category,
      prevDate: e.prevDate,
      currDate: e.currDate,
      deltaDays: e.deltaDays,
      dropPct: Number((e.dropPct * 100).toFixed(2)),
    }));

  const report = {
    generatedAt: new Date().toISOString(),
    tickers: TICKERS,
    sources,
    aggregate,
    perTicker,
    topClosedMarketDrops,
    thanksgivingDrops,
  };

  await writeFile(resolve(DATA_DIR, 'gate0-gaps.json'), JSON.stringify(report, null, 2), 'utf8');

  // Write flat CSV of all gap events
  const csvHeader = 'ticker,prevDate,currDate,deltaDays,category,prevClose,currOpen,gapReturnPct,dropPct\n';
  const csvRows = allEvents.map(
    (e) =>
      `${e.ticker},${e.prevDate},${e.currDate},${e.deltaDays},${e.category},${e.prevClose},${e.currOpen},${(
        e.gapReturn * 100
      ).toFixed(4)},${(e.dropPct * 100).toFixed(4)}`
  );
  await writeFile(resolve(DATA_DIR, 'gate0-gaps.csv'), csvHeader + csvRows.join('\n') + '\n', 'utf8');

  // Write concise summary CSV
  const sumHeader = 'scope,category,observations,p95DropPct,p99DropPct,maxDropPct,gt_4_76_hf105,gt_5,gt_9_09_hf110,gt_13_04_hf115,gt_16_67_hf120,gt_23_08_hf130\n';
  const sumRows = [];
  for (const [cat, s] of Object.entries(aggregate)) {
    sumRows.push(
      [
        'MAG7_ALL',
        cat,
        s.observations,
        s.p95DropPct != null ? (s.p95DropPct * 100).toFixed(2) : '',
        s.p99DropPct != null ? (s.p99DropPct * 100).toFixed(2) : '',
        s.maxDropPct != null ? (s.maxDropPct * 100).toFixed(2) : '',
        s.exceedanceCounts['>4.76% (HF 1.05)'],
        s.exceedanceCounts['>5.00%'],
        s.exceedanceCounts['>9.09% (HF 1.10)'],
        s.exceedanceCounts['>13.04% (HF 1.15)'],
        s.exceedanceCounts['>16.67% (HF 1.20)'],
        s.exceedanceCounts['>23.08% (HF 1.30)'],
      ].join(',')
    );
  }
  for (const ticker of TICKERS) {
    for (const cat of ['weekend_fri_mon', 'holiday_all', 'holiday_3d_plus', 'overnight_1d']) {
      const s = perTicker[ticker][cat];
      sumRows.push(
        [
          ticker,
          cat,
          s.observations,
          s.p95DropPct != null ? (s.p95DropPct * 100).toFixed(2) : '',
          s.p99DropPct != null ? (s.p99DropPct * 100).toFixed(2) : '',
          s.maxDropPct != null ? (s.maxDropPct * 100).toFixed(2) : '',
          s.exceedanceCounts['>4.76% (HF 1.05)'],
          s.exceedanceCounts['>5.00%'],
          s.exceedanceCounts['>9.09% (HF 1.10)'],
          s.exceedanceCounts['>13.04% (HF 1.15)'],
          s.exceedanceCounts['>16.67% (HF 1.20)'],
          s.exceedanceCounts['>23.08% (HF 1.30)'],
        ].join(',')
      );
    }
  }
  await writeFile(resolve(DATA_DIR, 'gate0-summary.csv'), sumHeader + sumRows.join('\n') + '\n', 'utf8');

  console.log('\n=== GATE 0: MAG7 HISTORICAL OPENING GAP ANALYSIS (5Y) ===');
  for (const t of TICKERS) {
    const m = sources[t];
    console.log(`  ${t.padEnd(5)} | ${m.source.padEnd(5)} | ${m.tradingDays} days (${m.startDate} -> ${m.endDate})`);
  }
  console.log('\n--- Aggregate Across All 7 Tickers ---');
  for (const [cat, s] of Object.entries(aggregate)) {
    console.log(
      `${cat.padEnd(16)} | n=${String(s.observations).padStart(4)} | p95=${fmtPct(s.p95DropPct).padStart(6)} | p99=${fmtPct(s.p99DropPct).padStart(6)} | max=${fmtPct(s.maxDropPct).padStart(6)} | >5%:${s.exceedanceCounts['>5.00%']} >9.09%:${s.exceedanceCounts['>9.09% (HF 1.10)']} >13.04%:${s.exceedanceCounts['>13.04% (HF 1.15)']} >16.67%:${s.exceedanceCounts['>16.67% (HF 1.20)']} >23.08%:${s.exceedanceCounts['>23.08% (HF 1.30)']}`
    );
  }
  console.log('\n--- Top 10 Worst Closed-Market (Weekend/Holiday) Opening Drops ---');
  for (const d of topClosedMarketDrops.slice(0, 10)) {
    console.log(`  ${d.ticker.padEnd(5)} ${d.prevDate} -> ${d.currDate} (${d.deltaDays}d, ${d.category}): -${d.dropPct.toFixed(2)}%`);
  }
  console.log('\nSaved: data/gate0-gaps.json, data/gate0-gaps.csv, data/gate0-summary.csv');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
