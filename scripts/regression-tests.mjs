import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function readRepo(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('No hardcoded fake security fixtures or non-existent getters remain in SecurityAuditTerminal', () => {
  const src = readRepo('web/src/components/SecurityAuditTerminal.tsx');
  assert.equal(src.includes('58241080'), false, 'Hardcoded block 58241080 must not exist');
  assert.equal(src.includes('0x5FbDB2315678afecb367f032d93F642f64180aa3'), false, 'Anvil fork address must not exist');
  assert.equal(src.includes('userAuthorizedCap()'), false, 'Non-existent getter userAuthorizedCap() must not be cited');
  assert.equal(src.includes('lastExecution()'), false, 'Non-existent getter lastExecution() must not be cited');
  assert.equal(src.includes("fetch('/api/status'"), true, 'Audit runner must check /api/status');
});

test('Alert route never stores or returns targetContact/webhook secrets', () => {
  const src = readRepo('web/src/app/api/alerts/route.ts');
  assert.equal(src.includes('alertSubscribers'), false, 'In-memory targetContact Map must be removed');
  assert.equal(src.includes('targetContact'), false, 'Route must not accept or echo targetContact');
  assert.equal(src.includes('status: 501'), true, 'POST /api/alerts must cleanly reject unauthenticated storage');
});

test('GuardConsole enforces chainId 8453, connected vs inspected account match, and bytecode verification', () => {
  const src = readRepo('web/src/components/GuardConsole.tsx');
  assert.equal(src.includes('chainId !== BASE_CHAIN_ID'), true, 'Must enforce Base chain ID 8453');
  assert.equal(src.includes('isAccountMismatch'), true, 'Must block writes when connected != inspected borrower');
  assert.equal(src.includes('isGuardContractVerified'), true, 'Must verify guard bytecode and immutables before signing');
  assert.equal(src.includes('supportsAtomicBatch'), true, 'Must check real EIP-5792 wallet capabilities');
  assert.equal(src.includes('handleRevokeAllowanceZero'), true, 'Must expose independent USDC revoke(0) recovery');
  assert.equal(src.includes('handleRevokeGiverOnly'), true, 'Must expose independent GIVER revocation recovery');
  assert.equal(src.includes('handleSimulateFlashRepay'), false, 'Quarantined FlashRepay must not execute mock unwind flow');
});

test('RadarView and StockPriceTerminal do not fabricate DEX spreads or copy oracle to DEX', () => {
  const radar = readRepo('web/src/components/RadarView.tsx');
  assert.equal(radar.includes('oraclePrice * 0.985'), false, 'Must not fabricate -1.50% DEX price from oracle');
  assert.equal(radar.includes('No DEX Pool'), true, 'Must clearly indicate missing DEX liquidity');
  assert.equal(radar.includes('liveGasGwei'), true, 'Gas HUD must use live /api/block RPC gasPriceGwei');

  const terminal = readRepo('web/src/components/StockPriceTerminal.tsx');
  assert.equal(terminal.includes('stock.dexPriceUsd ?? oracleP'), false, 'Must never copy oracleP into missing dexP');
  assert.equal(terminal.includes('US_EQUITY_HOLIDAYS'), true, 'Session clock must classify NYSE/NASDAQ holidays');
});

test('SpreadsView empirical VaR reads gate0-gaps.json without fixed probability buckets', () => {
  const spreads = readRepo('web/src/components/SpreadsView.tsx');
  assert.equal(spreads.includes('liquidationProbPct = 34.2'), false, 'Fixed VaR probability buckets must be removed');
  assert.equal(spreads.includes('liquidationProbPct = 4.6'), false, 'Hardcoded 4.6% bucket must be removed');
  assert.equal(spreads.includes('replayDebtUsdc * 0.08'), false, 'Fixed 8% penalty must be replaced by reserve maxLiqBonusBps');
  assert.equal(spreads.includes('spreadsData.gate0?.aggregate?.weekend_fri_mon'), true, 'VaR engine must derive probabilities from gate0-gaps.json');

  const gate0 = JSON.parse(readRepo('data/gate0-gaps.json'));
  const exc = gate0.aggregate.weekend_fri_mon.exceedanceCounts;
  const obs = gate0.aggregate.weekend_fri_mon.observations;
  assert.equal(obs, 1575);
  assert.equal(exc['>13.04% (HF 1.15)'], 1);
  assert.equal(exc['>16.67% (HF 1.20)'], 0);
});

test('Docs page facts match B20 ADGM issuance, MAG7_SPOKE Reserve 7, and verified invariants', () => {
  const docs = readRepo('web/src/app/docs/page.tsx');
  assert.equal(docs.includes('Backed Finance'), false, 'Wrong issuer Backed Finance must not appear');
  assert.equal(docs.includes('Swiss banking'), false, 'Swiss bank custody claim must not appear');
  assert.equal(docs.includes('MAG7_SPOKE Reserve 8'), false, 'USDC is Reserve 7, not Reserve 8');
  assert.equal(docs.includes('MAG7_SPOKE (0x1790'), true, 'Must cite canonical MAG7_SPOKE address');
  assert.equal(docs.includes('MAG7_SPOKE Reserve 7'), true, 'Must cite Reserve 7 for USDC');
});

test('DeployShadowGuard.s.sol deploys core ShadowGuard only and secondary contracts carry QUARANTINED notice', () => {
  const deployScript = readRepo('foundry/script/DeployShadowGuard.s.sol');
  assert.equal(deployScript.includes('ShadowGuardFlashRepay'), false);
  assert.equal(deployScript.includes('ShadowGuardAutomationAdapter'), false);
  assert.equal(deployScript.includes('MorphoBlueGuardAdapter'), false);

  for (const rel of [
    'foundry/src/ShadowGuardFlashRepay.sol',
    'foundry/src/ShadowGuardAutomationAdapter.sol',
    'foundry/src/adapters/MorphoBlueGuardAdapter.sol',
  ]) {
    assert.equal(readRepo(rel).includes('QUARANTINED'), true, `${rel} must carry QUARANTINED warning`);
  }
});

test('serverData fetches live Base DEX prices and never pairs stale Nov 12 gate3 DEX prices with live Chainlink RPC', () => {
  const src = readRepo('web/src/lib/serverData.ts');
  assert.equal(src.includes('fetchLiveMarketQuotes'), true, 'serverData must fetch live Base DEX quotes');
  assert.equal(src.includes('allowHistoricalGate3: false, liveQuotes'), true, 'Live RPC path must forbid stale gate3 fallback');
  assert.equal(src.includes('allowHistoricalGate3: true'), true, 'gate3 should only pair with matching gate1 baseline');
});

test('Production HTTP security headers, strict Basename validation, and noopener external links are enforced', () => {
  const nextCfg = readRepo('web/next.config.ts');
  assert.equal(nextCfg.includes('X-Frame-Options'), true, 'next.config.ts must set X-Frame-Options');
  assert.equal(nextCfg.includes('Content-Security-Policy'), true, 'next.config.ts must set frame-ancestors CSP');

  const basenameRoute = readRepo('web/src/app/api/resolve-basename/[name]/route.ts');
  assert.equal(basenameRoute.includes('decodedName.length > 253'), true, 'Basename route must validate input format/length');

  for (const rel of ['web/src/components/GuardConsole.tsx', 'web/src/components/SecurityAuditTerminal.tsx']) {
    const src = readRepo(rel);
    assert.equal(src.includes('rel="noreferrer"'), false, `${rel} must use rel="noopener noreferrer"`);
  }
});
