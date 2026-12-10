import { Attribution } from 'ox/erc8021';
import {
  createPublicClient,
  createWalletClient,
  encodeFunctionData,
  fallback,
  formatUnits,
  getAddress,
  http,
  parseGwei,
  type Address,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { base } from 'viem/chains';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  atomicWriteJson,
  CATALOG_CACHE_PATH,
  CATALOG_DATA_PATH,
  INDEXER_CACHE_PATH,
  KEEPER_CACHE_PATH,
  loadEnvMap,
  PRIVATE_CANDIDATES_PATH,
  readJsonOrNull,
  ROOT_DIR,
  SPREADS_CACHE_PATH,
  type IndexerSnapshot,
  type KeeperExecutionRecord,
  type KeeperState,
  type ReserveSnapshot,
  type SpreadRow,
  type SpreadSnapshotEntry,
  type SpreadsCache,
  type StockCatalogSnapshot,
  type StockTokenItem,
} from './cache.js';
import {
  ADDRESSES,
  B20_ABI,
  EQUITY_FEEDS,
  ERC20_ABI,
  FEED_ABI,
  MAG7_SPOKE_DEPLOY_BLOCK,
  ORACLE_ABI,
  SHADOW_GUARD_ABI,
  SPOKE_ABI,
  USDC_RESERVE_ID,
} from './constants.js';

interface CandidatesCache {
  lastIndexedBlock: string;
  addresses: string[];
}

function getEnv(envMap: Record<string, string>, key: string): string {
  return (process.env[key] || envMap[key] || '').trim();
}

function extractAddressFromTopic(topic?: Hex): Address | null {
  if (!topic || topic.length !== 66) return null;
  if (!topic.startsWith('0x000000000000000000000000')) return null;
  const addr = `0x${topic.slice(26)}`;
  if (addr === '0x0000000000000000000000000000000000000000') return null;
  try {
    return getAddress(addr);
  } catch {
    return null;
  }
}

function createBasePublicClient(rpcUrl: string) {
  const endpoints = Array.from(
    new Set([
      rpcUrl,
      'https://base.drpc.org',
      'https://base-rpc.publicnode.com',
      'https://base-mainnet.public.blastapi.io',
      'https://base.gateway.tenderly.co',
      'https://mainnet.base.org',
    ])
  );
  return createPublicClient({
    chain: base,
    transport: fallback(
      endpoints.map((url) => http(url, { retryCount: 3, timeout: 12_000 })),
      { rank: false }
    ),
  });
}

type BasePublicClient = ReturnType<typeof createBasePublicClient>;

async function fetchLogsChunked(
  client: BasePublicClient,
  address: Address,
  fromBlock: bigint,
  toBlock: bigint
) {
  if (fromBlock > toBlock) return [];
  const logs = [];
  const step = 10_000n;
  for (let start = fromBlock; start <= toBlock; start += step + 1n) {
    const end = start + step > toBlock ? toBlock : start + step;
    const batch = await client.getLogs({ address, fromBlock: start, toBlock: end });
    logs.push(...batch);
  }
  return logs;
}

function computeMedian(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function classifyMarketSession(nowUtc: Date): {
  marketSession: SpreadSnapshotEntry['marketSession'];
  chainlinkFreezeLikely: boolean;
} {
  const US_EQUITY_HOLIDAYS = new Set([
    '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25',
    '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
    '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31',
    '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
  ]);
  const US_EARLY_CLOSE_DAYS = new Set(['2026-11-27', '2026-12-24', '2027-11-26']);

  const estString = nowUtc.toLocaleString('en-US', { timeZone: 'America/New_York' });
  const estDate = new Date(estString);
  const day = estDate.getDay();
  const minutesEt = estDate.getHours() * 60 + estDate.getMinutes();
  const ymd = `${estDate.getFullYear()}-${String(estDate.getMonth() + 1).padStart(2, '0')}-${String(estDate.getDate()).padStart(2, '0')}`;

  if (US_EQUITY_HOLIDAYS.has(ymd)) {
    return { marketSession: 'US_HOLIDAY_CLOSED', chainlinkFreezeLikely: true };
  }
  const closeMinutesEt = US_EARLY_CLOSE_DAYS.has(ymd) ? 13 * 60 : 16 * 60;
  if (US_EARLY_CLOSE_DAYS.has(ymd) && day >= 1 && day <= 5 && minutesEt >= closeMinutesEt) {
    return { marketSession: 'US_HOLIDAY_CLOSED', chainlinkFreezeLikely: true };
  }
  // Weekend Chainlink pause ~Fri 20:00 ET -> Sun 20:00 ET
  if ((day === 5 && minutesEt >= 20 * 60) || day === 6 || (day === 0 && minutesEt < 20 * 60)) {
    return { marketSession: 'WEEKEND_CLOSED', chainlinkFreezeLikely: true };
  }
  if (day >= 1 && day <= 5 && minutesEt >= 9 * 60 + 30 && minutesEt < closeMinutesEt) {
    return { marketSession: 'REGULAR_NYSE', chainlinkFreezeLikely: false };
  }
  return { marketSession: 'EXTENDED_HOURS', chainlinkFreezeLikely: false };
}

async function fetchYahooSpotPrice(ticker: string): Promise<number | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?interval=1m&range=1d`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 ShadowGuard-GapCollector/1.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      chart?: { result?: Array<{ meta?: { regularMarketPrice?: number } }> };
    };
    const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
    return typeof price === 'number' && Number.isFinite(price) ? price : null;
  } catch {
    return null;
  }
}

async function fetchBestBaseDexPair(tokenAddress: string): Promise<{
  priceUsd: number | null;
  dexId: string | null;
  liquidityUsd: number | null;
}> {
  try {
    const url = `https://api.dexscreener.com/token-pairs/v1/base/${tokenAddress}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return { priceUsd: null, dexId: null, liquidityUsd: null };
    const pairs = (await res.json()) as Array<{
      chainId?: string;
      dexId?: string;
      baseToken?: { address?: string };
      priceUsd?: string;
      liquidity?: { usd?: number };
    }>;
    if (!Array.isArray(pairs)) return { priceUsd: null, dexId: null, liquidityUsd: null };
    const best = pairs
      .filter(
        (p) =>
          p.chainId === 'base' &&
          p.baseToken?.address?.toLowerCase() === tokenAddress.toLowerCase() &&
          (p.liquidity?.usd ?? 0) > 10_000
      )
      .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
    if (!best) return { priceUsd: null, dexId: null, liquidityUsd: null };
    return {
      priceUsd: best.priceUsd ? Number(best.priceUsd) : null,
      dexId: best.dexId ?? null,
      liquidityUsd: best.liquidity?.usd ?? null,
    };
  } catch {
    return { priceUsd: null, dexId: null, liquidityUsd: null };
  }
}

async function seedCandidatesIfMissing(): Promise<CandidatesCache | null> {
  const existing = await readJsonOrNull<CandidatesCache>(PRIVATE_CANDIDATES_PATH);
  if (existing && existing.addresses.length > 0) return existing;

  // Bootstrap from Gate 1 verified probe block if full indexer cache doesn't exist yet
  const gate1Path = resolve(ROOT_DIR, 'data', 'gate1-spoke-probe.json');
  if (existsSync(gate1Path)) {
    const g1 = await readJsonOrNull<{ latestBlock?: number }>(gate1Path);
    if (g1?.latestBlock) {
      return {
        lastIndexedBlock: String(g1.latestBlock),
        addresses: [],
      };
    }
  }
  return null;
}

async function fetchCoinbaseCatalog(): Promise<StockTokenItem[] | null> {
  try {
    const items: StockTokenItem[] = [];
    let pageToken = '';
    let pageCount = 0;
    const maxPages = 10;

    do {
      pageCount++;
      const url = `https://api.coinbase.com/v1/tokenized-stocks?page_size=500${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''}`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'ShadowGuard-Worker/1.0' },
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) {
        console.warn(`[catalog-fetch] Coinbase API returned HTTP ${res.status}`);
        return null;
      }
      const data = (await res.json()) as {
        tokens?: StockTokenItem[];
        tokenized_stocks?: StockTokenItem[];
        items?: StockTokenItem[];
        data?: StockTokenItem[];
        next_page_token?: string;
      };
      const list = data.tokens || data.tokenized_stocks || data.items || data.data || [];
      items.push(...list);
      pageToken = data.next_page_token || '';
    } while (pageToken && pageCount < maxPages);

    return items;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`[catalog-fetch] Coinbase API unreachable: ${msg}`);
    return null;
  }
}

export async function syncStockCatalog(
  client: BasePublicClient,
  envMap: Record<string, string>
): Promise<{ totalCount: number; newlyDiscovered: number }> {
  console.log('[catalog-sync] Polling for newly minted tokenized stocks on Base (60m background sync)...');

  const existingCatalog =
    (await readJsonOrNull<StockCatalogSnapshot>(CATALOG_CACHE_PATH)) ||
    (await readJsonOrNull<StockCatalogSnapshot>(CATALOG_DATA_PATH));

  const tokenMap = new Map<string, StockTokenItem>();
  if (existingCatalog?.tokens) {
    for (const t of existingCatalog.tokens) {
      if (t.contract_address) {
        tokenMap.set(t.contract_address.toLowerCase(), t);
      }
    }
  }

  const initialCount = tokenMap.size;
  let newlyDiscovered = 0;

  // 1. Fetch fresh mints from Coinbase Tokenized Stocks Catalog API
  const fetchedTokens = await fetchCoinbaseCatalog();
  if (fetchedTokens && fetchedTokens.length > 0) {
    for (const t of fetchedTokens) {
      const addr = (t.contract_address || (t as any).address || '').toLowerCase();
      if (!addr) continue;
      if (!tokenMap.has(addr)) {
        newlyDiscovered++;
        tokenMap.set(addr, {
          ...t,
          contract_address: t.contract_address || (t as any).address,
          discoveredAt: new Date().toISOString(),
          source: 'coinbase-api',
        });
      } else {
        const existing = tokenMap.get(addr)!;
        if (t.total_supply != null && t.total_supply !== existing.total_supply) {
          existing.total_supply = t.total_supply;
        }
        if (t.multiplier != null) existing.multiplier = t.multiplier;
      }
    }
  }

  // 2. Autonomous Onchain Discovery: Query Aave V4 Spoke reserves to find newly listed stock collateral
  try {
    const reserveCount = await client.readContract({
      address: ADDRESSES.MAG7_SPOKE,
      abi: SPOKE_ABI,
      functionName: 'getReserveCount',
    });

    for (let i = 0n; i < reserveCount; i++) {
      if (i === USDC_RESERVE_ID) continue;
      const res = await client.readContract({
        address: ADDRESSES.MAG7_SPOKE,
        abi: SPOKE_ABI,
        functionName: 'getReserve',
        args: [i],
      }).catch(() => null);

      if (!res || !res.underlying) continue;
      const underlyingAddr = res.underlying.toLowerCase();

      if (!tokenMap.has(underlyingAddr)) {
        const [sym, name, dec, supply] = await Promise.all([
          client.readContract({ address: res.underlying, abi: ERC20_ABI, functionName: 'symbol' }).catch(() => `RES-${i}`),
          client.readContract({ address: res.underlying, abi: ERC20_ABI, functionName: 'name' }).catch(() => `Aave V4 Reserve ${i}`),
          client.readContract({ address: res.underlying, abi: ERC20_ABI, functionName: 'decimals' }).catch(() => res.decimals),
          client.readContract({ address: res.underlying, abi: ERC20_ABI, functionName: 'totalSupply' }).catch(() => 0n),
        ]);

        newlyDiscovered++;
        tokenMap.set(underlyingAddr, {
          contract_address: res.underlying,
          symbol: sym,
          name: name,
          decimals: Number(dec),
          total_supply: supply ? formatUnits(supply, Number(dec)) : '0',
          multiplier: 1,
          discoveredAt: new Date().toISOString(),
          source: 'spoke-reserve',
        });
        console.log(`[catalog-sync] Auto-discovered newly listed Aave reserve token: ${sym} (${res.underlying})`);
      }
    }
  } catch (err) {
    console.warn('[catalog-sync] Onchain reserve scan notice:', err);
  }

  const allTokens = Array.from(tokenMap.values());
  const finalCount = allTokens.length;

  const snapshot: StockCatalogSnapshot = {
    count: finalCount,
    fetchedAt: new Date().toISOString(),
    tokens: allTokens,
  };

  await atomicWriteJson(CATALOG_CACHE_PATH, snapshot);
  if (newlyDiscovered > 0 || !existingCatalog) {
    await atomicWriteJson(CATALOG_DATA_PATH, snapshot).catch(() => {});
  }

  if (newlyDiscovered > 0) {
    console.log(
      `[catalog-sync] SUCCESS: Discovered +${newlyDiscovered} new stock token(s)! Universe grew from ${initialCount} to ${finalCount}.`
    );
  } else {
    console.log(`[catalog-sync] Universe steady at ${finalCount} tokenized stocks (0 newly minted).`);
  }

  return { totalCount: finalCount, newlyDiscovered };
}

export async function syncIndexer(client: BasePublicClient) {
  const latestBlock = await client.getBlockNumber();
  const blockObj = await client.getBlock({ blockNumber: latestBlock });
  const nowSec = Number(blockObj.timestamp);

  const [spokeOracle, isGiverActive, isTakerActive, reserveCount] = await Promise.all([
    client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'ORACLE' }),
    client.readContract({
      address: ADDRESSES.MAG7_SPOKE,
      abi: SPOKE_ABI,
      functionName: 'isPositionManagerActive',
      args: [ADDRESSES.GIVER_POSITION_MANAGER],
    }),
    client.readContract({
      address: ADDRESSES.MAG7_SPOKE,
      abi: SPOKE_ABI,
      functionName: 'isPositionManagerActive',
      args: [ADDRESSES.TAKER_POSITION_MANAGER],
    }),
    client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserveCount' }),
  ]);

  const feedMap = new Map<number, (typeof EQUITY_FEEDS)[number]>(
    EQUITY_FEEDS.map((f) => [f.reserveId, f])
  );
  const reserves: ReserveSnapshot[] = [];

  for (let i = 0n; i < reserveCount; i++) {
    const idNum = Number(i);
    const meta = feedMap.get(idNum);
    const [res, cfg, suppliedAssets, totalDebt, oracleRaw] = await Promise.all([
      client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserve', args: [i] }),
      client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserveConfig', args: [i] }),
      client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserveSuppliedAssets', args: [i] }).catch(() => 0n),
      client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserveTotalDebt', args: [i] }).catch(() => 0n),
      client.readContract({ address: spokeOracle, abi: ORACLE_ABI, functionName: 'getReservePrice', args: [i] }).catch(() => null),
    ]);

    const dyn = await client
      .readContract({
        address: ADDRESSES.MAG7_SPOKE,
        abi: SPOKE_ABI,
        functionName: 'getDynamicReserveConfig',
        args: [i, res.dynamicConfigKey],
      })
      .catch(() => null);

    let symbol = idNum === 7 ? 'USDC' : meta?.symbol || `RES-${idNum}`;
    if (!meta && idNum !== 7) {
      symbol = await client
        .readContract({ address: res.underlying, abi: B20_ABI, functionName: 'symbol' })
        .catch(() => symbol);
    }

    let chainlinkUpdatedAt: number | null = null;
    if (meta?.feed) {
      const round = await client
        .readContract({ address: meta.feed, abi: FEED_ABI, functionName: 'latestRoundData' })
        .catch(() => null);
      if (round) chainlinkUpdatedAt = Number(round[3]);
    }

    let uiMultiplier: string | null = null;
    let newUIMultiplier: string | null = null;
    let effectiveAt: number | null = null;
    if (idNum !== 7) {
      const [u1, u2, eff] = await Promise.all([
        client.readContract({ address: res.underlying, abi: B20_ABI, functionName: 'uiMultiplier' }).catch(() => null),
        client.readContract({ address: res.underlying, abi: B20_ABI, functionName: 'newUIMultiplier' }).catch(() => null),
        client.readContract({ address: res.underlying, abi: B20_ABI, functionName: 'effectiveAt' }).catch(() => null),
      ]);
      uiMultiplier = u1 != null ? u1.toString() : null;
      newUIMultiplier = u2 != null ? u2.toString() : null;
      effectiveAt = eff != null ? Number(eff) : null;
    }

    reserves.push({
      reserveId: idNum,
      symbol,
      underlying: res.underlying,
      decimals: Number(res.decimals),
      collateralFactorBps: dyn ? Number(dyn.collateralFactor) : 0,
      maxLiqBonusBps: dyn ? Number(dyn.maxLiquidationBonus) : 0,
      paused: Boolean(cfg.paused),
      frozen: Boolean(cfg.frozen),
      borrowable: Boolean(cfg.borrowable),
      oraclePriceUsd: oracleRaw != null ? Number(formatUnits(oracleRaw, 8)) : null,
      oracleSource: meta?.feed || ADDRESSES.USDC,
      chainlinkUpdatedAt,
      chainlinkAgeSec: chainlinkUpdatedAt != null ? Math.max(0, nowSec - chainlinkUpdatedAt) : null,
      suppliedFormatted: formatUnits(suppliedAssets, Number(res.decimals)),
      totalDebtFormatted: formatUnits(totalDebt, Number(res.decimals)),
      uiMultiplier,
      newUIMultiplier,
      effectiveAt,
    });
  }

  // Incremental candidate scan (only recent delta since lastIndexedBlock)
  const candidates = (await seedCandidatesIfMissing()) || {
    lastIndexedBlock: String(latestBlock > 50_000n ? latestBlock - 50_000n : MAG7_SPOKE_DEPLOY_BLOCK),
    addresses: [],
  };
  const addrSet = new Set<string>(candidates.addresses);
  const scanFrom = BigInt(candidates.lastIndexedBlock) + 1n;
  // Cap catch-up window to 40,000 blocks per tick so public RPCs never choke
  const effectiveFrom = latestBlock > scanFrom && latestBlock - scanFrom > 40_000n ? latestBlock - 40_000n : scanFrom;

  if (effectiveFrom <= latestBlock) {
    const newLogs = await fetchLogsChunked(client, ADDRESSES.MAG7_SPOKE, effectiveFrom, latestBlock).catch(() => []);
    for (const log of newLogs) {
      for (const topic of log.topics) {
        const a = extractAddressFromTopic(topic);
        if (a) addrSet.add(a);
      }
    }
  }

  const candidateList = Array.from(addrSet);
  await atomicWriteJson(PRIVATE_CANDIDATES_PATH, {
    lastIndexedBlock: latestBlock.toString(),
    addresses: candidateList,
  });

  // Evaluate anonymized HF distribution across active tracked borrowers (fallback to Gate 1 baseline if local node skipped full history)
  const hfs: number[] = [];
  let activeBorrowers = 0;
  let singleUsdcBorrowCount = 0;
  let multiBorrowCount = 0;
  let giverAuthorizedActiveCount = 0;
  let totalUsdcDebt = 0;

  const hfHistogram = {
    lt_1_05: 0,
    b_1_05_1_15: 0,
    b_1_15_1_30: 0,
    b_1_30_1_50: 0,
    gt_1_50: 0,
  };

  const skippedHistoryGap = candidates.addresses.length === 0 && effectiveFrom > scanFrom;

  if (candidateList.length > 0 && !skippedHistoryGap) {
    for (let i = 0; i < candidateList.length; i += 25) {
      const slice = candidateList.slice(i, i + 25) as Address[];
      const batchRes = await Promise.all(
        slice.map(async (user) => {
          const [acct, usdcDebt, giverOk] = await Promise.all([
            client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getUserAccountData', args: [user] }).catch(() => null),
            client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getUserTotalDebt', args: [USDC_RESERVE_ID, user] }).catch(() => 0n),
            client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'isPositionManager', args: [user, ADDRESSES.GIVER_POSITION_MANAGER] }).catch(() => false),
          ]);
          return { acct, usdcDebt, giverOk };
        })
      );

      for (const row of batchRes) {
        if (!row.acct || row.acct.borrowCount === 0n) continue;
        activeBorrowers++;
        if (row.acct.borrowCount === 1n && row.usdcDebt > 0n) singleUsdcBorrowCount++;
        else multiBorrowCount++;
        if (row.giverOk) giverAuthorizedActiveCount++;
        totalUsdcDebt += Number(formatUnits(row.usdcDebt, 6));

        const hf = Number(formatUnits(row.acct.healthFactor, 18));
        if (Number.isFinite(hf) && hf < 1e9) {
          hfs.push(hf);
          if (hf < 1.05) hfHistogram.lt_1_05++;
          else if (hf < 1.15) hfHistogram.b_1_05_1_15++;
          else if (hf < 1.3) hfHistogram.b_1_15_1_30++;
          else if (hf < 1.5) hfHistogram.b_1_30_1_50++;
          else hfHistogram.gt_1_50++;
        }
      }
    }
  } else {
    // Seed anonymized histogram directly from empirical Gate 1 artifact when scanning only recent delta
    const g1 = await readJsonOrNull<{
      borrowerTelemetryAnonymized?: IndexerSnapshot['borrowerTelemetryAnonymized'];
    }>(resolve(ROOT_DIR, 'data', 'gate1-spoke-probe.json'));
    if (g1?.borrowerTelemetryAnonymized) {
      const b = g1.borrowerTelemetryAnonymized;
      activeBorrowers = b.activeBorrowers;
      singleUsdcBorrowCount = b.singleUsdcBorrowCount;
      multiBorrowCount = b.multiBorrowCount;
      giverAuthorizedActiveCount = b.giverAuthorizedActiveCount;
      totalUsdcDebt = b.totalUsdcDebt;
      Object.assign(hfHistogram, b.hfHistogram);
      if (b.minHf != null && b.medianHf != null && b.maxHf != null) {
        hfs.push(b.minHf, b.medianHf, b.maxHf);
      }
    }
  }

  hfs.sort((a, b) => a - b);

  const catalog =
    (await readJsonOrNull<StockCatalogSnapshot>(CATALOG_CACHE_PATH)) ||
    (await readJsonOrNull<StockCatalogSnapshot>(CATALOG_DATA_PATH));

  const snapshot: IndexerSnapshot = {
    updatedAt: new Date().toISOString(),
    chainId: 8453,
    lastIndexedBlock: latestBlock.toString(),
    blockTimestamp: nowSec,
    spokeOracle,
    isGiverActive: Boolean(isGiverActive),
    isTakerActive: Boolean(isTakerActive),
    usdcReserveId: Number(USDC_RESERVE_ID),
    reserves,
    catalogCount: catalog?.count,
    lastCatalogSyncAt: catalog?.fetchedAt,
    borrowerTelemetryAnonymized: {
      activeBorrowers,
      singleUsdcBorrowCount,
      multiBorrowCount,
      giverAuthorizedActiveCount,
      totalUsdcDebt: Number(totalUsdcDebt.toFixed(2)),
      minHf: hfs.length > 0 ? hfs[0] : null,
      medianHf: computeMedian(hfs),
      maxHf: hfs.length > 0 ? hfs[hfs.length - 1] : null,
      hfHistogram,
    },
  };

  await atomicWriteJson(INDEXER_CACHE_PATH, snapshot);
  console.log(
    `[indexer] block=${latestBlock} reserves=${reserves.length} borrowers=${activeBorrowers} giverAuth=${giverAuthorizedActiveCount}`
  );
}

export async function collectSpreadSnapshot(client: BasePublicClient) {
  const now = new Date();
  const unixSec = Math.floor(now.getTime() / 1000);
  const { marketSession, chainlinkFreezeLikely } = classifyMarketSession(now);

  const items: SpreadRow[] = await Promise.all(
    EQUITY_FEEDS.map(async (f) => {
      const [round, dex, offchainQuoteUsd] = await Promise.all([
        client.readContract({ address: f.feed, abi: FEED_ABI, functionName: 'latestRoundData' }).catch(() => null),
        fetchBestBaseDexPair(f.token),
        f.yahooTicker ? fetchYahooSpotPrice(f.yahooTicker) : Promise.resolve(null),
      ]);

      const chainlinkPriceUsd = round ? Number(formatUnits(round[1], 8)) : null;
      const chainlinkUpdatedAt = round ? Number(round[3]) : null;
      const chainlinkAgeSec = chainlinkUpdatedAt != null ? Math.max(0, unixSec - chainlinkUpdatedAt) : null;

      const offchainVsChainlinkPct =
        chainlinkPriceUsd && offchainQuoteUsd
          ? Number((((offchainQuoteUsd - chainlinkPriceUsd) / chainlinkPriceUsd) * 100).toFixed(4))
          : null;

      const dexVsChainlinkPct =
        chainlinkPriceUsd && dex.priceUsd
          ? Number((((dex.priceUsd - chainlinkPriceUsd) / chainlinkPriceUsd) * 100).toFixed(4))
          : null;

      return {
        symbol: f.symbol,
        yahooTicker: f.yahooTicker,
        chainlinkPriceUsd,
        chainlinkUpdatedAt,
        chainlinkAgeSec,
        dexPriceUsd: dex.priceUsd,
        dexId: dex.dexId,
        dexLiquidityUsd: dex.liquidityUsd,
        offchainQuoteUsd,
        offchainVsChainlinkPct,
        dexVsChainlinkPct,
      };
    })
  );

  const existing = (await readJsonOrNull<SpreadsCache>(SPREADS_CACHE_PATH)) || {
    updatedAt: now.toISOString(),
    snapshots: [],
  };

  const entry: SpreadSnapshotEntry = {
    timestamp: now.toISOString(),
    unixSec,
    marketSession,
    chainlinkFreezeLikely,
    items,
  };

  // Deduplicate if within 30 minutes of last sample, and never append completely empty outage rows
  const hasAnyObservation = items.some(
    (row) => row.dexVsChainlinkPct !== null || row.offchainVsChainlinkPct !== null
  );
  if (!hasAnyObservation) {
    console.warn('[spreads] All feed/DEX reads returned null; skipping snapshot append to avoid corrupting history.');
    return;
  }
  const last = existing.snapshots[existing.snapshots.length - 1];
  const shouldAppend = !last || unixSec - last.unixSec >= 1800;
  const snapshots = shouldAppend ? [...existing.snapshots.slice(-720), entry] : existing.snapshots;

  await atomicWriteJson(SPREADS_CACHE_PATH, {
    updatedAt: now.toISOString(),
    snapshots,
  });

  console.log(`[spreads] session=${marketSession} freezeLikely=${chainlinkFreezeLikely} totalSamples=${snapshots.length}`);
}

export async function runKeeperTick(
  publicClient: BasePublicClient,
  envMap: Record<string, string>
) {
  const guardAddrRaw = getEnv(envMap, 'SHADOW_GUARD_ADDRESS') || getEnv(envMap, 'NEXT_PUBLIC_SHADOW_GUARD_ADDRESS');
  const guardAddr = guardAddrRaw ? getAddress(guardAddrRaw) : null;

  const existing: KeeperState = (await readJsonOrNull<KeeperState>(KEEPER_CACHE_PATH)) || {
    updatedAt: new Date().toISOString(),
    guardAddress: guardAddr,
    lastGuardScannedBlock: '0',
    subscribers: [],
    recentExecutions: [],
  };

  if (!guardAddr) {
    await atomicWriteJson(KEEPER_CACHE_PATH, {
      ...existing,
      updatedAt: new Date().toISOString(),
      guardAddress: null,
    });
    console.log('[keeper] SHADOW_GUARD_ADDRESS not set yet (telemetry/spreads active; waiting for deploy).');
    return;
  }

  const latestBlock = await publicClient.getBlockNumber();
  const deployBlockRaw = getEnv(envMap, 'GUARD_DEPLOY_BLOCK');
  const minStart = deployBlockRaw ? BigInt(deployBlockRaw) : latestBlock > 20_000n ? latestBlock - 20_000n : 0n;
  const fromBlock = existing.lastGuardScannedBlock !== '0' ? BigInt(existing.lastGuardScannedBlock) + 1n : minStart;

  const subsSet = new Set<string>(existing.subscribers);
  if (fromBlock <= latestBlock) {
    const guardLogs = await fetchLogsChunked(publicClient, guardAddr, fromBlock, latestBlock).catch(() => []);
    for (const l of guardLogs) {
      const maybeBorrower = extractAddressFromTopic(l.topics[1]);
      if (maybeBorrower) subsSet.add(maybeBorrower);
    }
  }

  const subscribers = Array.from(subsSet);
  const builderCode = getEnv(envMap, 'NEXT_PUBLIC_BASE_BUILDER_CODE');
  const dataSuffix = builderCode ? (Attribution.toDataSuffix({ codes: [builderCode] }) as Hex) : undefined;
  const keeperKey = getEnv(envMap, 'KEEPER_PRIVATE_KEY');
  const maxPriorityFeeGwei = getEnv(envMap, 'MAX_PRIORITY_FEE_GWEI') || '0.25';

  const recentExecutions: KeeperExecutionRecord[] = [...existing.recentExecutions];

  for (const borrower of subscribers) {
    const preview = await publicClient
      .readContract({
        address: guardAddr,
        abi: SHADOW_GUARD_ABI,
        functionName: 'previewRepay',
        args: [borrower as Address],
      })
      .catch(() => null);

    if (!preview) continue;
    const [executable, reasonCode, , executableUsdc, currentHf, projectedHf] = preview;
    if (!executable) {
      console.log(`[keeper] borrower=${borrower} skip reason=${reasonCode}`);
      continue;
    }

    const usdcFmt = formatUnits(executableUsdc, 6);
    const hfBeforeFmt = Number(formatUnits(currentHf, 18)).toFixed(4);
    const hfProjFmt = projectedHf > 10n ** 22n ? 'MAX' : Number(formatUnits(projectedHf, 18)).toFixed(4);

    if (!keeperKey) {
      recentExecutions.unshift({
        timestamp: new Date().toISOString(),
        borrower,
        txHash: null,
        status: 'DRY_RUN_READY',
        executableUsdc: usdcFmt,
        hfBefore: hfBeforeFmt,
        projectedHf: hfProjFmt,
        builderCodeAttached: Boolean(dataSuffix),
        detail: 'Executable via previewRepay(); KEEPER_PRIVATE_KEY not configured.',
      });
      continue;
    }

    try {
      const account = privateKeyToAccount((keeperKey.startsWith('0x') ? keeperKey : `0x${keeperKey}`) as Hex);
      const priorityFee = await publicClient.estimateMaxPriorityFeePerGas().catch(() => parseGwei('0.01'));
      const cap = parseGwei(maxPriorityFeeGwei);
      if (priorityFee > cap) {
        recentExecutions.unshift({
          timestamp: new Date().toISOString(),
          borrower,
          txHash: null,
          status: 'SKIPPED_GAS_CAP',
          executableUsdc: usdcFmt,
          hfBefore: hfBeforeFmt,
          projectedHf: hfProjFmt,
          builderCodeAttached: Boolean(dataSuffix),
          detail: `Priority fee ${priorityFee} wei > cap ${cap} wei`,
        });
        continue;
      }

      // Simulate first to never burn gas on reverted executeRepay
      await publicClient.simulateContract({
        account,
        address: guardAddr,
        abi: SHADOW_GUARD_ABI,
        functionName: 'executeRepay',
        args: [borrower as Address],
      });

      const calldata = encodeFunctionData({
        abi: SHADOW_GUARD_ABI,
        functionName: 'executeRepay',
        args: [borrower as Address],
      });
      const fullData = dataSuffix ? (`${calldata}${dataSuffix.slice(2)}` as Hex) : calldata;

      const walletClient = createWalletClient({
        account,
        chain: base,
        transport: http(getEnv(envMap, 'BASE_RPC_URL') || 'https://mainnet.base.org'),
      });

      const txHash = await walletClient.sendTransaction({
        to: guardAddr,
        data: fullData,
        maxPriorityFeePerGas: priorityFee,
      });

      recentExecutions.unshift({
        timestamp: new Date().toISOString(),
        borrower,
        txHash,
        status: 'EXECUTED',
        executableUsdc: usdcFmt,
        hfBefore: hfBeforeFmt,
        projectedHf: hfProjFmt,
        builderCodeAttached: Boolean(dataSuffix),
        detail: `Broadcast executeRepay tx ${txHash}`,
      });
      console.log(`[keeper] EXECUTED borrower=${borrower} amount=${usdcFmt} USDC tx=${txHash}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      recentExecutions.unshift({
        timestamp: new Date().toISOString(),
        borrower,
        txHash: null,
        status: 'ERROR',
        executableUsdc: usdcFmt,
        hfBefore: hfBeforeFmt,
        projectedHf: hfProjFmt,
        builderCodeAttached: Boolean(dataSuffix),
        detail: msg.slice(0, 240),
      });
    }
  }

  await atomicWriteJson(KEEPER_CACHE_PATH, {
    updatedAt: new Date().toISOString(),
    guardAddress: guardAddr,
    lastGuardScannedBlock: latestBlock.toString(),
    subscribers,
    recentExecutions: recentExecutions.slice(0, 50),
  });
}

async function main() {
  const envMap = loadEnvMap();
  const rpcUrl = getEnv(envMap, 'BASE_RPC_URL') || 'https://mainnet.base.org';
  const publicClient = createBasePublicClient(rpcUrl);

  const once = process.argv.includes('--once');
  const catalogOnly = process.argv.includes('--catalog-sync');
  console.log(`=== ShadowGuard Worker Starting (mode=${catalogOnly ? 'catalog-sync' : once ? 'once' : 'daemon'}) ===`);

  if (catalogOnly) {
    await syncStockCatalog(publicClient, envMap);
    return;
  }

  // Initial startup sync across catalog, indexer, spreads, and keeper (isolated so one failure doesn't block others)
  try {
    await syncStockCatalog(publicClient, envMap);
  } catch (err) {
    console.warn('[catalog-sync] Startup pass failed:', err instanceof Error ? err.message : err);
  }
  try {
    await syncIndexer(publicClient);
  } catch (err) {
    console.warn('[indexer] Startup pass failed:', err instanceof Error ? err.message : err);
  }
  try {
    await collectSpreadSnapshot(publicClient);
  } catch (err) {
    console.warn('[spreads] Startup pass failed:', err instanceof Error ? err.message : err);
  }
  try {
    await runKeeperTick(publicClient, envMap);
  } catch (err) {
    console.warn('[keeper] Startup pass failed:', err instanceof Error ? err.message : err);
  }

  if (once) return;

  const keeperIntervalMs = Number(getEnv(envMap, 'POLL_INTERVAL_MS') || 60_000);
  const spreadIntervalMs = Number(getEnv(envMap, 'SPREAD_INTERVAL_MS') || 3_600_000);
  const catalogIntervalMs = Number(getEnv(envMap, 'CATALOG_SYNC_INTERVAL_MS') || 3_600_000); // 60 minutes automated discovery

  // 1-minute keeper and debt telemetry loop
  setInterval(() => {
    void (async () => {
      try {
        await syncIndexer(publicClient);
        await runKeeperTick(publicClient, envMap);
      } catch (err) {
        console.error('[worker tick error]', err);
      }
    })();
  }, keeperIntervalMs);

  // 60-minute 24/7 vs 24/5 spread snapshot loop
  setInterval(() => {
    void (async () => {
      try {
        await collectSpreadSnapshot(publicClient);
      } catch (err) {
        console.error('[spread collector error]', err);
      }
    })();
  }, spreadIntervalMs);

  // 60-minute automated token mint discovery loop (Coinbase API + onchain Aave V4 Spoke)
  setInterval(() => {
    void (async () => {
      try {
        await syncStockCatalog(publicClient, envMap);
      } catch (err) {
        console.error('[catalog sync error]', err);
      }
    })();
  }, catalogIntervalMs);
}

void main();
