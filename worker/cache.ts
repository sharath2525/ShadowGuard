import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = resolve(__dirname, '..');
export const CACHE_DIR = resolve(ROOT_DIR, '.cache');
export const DATA_DIR = resolve(ROOT_DIR, 'data');
export const INDEXER_CACHE_PATH = resolve(CACHE_DIR, 'indexer.json');
export const PRIVATE_CANDIDATES_PATH = resolve(CACHE_DIR, 'candidates-private.json');
export const SPREADS_CACHE_PATH = resolve(CACHE_DIR, 'spreads.json');
export const KEEPER_CACHE_PATH = resolve(CACHE_DIR, 'keeper-state.json');
export const CATALOG_CACHE_PATH = resolve(CACHE_DIR, 'b20-catalog.json');
export const CATALOG_DATA_PATH = resolve(DATA_DIR, 'coinbase-catalog-all.json');

export interface StockTokenItem {
  contract_address: string;
  symbol: string;
  name: string;
  decimals: number;
  icon_url?: string;
  isin?: string;
  multiplier?: number;
  description?: string;
  adgm_isin?: string;
  total_supply?: number | string;
  discoveredAt?: string;
  source?: 'coinbase-api' | 'onchain-registry' | 'spoke-reserve';
}

export interface StockCatalogSnapshot {
  count: number;
  fetchedAt: string;
  tokens: StockTokenItem[];
}

export interface ReserveSnapshot {
  reserveId: number;
  symbol: string;
  underlying: string;
  decimals: number;
  collateralFactorBps: number;
  maxLiqBonusBps: number;
  paused: boolean;
  frozen: boolean;
  borrowable: boolean;
  oraclePriceUsd: number | null;
  oracleSource: string;
  chainlinkUpdatedAt: number | null;
  chainlinkAgeSec: number | null;
  suppliedFormatted: string;
  totalDebtFormatted: string;
  uiMultiplier: string | null;
  newUIMultiplier: string | null;
  effectiveAt: number | null;
}

export interface IndexerSnapshot {
  updatedAt: string;
  chainId: number;
  lastIndexedBlock: string;
  blockTimestamp: number;
  spokeOracle: string;
  isGiverActive: boolean;
  isTakerActive: boolean;
  usdcReserveId: number;
  reserves: ReserveSnapshot[];
  borrowerTelemetryAnonymized: {
    activeBorrowers: number;
    singleUsdcBorrowCount: number;
    multiBorrowCount: number;
    giverAuthorizedActiveCount: number;
    totalUsdcDebt: number;
    minHf: number | null;
    medianHf: number | null;
    maxHf: number | null;
    hfHistogram: {
      lt_1_05: number;
      b_1_05_1_15: number;
      b_1_15_1_30: number;
      b_1_30_1_50: number;
      gt_1_50: number;
    };
  };
  catalogCount?: number;
  lastCatalogSyncAt?: string;
}

export interface SpreadRow {
  symbol: string;
  yahooTicker: string | null;
  chainlinkPriceUsd: number | null;
  chainlinkUpdatedAt: number | null;
  chainlinkAgeSec: number | null;
  dexPriceUsd: number | null;
  dexId: string | null;
  dexLiquidityUsd: number | null;
  offchainQuoteUsd: number | null;
  offchainVsChainlinkPct: number | null;
  dexVsChainlinkPct: number | null;
}

export interface SpreadSnapshotEntry {
  timestamp: string;
  unixSec: number;
  marketSession: 'REGULAR_NYSE' | 'EXTENDED_HOURS' | 'WEEKEND_CLOSED' | 'US_HOLIDAY_CLOSED';
  chainlinkFreezeLikely: boolean;
  items: SpreadRow[];
}

export interface SpreadsCache {
  updatedAt: string;
  snapshots: SpreadSnapshotEntry[];
}

export interface KeeperExecutionRecord {
  timestamp: string;
  borrower: string;
  txHash: string | null;
  status: 'EXECUTED' | 'DRY_RUN_READY' | 'SKIPPED_GAS_CAP' | 'ERROR';
  executableUsdc: string;
  hfBefore: string;
  projectedHf: string;
  builderCodeAttached: boolean;
  detail: string;
}

export interface KeeperState {
  updatedAt: string;
  guardAddress: string | null;
  lastGuardScannedBlock: string;
  subscribers: string[];
  recentExecutions: KeeperExecutionRecord[];
}

export function loadEnvMap(): Record<string, string> {
  const out: Record<string, string> = {};
  const envPath = resolve(ROOT_DIR, '.env');
  if (existsSync(envPath)) {
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      out[key] = val;
    }
  }
  return out;
}

export async function readJsonOrNull<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function atomicWriteJson(filePath: string, data: unknown): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await rename(tmpPath, filePath);
}
