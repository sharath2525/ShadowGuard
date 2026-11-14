import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPublicClient, formatUnits, http, parseAbi } from 'viem';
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

const MAG7_SPOKE = '0x17905Db0e4A3514467539956c084180616AE7B8D';
const GIVER = '0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08';
const TEST_EOA = '0x000000000000000000000000000000000000dEaD';

const B20_TOKENS = [
  { symbol: 'AAPLc', address: '0xb200000000000000000000C2e324d24d7eEcd1fb', feed: '0x787f13dEa48Db0897CbCDD985de77809D837F988' },
  { symbol: 'AMZNc', address: '0xb200000000000000000000d9192b6B456483C2E8', feed: '0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295' },
  { symbol: 'GOOGLc', address: '0xb2000000000000000000002D0BA3164cc74f58B7', feed: '0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2' },
  { symbol: 'METAc', address: '0xb2000000000000000000008bC8786B856E61707C', feed: '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D' },
  { symbol: 'MSFTc', address: '0xB200000000000000000000Ab99cFa739E253872B', feed: '0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c' },
  { symbol: 'NVDAc', address: '0xb20000000000000000000078ee7ce2fE4908108C', feed: '0x04689a41629776563E6822F76f2e57D148d28513' },
  { symbol: 'TSLAc', address: '0xb2000000000000000000001e800a7f5189430cD0', feed: '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4' },
  { symbol: 'SPCXc', address: '0xb2000000000000000000007b9fcbd005511aCBd5', feed: '0x6A634B235903C4ad6376892180d6fF8612e3Fa68' },
];

const B20_ABI = parseAbi([
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function uiMultiplier() view returns (uint256)',
  'function newUIMultiplier() view returns (uint256)',
  'function effectiveAt() view returns (uint256)',
  'function isAuthorized(address account) view returns (bool)',
]);

const FEED_ABI = parseAbi([
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() view returns (uint8)',
]);

async function fetchCoinbaseCatalog() {
  const items = [];
  let pageToken = '';
  do {
    const url = `https://api.coinbase.com/v1/tokenized-stocks?page_size=500${pageToken ? `&page_token=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Coinbase API HTTP ${res.status}`);
    const data = await res.json();
    const list = data.tokens || data.tokenized_stocks || data.items || data.data || [];
    items.push(...list);
    pageToken = data.next_page_token || '';
  } while (pageToken);
  return items;
}

async function fetchDexPairs(tokenAddress) {
  const url = `https://api.dexscreener.com/token-pairs/v1/base/${tokenAddress}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const pairs = await res.json();
  if (!Array.isArray(pairs)) return [];
  return pairs
    .filter((p) => p.chainId === 'base')
    .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))
    .slice(0, 3)
    .map((p) => ({
      dexId: p.dexId,
      pairAddress: p.pairAddress,
      quoteSymbol: p.quoteToken?.symbol,
      priceUsd: p.priceUsd ? Number(p.priceUsd) : null,
      liquidityUsd: p.liquidity?.usd ?? 0,
      volume24hUsd: p.volume?.h24 ?? 0,
    }));
}

async function main() {
  await mkdir(DATA_DIR, { recursive: true });
  const rpcUrl = loadEnvRpc();
  const client = createPublicClient({ chain: base, transport: http(rpcUrl, { retryCount: 3 }) });

  console.log('\n=== GATE 3: B20 ERC-8056, COINBASE API & DEX LIQUIDITY ===');

  const erc8056Results = [];
  for (const t of B20_TOKENS) {
    const [dec, supply, uiMult, newUiMult, effAt, authSpoke, authGiver, authTest, feedData, feedDec, dexPairs] =
      await Promise.all([
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'decimals' }).catch(() => 8),
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'totalSupply' }).catch(() => null),
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'uiMultiplier' }).catch(() => null),
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'newUIMultiplier' }).catch(() => null),
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'effectiveAt' }).catch(() => null),
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'isAuthorized', args: [MAG7_SPOKE] }).catch(() => null),
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'isAuthorized', args: [GIVER] }).catch(() => null),
        client.readContract({ address: t.address, abi: B20_ABI, functionName: 'isAuthorized', args: [TEST_EOA] }).catch(() => null),
        client.readContract({ address: t.feed, abi: FEED_ABI, functionName: 'latestRoundData' }).catch(() => null),
        client.readContract({ address: t.feed, abi: FEED_ABI, functionName: 'decimals' }).catch(() => 8),
        fetchDexPairs(t.address).catch(() => []),
      ]);

    const oracleUsd = feedData ? Number(formatUnits(feedData[1], Number(feedDec))) : null;
    const topPair = dexPairs[0] || null;
    const spreadPct =
      oracleUsd && topPair?.priceUsd ? (((topPair.priceUsd - oracleUsd) / oracleUsd) * 100).toFixed(3) : null;

    const item = {
      symbol: t.symbol,
      address: t.address,
      decimals: Number(dec),
      totalSupply: supply != null ? formatUnits(supply, Number(dec)) : null,
      uiMultiplier: uiMult != null ? uiMult.toString() : null,
      newUIMultiplier: newUiMult != null ? newUiMult.toString() : null,
      effectiveAt: effAt != null ? Number(effAt) : null,
      isAuthorized: { spoke: authSpoke, giver: authGiver, randomEoa: authTest },
      oracleUsd,
      topDexPair: topPair,
      dexVsOracleSpreadPct: spreadPct != null ? Number(spreadPct) : null,
      dexPairs,
    };
    erc8056Results.push(item);

    console.log(
      `  ${t.symbol.padEnd(7)} supply=${item.totalSupply ?? '?'} | uiMult=${item.uiMultiplier ?? '?'} | auth(spoke=${authSpoke}, eoa=${authTest}) | oracle=$${oracleUsd?.toFixed(2) ?? '?'} | topDEX=${topPair ? `${topPair.dexId} $${topPair.priceUsd?.toFixed(2)} liq=$${Math.round(topPair.liquidityUsd).toLocaleString()} spread=${spreadPct}%` : 'none'}`
    );
  }

  let coinbaseCatalog = [];
  let coinbaseError = null;
  try {
    coinbaseCatalog = await fetchCoinbaseCatalog();
    console.log(`\nCoinbase v1/tokenized-stocks returned ${coinbaseCatalog.length} items.`);
  } catch (err) {
    coinbaseError = err.message;
    console.warn(`[warn] Coinbase API fetch failed: ${err.message}`);
  }

  const out = {
    generatedAt: new Date().toISOString(),
    b20Tokens: erc8056Results,
    coinbaseCatalogCount: coinbaseCatalog.length,
    coinbaseError,
    coinbaseCatalogSample: coinbaseCatalog.slice(0, 25),
  };

  await writeFile(resolve(DATA_DIR, 'gate3-dex-b20.json'), JSON.stringify(out, null, 2), 'utf8');
  console.log('\nSaved: data/gate3-dex-b20.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
