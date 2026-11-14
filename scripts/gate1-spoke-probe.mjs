import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPublicClient, formatUnits, getAddress, http, parseAbi } from 'viem';
import { base } from 'viem/chains';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '..');
const DATA_DIR = resolve(ROOT_DIR, 'data');

function loadEnvRpc() {
  if (process.env.BASE_RPC_URL) return process.env.BASE_RPC_URL;
  const envPath = resolve(ROOT_DIR, '.env');
  if (existsSync(envPath)) {
    const raw = readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^\s*BASE_RPC_URL\s*=\s*(.+)\s*$/);
      if (m && m[1]) return m[1].trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return 'https://mainnet.base.org';
}

const ADDRESSES = {
  ACCESS_MANAGER: '0x4010C94698EDE9d895814502B6EB122D764a1Cc6',
  EQUITIES_HUB: '0xa4d5947Eb727A052bae69C593FfC84247EC9864E',
  MAG7_SPOKE: '0x17905Db0e4A3514467539956c084180616AE7B8D',
  EQUITIES_USDC_TOKENIZATION_SPOKE: '0x7081CE7EB1282c53CF38EA9B622f6269cb8FeFDc',
  MAG7_SPOKE_ORACLE: '0xaBaf048fD7675Ea34a84332371ffd5D55E322A47',
  GIVER_POSITION_MANAGER: '0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08',
  TAKER_POSITION_MANAGER: '0x8481204E528735aF2F3391AD98f36E757A56D695',
  SIGNATURE_GATEWAY: '0x5d488d3EAAa86DDb6D4f834FC34938054eC505A7',
  USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  B20_REGISTRY: '0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD',
};

const FEEDS = [
  { symbol: 'USDC', token: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', feed: '0xC7d0f8dCC1F860ca752054c59Ea82Ba2A5AaB50c' },
  { symbol: 'AAPLc', token: '0xb200000000000000000000C2e324d24d7eEcd1fb', feed: '0x787f13dEa48Db0897CbCDD985de77809D837F988' },
  { symbol: 'AMZNc', token: '0xb200000000000000000000d9192b6B456483C2E8', feed: '0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295' },
  { symbol: 'GOOGLc', token: '0xb2000000000000000000002D0BA3164cc74f58B7', feed: '0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2' },
  { symbol: 'METAc', token: '0xb2000000000000000000008bC8786B856E61707C', feed: '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D' },
  { symbol: 'MSFTc', token: '0xB200000000000000000000Ab99cFa739E253872B', feed: '0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c' },
  { symbol: 'NVDAc', token: '0xb20000000000000000000078ee7ce2fE4908108C', feed: '0x04689a41629776563E6822F76f2e57D148d28513' },
  { symbol: 'TSLAc', token: '0xb2000000000000000000001e800a7f5189430cD0', feed: '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4' },
  { symbol: 'SPCXc', token: '0xb2000000000000000000007b9fcbd005511aCBd5', feed: '0x6A634B235903C4ad6376892180d6fF8612e3Fa68' },
];

const SPOKE_ABI = parseAbi([
  'function getReserveCount() view returns (uint256)',
  'function getReserve(uint256 reserveId) view returns ((address underlying, address hub, uint16 assetId, uint8 decimals, uint24 collateralRisk, uint8 flags, uint32 dynamicConfigKey))',
  'function getReserveConfig(uint256 reserveId) view returns ((uint24 collateralRisk, bool paused, bool frozen, bool borrowable, bool receiveSharesEnabled))',
  'function getDynamicReserveConfig(uint256 reserveId, uint32 dynamicConfigKey) view returns ((uint16 collateralFactor, uint16 maxLiquidationBonus, uint16 liquidationFee))',
  'function ORACLE() view returns (address)',
  'function isPositionManagerActive(address positionManager) view returns (bool)',
  'function isPositionManager(address user, address positionManager) view returns (bool)',
  'function getUserAccountData(address user) view returns ((uint256 riskPremium, uint256 avgCollateralFactor, uint256 healthFactor, uint256 totalCollateralValue, uint256 totalDebtValueRay, uint256 activeCollateralCount, uint256 borrowCount))',
  'function getUserTotalDebt(uint256 reserveId, address user) view returns (uint256)',
  'function getReserveSuppliedAssets(uint256 reserveId) view returns (uint256)',
  'function getReserveTotalDebt(uint256 reserveId) view returns (uint256)',
]);

const ORACLE_ABI = parseAbi([
  'function getReservePrice(uint256 reserveId) view returns (uint256)',
  'function getReserveSource(uint256 reserveId) view returns (address)',
  'function decimals() view returns (uint8)',
]);

const FEED_ABI = parseAbi([
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() view returns (uint8)',
  'function description() view returns (string)',
]);

const ERC20_ABI = parseAbi([
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
]);

async function findDeployBlock(client, address, latestBlock) {
  let lo = 25_000_000n; // Base blocks well before 2026 Aave V4 deploy
  const codeAtLo = await client.getCode({ address, blockNumber: lo }).catch(() => '0x');
  if (codeAtLo && codeAtLo !== '0x') {
    lo = 0n;
  }
  let hi = latestBlock;
  while (lo < hi) {
    const mid = (lo + hi) / 2n;
    const code = await client.getCode({ address, blockNumber: mid });
    if (code && code !== '0x') {
      hi = mid;
    } else {
      lo = mid + 1n;
    }
  }
  return lo;
}

async function fetchLogsBlockscout(address) {
  const logs = [];
  let nextParams = null;
  let pages = 0;
  while (pages < 100) {
    pages++;
    const qs = nextParams ? '?' + new URLSearchParams(Object.entries(nextParams).map(([k, v]) => [k, String(v)])).toString() : '';
    const url = `https://base.blockscout.com/api/v2/addresses/${address}/logs${qs}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Blockscout HTTP ${res.status}`);
    const data = await res.json();
    const items = data.items || [];
    for (const item of items) {
      if (Array.isArray(item.topics)) {
        logs.push({ topics: item.topics.filter(Boolean) });
      }
    }
    if (!data.next_page_params) break;
    nextParams = data.next_page_params;
  }
  return logs;
}

async function fetchLogsChunked(client, address, fromBlock, toBlock) {
  const ranges = [];
  const step = 45_000n;
  for (let start = fromBlock; start <= toBlock; start += step + 1n) {
    const end = start + step > toBlock ? toBlock : start + step;
    ranges.push([start, end]);
  }

  const logs = [];
  const concurrency = 6;
  for (let i = 0; i < ranges.length; i += concurrency) {
    const batchRanges = ranges.slice(i, i + concurrency);
    const results = await Promise.all(
      batchRanges.map(async ([s, e]) => {
        try {
          return await client.getLogs({ address, fromBlock: s, toBlock: e });
        } catch {
          // Fallback split into 9,000-block subchunks if a range hits payload/rate limit
          const subLogs = [];
          for (let cur = s; cur <= e; cur += 9_000n) {
            const subEnd = cur + 8_999n > e ? e : cur + 8_999n;
            const b = await client.getLogs({ address, fromBlock: cur, toBlock: subEnd });
            subLogs.push(...b);
          }
          return subLogs;
        }
      })
    );
    for (const r of results) logs.push(...r);
    if ((i + concurrency) % 24 === 0 || i + concurrency >= ranges.length) {
      console.log(`  scanned ${Math.min(i + concurrency, ranges.length)}/${ranges.length} chunks (${logs.length} logs)...`);
    }
  }
  return logs;
}

function extractAddressFromTopic(topic) {
  if (!topic || topic.length !== 66) return null;
  if (!topic.startsWith('0x000000000000000000000000')) return null;
  const addr = '0x' + topic.slice(26);
  if (addr === '0x0000000000000000000000000000000000000000') return null;
  try {
    return getAddress(addr);
  } catch {
    return null;
  }
}

async function main() {
  await mkdir(DATA_DIR, { recursive: true });
  const rpcUrl = loadEnvRpc();
  const maskedRpc = rpcUrl.replace(/(\/v2\/|\/)[^/]{12,}$/, '$1***');
  console.log(`\n=== GATE 1: MAG7_SPOKE ONCHAIN PROBE (Base 8453) ===`);
  console.log(`RPC: ${maskedRpc}`);

  const client = createPublicClient({
    chain: base,
    transport: http(rpcUrl, { retryCount: 3, timeout: 20_000 }),
  });

  const latestBlock = await client.getBlockNumber();
  const latestBlockObj = await client.getBlock({ blockNumber: latestBlock });
  const nowSec = Number(latestBlockObj.timestamp);
  console.log(`Latest Block: ${latestBlock} (ts: ${new Date(nowSec * 1000).toISOString()})`);

  // 1. Spoke Oracle & Position Managers
  const [spokeOracle, giverActive, takerActive, reserveCount] = await Promise.all([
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

  console.log(`SPOKE.ORACLE()               : ${spokeOracle} (expected ${ADDRESSES.MAG7_SPOKE_ORACLE})`);
  console.log(`isPositionManagerActive(GIVER): ${giverActive}`);
  console.log(`isPositionManagerActive(TAKER): ${takerActive}`);
  console.log(`getReserveCount()             : ${reserveCount}`);

  // 2. Enumerate Reserves
  const reserves = [];
  let usdcReserveId = null;
  for (let i = 0n; i < reserveCount; i++) {
    const [res, cfg] = await Promise.all([
      client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserve', args: [i] }),
      client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserveConfig', args: [i] }),
    ]);
    let symbol = 'UNKNOWN';
    try {
      symbol = await client.readContract({ address: res.underlying, abi: ERC20_ABI, functionName: 'symbol' });
    } catch {}
    let dyn = null;
    try {
      dyn = await client.readContract({
        address: ADDRESSES.MAG7_SPOKE,
        abi: SPOKE_ABI,
        functionName: 'getDynamicReserveConfig',
        args: [i, res.dynamicConfigKey],
      });
    } catch {}
    let oraclePrice = null;
    let oracleSource = null;
    try {
      oraclePrice = await client.readContract({ address: spokeOracle, abi: ORACLE_ABI, functionName: 'getReservePrice', args: [i] });
    } catch {}
    try {
      oracleSource = await client.readContract({ address: spokeOracle, abi: ORACLE_ABI, functionName: 'getReserveSource', args: [i] });
    } catch {}
    let suppliedAssets = null;
    let totalDebt = null;
    try {
      suppliedAssets = await client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserveSuppliedAssets', args: [i] });
    } catch {}
    try {
      totalDebt = await client.readContract({ address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getReserveTotalDebt', args: [i] });
    } catch {}

    if (res.underlying.toLowerCase() === ADDRESSES.USDC.toLowerCase()) {
      usdcReserveId = Number(i);
    }

    const row = {
      reserveId: Number(i),
      symbol,
      underlying: res.underlying,
      hub: res.hub,
      assetId: Number(res.assetId),
      decimals: Number(res.decimals),
      dynamicConfigKey: Number(res.dynamicConfigKey),
      collateralFactorBps: dyn ? Number(dyn.collateralFactor) : null,
      maxLiqBonusBps: dyn ? Number(dyn.maxLiquidationBonus) : null,
      paused: cfg.paused,
      frozen: cfg.frozen,
      borrowable: cfg.borrowable,
      receiveSharesEnabled: cfg.receiveSharesEnabled,
      oraclePrice8Dec: oraclePrice != null ? formatUnits(oraclePrice, 8) : null,
      oracleSource,
      suppliedFormatted: suppliedAssets != null ? formatUnits(suppliedAssets, Number(res.decimals)) : null,
      totalDebtFormatted: totalDebt != null ? formatUnits(totalDebt, Number(res.decimals)) : null,
    };
    reserves.push(row);
    console.log(
      `  [${row.reserveId}] ${symbol.padEnd(7)} dec=${row.decimals} CF=${row.collateralFactorBps ?? '?'}bps paused=${row.paused} frozen=${row.frozen} borrowable=${row.borrowable} price=$${row.oraclePrice8Dec ?? '?'} supplied=${row.suppliedFormatted ?? '?'} debt=${row.totalDebtFormatted ?? '?'}`
    );
  }

  // 3. Probe all 9 Chainlink Price Feeds
  console.log('\n--- Chainlink Feeds ---');
  const feedResults = [];
  for (const f of FEEDS) {
    try {
      const [roundData, dec, desc] = await Promise.all([
        client.readContract({ address: f.feed, abi: FEED_ABI, functionName: 'latestRoundData' }),
        client.readContract({ address: f.feed, abi: FEED_ABI, functionName: 'decimals' }),
        client.readContract({ address: f.feed, abi: FEED_ABI, functionName: 'description' }).catch(() => f.symbol),
      ]);
      const updatedAt = Number(roundData[3]);
      const ageSec = nowSec - updatedAt;
      const price = formatUnits(roundData[1], Number(dec));
      const item = {
        symbol: f.symbol,
        feed: f.feed,
        description: desc,
        decimals: Number(dec),
        price,
        updatedAt,
        updatedAtIso: new Date(updatedAt * 1000).toISOString(),
        ageSec,
      };
      feedResults.push(item);
      console.log(`  ${f.symbol.padEnd(7)} $${Number(price).toFixed(4).padStart(10)} | updated=${item.updatedAtIso} (age ${ageSec}s) | ${desc}`);
    } catch (err) {
      feedResults.push({ symbol: f.symbol, feed: f.feed, error: err.shortMessage || err.message });
      console.log(`  ${f.symbol.padEnd(7)} ERROR: ${err.shortMessage || err.message}`);
    }
  }

  // 4. Find MAG7_SPOKE deploy block and scan all logs for unique borrowers
  console.log('\n--- Scanning MAG7_SPOKE Logs for Borrowers & Health Factors ---');
  const deployBlock = await findDeployBlock(client, ADDRESSES.MAG7_SPOKE, latestBlock);
  const blockSpan = latestBlock - deployBlock;
  console.log(`MAG7_SPOKE deploy block: ${deployBlock} (scanning ${blockSpan} blocks to ${latestBlock})...`);

  let logs = [];
  let scanStatus = 'ok';
  const logClient = rpcUrl.includes('mainnet.base.org')
    ? createPublicClient({
        chain: base,
        transport: http('https://base-rpc.publicnode.com', { retryCount: 3, timeout: 25_000 }),
      })
    : client;

  try {
    logs = await fetchLogsChunked(logClient, ADDRESSES.MAG7_SPOKE, deployBlock, latestBlock);
    scanStatus = rpcUrl.includes('mainnet.base.org') ? 'publicnode_ok' : 'ok';
    console.log(`Fetched ${logs.length} total logs from MAG7_SPOKE.`);
  } catch (err) {
    scanStatus = `partial_error: ${err.message}`;
    console.warn(`[warn] Full log scan hit RPC limit: ${err.message}`);
  }

  const ignoreSet = new Set(Object.values(ADDRESSES).map((a) => a.toLowerCase()));
  for (const r of reserves) ignoreSet.add(r.underlying.toLowerCase());

  const candidateUsers = new Set();
  const topicCounts = {};
  for (const log of logs) {
    const t0 = log.topics?.[0] || 'none';
    topicCounts[t0] = (topicCounts[t0] || 0) + 1;
    for (let ti = 1; ti < (log.topics?.length || 0); ti++) {
      const addr = extractAddressFromTopic(log.topics[ti]);
      if (addr && !ignoreSet.has(addr.toLowerCase())) {
        candidateUsers.add(addr);
      }
    }
  }

  const candidates = [...candidateUsers];
  console.log(`Discovered ${candidates.length} candidate addresses from indexed event topics.`);

  const buckets = {
    lt_1_05: 0,
    b_1_05_1_15: 0,
    b_1_15_1_30: 0,
    b_1_30_1_50: 0,
    gt_1_50: 0,
  };
  let activeBorrowerCount = 0;
  let singleUsdcBorrowCount = 0;
  let multiBorrowCount = 0;
  let giverAuthorizedActiveCount = 0;
  let totalCollateralUsd = 0;
  let totalDebtUsd = 0;
  let totalUsdcDebt = 0;
  const activeHfs = [];

  // Query in batches of 50 via multicall
  for (let i = 0; i < candidates.length; i += 50) {
    const slice = candidates.slice(i, i + 50);
    const calls = slice.flatMap((user) => [
      { address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getUserAccountData', args: [user] },
      { address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'getUserTotalDebt', args: [BigInt(usdcReserveId ?? 0), user] },
      { address: ADDRESSES.MAG7_SPOKE, abi: SPOKE_ABI, functionName: 'isPositionManager', args: [user, ADDRESSES.GIVER_POSITION_MANAGER] },
    ]);
    const res = await client.multicall({ contracts: calls, allowFailure: true });

    for (let j = 0; j < slice.length; j++) {
      const uad = res[j * 3];
      const debtRes = res[j * 3 + 1];
      const giverRes = res[j * 3 + 2];

      if (uad.status !== 'success') continue;
      const d = uad.result;
      const borrowCount = Number(d.borrowCount);
      const debtRay = Number(formatUnits(d.totalDebtValueRay, 27));
      const collUsd = Number(formatUnits(d.totalCollateralValue, 8)); // verify decimals below
      const usdcDebt = debtRes.status === 'success' ? Number(formatUnits(debtRes.result, 6)) : 0;

      if (borrowCount > 0 || usdcDebt > 0) {
        activeBorrowerCount++;
        if (borrowCount === 1 && usdcDebt > 0) singleUsdcBorrowCount++;
        if (borrowCount > 1) multiBorrowCount++;
        if (giverRes.status === 'success' && giverRes.result === true) giverAuthorizedActiveCount++;

        const hf = Number(formatUnits(d.healthFactor, 18));
        activeHfs.push(hf);
        totalCollateralUsd += collUsd;
        totalDebtUsd += debtRay;
        totalUsdcDebt += usdcDebt;

        if (hf < 1.05) buckets.lt_1_05++;
        else if (hf < 1.15) buckets.b_1_05_1_15++;
        else if (hf < 1.30) buckets.b_1_15_1_30++;
        else if (hf < 1.50) buckets.b_1_30_1_50++;
        else buckets.gt_1_50++;
      }
    }
  }

  activeHfs.sort((a, b) => a - b);
  const summary = {
    generatedAt: new Date().toISOString(),
    chainId: 8453,
    latestBlock: Number(latestBlock),
    blockTimestampIso: new Date(nowSec * 1000).toISOString(),
    spokeOracle,
    expectedSpokeOracleMatch: spokeOracle.toLowerCase() === ADDRESSES.MAG7_SPOKE_ORACLE.toLowerCase(),
    isGiverActive: giverActive,
    isTakerActive: takerActive,
    usdcReserveId,
    reserveCount: Number(reserveCount),
    reserves,
    feeds: feedResults,
    logScan: {
      deployBlock: Number(deployBlock),
      scannedBlocks: Number(blockSpan),
      totalLogs: logs.length,
      scanStatus,
      candidateAddresses: candidates.length,
    },
    borrowerTelemetryAnonymized: {
      activeBorrowers: activeBorrowerCount,
      singleUsdcBorrowCount,
      multiBorrowCount,
      giverAuthorizedActiveCount,
      totalUsdcDebt,
      totalDebtValueRaySum: totalDebtUsd,
      totalCollateralValueSumRaw8Dec: totalCollateralUsd,
      minHf: activeHfs.length ? activeHfs[0] : null,
      medianHf: activeHfs.length ? activeHfs[Math.floor(activeHfs.length / 2)] : null,
      maxHf: activeHfs.length ? activeHfs[activeHfs.length - 1] : null,
      hfHistogram: buckets,
    },
  };

  await writeFile(resolve(DATA_DIR, 'gate1-spoke-probe.json'), JSON.stringify(summary, null, 2), 'utf8');

  console.log('\n--- Anonymized Borrower Summary ---');
  console.log(`Active Borrowers        : ${activeBorrowerCount} (single-USDC=${singleUsdcBorrowCount}, multi-debt=${multiBorrowCount})`);
  console.log(`GIVER Authorized Active : ${giverAuthorizedActiveCount}`);
  console.log(`Total USDC Debt         : $${totalUsdcDebt.toLocaleString('en-US', { maximumFractionDigits: 2 })}`);
  console.log(
    `HF Range                : min=${summary.borrowerTelemetryAnonymized.minHf?.toFixed(3) ?? 'n/a'} | median=${summary.borrowerTelemetryAnonymized.medianHf?.toFixed(3) ?? 'n/a'} | max=${summary.borrowerTelemetryAnonymized.maxHf?.toFixed(3) ?? 'n/a'}`
  );
  console.log(`HF Histogram            : <1.05=${buckets.lt_1_05} | 1.05-1.15=${buckets.b_1_05_1_15} | 1.15-1.30=${buckets.b_1_15_1_30} | 1.30-1.50=${buckets.b_1_30_1_50} | >1.50=${buckets.gt_1_50}`);
  console.log('\nSaved: data/gate1-spoke-probe.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
