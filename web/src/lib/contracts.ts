import { parseAbi } from 'viem';

export const BASE_CHAIN_ID = 8453;

export const ADDRESSES = {
  ACCESS_MANAGER: '0x4010C94698EDE9d895814502B6EB122D764a1Cc6',
  EQUITIES_HUB: '0xa4d5947Eb727A052bae69C593FfC84247EC9864E',
  MAG7_SPOKE: '0x17905Db0e4A3514467539956c084180616AE7B8D',
  MAG7_SPOKE_ORACLE: '0xaBaf048fD7675Ea34a84332371ffd5D55E322A47',
  GIVER_POSITION_MANAGER: '0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08',
  TAKER_POSITION_MANAGER: '0x8481204E528735aF2F3391AD98f36E757A56D695',
  USDC: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  B20_REGISTRY: '0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD',
} as const;

export const USDC_RESERVE_ID = 7n;

export const RESERVE_TOKENS = [
  { reserveId: 0, symbol: 'AAPLc', ticker: 'AAPL', underlying: '0xb200000000000000000000C2e324d24d7eEcd1fb', feed: '0x787f13dEa48Db0897CbCDD985de77809D837F988' },
  { reserveId: 1, symbol: 'AMZNc', ticker: 'AMZN', underlying: '0xb200000000000000000000d9192b6B456483C2E8', feed: '0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295' },
  { reserveId: 2, symbol: 'GOOGLc', ticker: 'GOOGL', underlying: '0xb2000000000000000000002D0BA3164cc74f58B7', feed: '0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2' },
  { reserveId: 3, symbol: 'METAc', ticker: 'META', underlying: '0xb2000000000000000000008bC8786B856E61707C', feed: '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D' },
  { reserveId: 4, symbol: 'MSFTc', ticker: 'MSFT', underlying: '0xB200000000000000000000Ab99cFa739E253872B', feed: '0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c' },
  { reserveId: 5, symbol: 'NVDAc', ticker: 'NVDA', underlying: '0xb20000000000000000000078ee7ce2fE4908108C', feed: '0x04689a41629776563E6822F76f2e57D148d28513' },
  { reserveId: 6, symbol: 'TSLAc', ticker: 'TSLA', underlying: '0xb2000000000000000000001e800a7f5189430cD0', feed: '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4' },
  { reserveId: 8, symbol: 'SPCXc', ticker: 'SPCX (Pre-IPO)', underlying: '0xb2000000000000000000007b9fcbd005511aCBd5', feed: '0x6A634B235903C4ad6376892180d6fF8612e3Fa68' },
] as const;

export const SPOKE_ABI = parseAbi([
  'function getReserveCount() view returns (uint256)',
  'function getReserve(uint256 reserveId) view returns ((address underlying, address hub, uint16 assetId, uint8 decimals, uint24 collateralRisk, uint8 flags, uint32 dynamicConfigKey))',
  'function getReserveConfig(uint256 reserveId) view returns ((uint24 collateralRisk, bool paused, bool frozen, bool borrowable, bool receiveSharesEnabled))',
  'function getDynamicReserveConfig(uint256 reserveId, uint32 dynamicConfigKey) view returns ((uint16 collateralFactor, uint16 maxLiquidationBonus, uint16 liquidationFee))',
  'function ORACLE() view returns (address)',
  'function isPositionManagerActive(address positionManager) view returns (bool)',
  'function isPositionManager(address user, address positionManager) view returns (bool)',
  'function setUserPositionManager(address positionManager, bool approve)',
  'function getUserAccountData(address user) view returns ((uint256 riskPremium, uint256 avgCollateralFactor, uint256 healthFactor, uint256 totalCollateralValue, uint256 totalDebtValueRay, uint256 activeCollateralCount, uint256 borrowCount))',
  'function getUserTotalDebt(uint256 reserveId, address user) view returns (uint256)',
  'function getReserveSuppliedAssets(uint256 reserveId) view returns (uint256)',
  'function getReserveTotalDebt(uint256 reserveId) view returns (uint256)',
]);

export const ORACLE_ABI = parseAbi([
  'function getReservePrice(uint256 reserveId) view returns (uint256)',
]);

export const FEED_ABI = parseAbi([
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
]);

export const B20_ABI = parseAbi([
  'function uiMultiplier() view returns (uint256)',
  'function newUIMultiplier() view returns (uint256)',
  'function effectiveAt() view returns (uint256)',
]);

export const ERC20_ABI = parseAbi([
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
]);

export const SHADOW_GUARD_ABI = parseAbi([
  'function SPOKE() view returns (address)',
  'function GIVER() view returns (address)',
  'function USDC() view returns (address)',
  'function usdcReserveId() view returns (uint256)',
  'function setConfig(bool enabled, uint24 cooldownSec, uint32 windowStartSec, uint32 windowEndSec, uint40 holidayStart, uint40 holidayEnd, uint96 maxPerTx, uint96 targetHfAtClose, uint96 emergencyTriggerHf)',
  'function disable()',
  'function skipNextWindow(uint40 untilTimestamp)',
  'function executeRepay(address borrower) returns (uint256 actualRepaid)',
  'function previewRepay(address borrower) view returns (bool executable, uint8 reasonCode, uint256 neededUsdc, uint256 executableUsdc, uint256 currentHf, uint256 projectedHf)',
  'function configs(address borrower) view returns (bool enabled, uint24 cooldownSec, uint32 windowStartSec, uint32 windowEndSec, uint40 lastExecutedAt, uint40 skipUntil, uint40 holidayStart, uint40 holidayEnd, uint96 maxPerTx, uint96 targetHfAtClose, uint96 emergencyTriggerHf)',
]);

export const PREVIEW_REASONS: Record<number, { code: string; summary: string }> = {
  0: { code: 'EXECUTABLE', summary: 'Guardrail WILL fire right now: trigger active and bounds satisfied.' },
  1: { code: 'GUARD_DISABLED', summary: 'Guardrail is currently disabled in configs[borrower].' },
  2: { code: 'GIVER_NOT_AUTHORIZED', summary: 'Borrower has not authorized GIVER_POSITION_MANAGER on MAG7_SPOKE (Step 1).' },
  3: { code: 'UNSUPPORTED_DEBT_STATE', summary: 'Requires exactly 1 active debt position strictly in USDC (borrowCount == 1 && usdcDebt > 0).' },
  4: { code: 'RESERVE_PAUSED', summary: 'MAG7_SPOKE USDC reserve is currently paused.' },
  5: { code: 'HEALTH_ABOVE_TARGET', summary: 'Current Health Factor is already at or above targetHfAtClose.' },
  6: { code: 'OUTSIDE_WINDOW', summary: 'Current UTC time is outside weekly/holiday window and above emergencyTriggerHf.' },
  7: { code: 'WINDOW_SKIPPED', summary: 'Current scheduled window is bypassed by active skipUntil override.' },
  8: { code: 'COOLDOWN_ACTIVE', summary: 'Per-borrower cooldown period has not elapsed for third-party callers.' },
  9: { code: 'ZERO_OR_DUST_REPAY', summary: 'Effective repay after min(needed, maxPerTx, wallet USDC, allowance) is 0 or < 10 USDC dust (not clearing full debt).' },
};

// Verified 2026 UTC schedule constants (EST = UTC-5)
export const WEEKLY_PRESETS = {
  WEEKEND_DEFAULT: {
    label: 'Standard Weekend (Fri 18:00 UTC -> Mon 01:30 UTC)',
    windowStartSec: 410_400, // Fri 18:00 UTC
    windowEndSec: 5_400,     // Mon 01:30 UTC
  },
  THANKSGIVING_2026: {
    label: 'Thanksgiving 2026 (Wed Nov 25 20:30 UTC -> Mon Nov 30 01:30 UTC)',
    holidayStart: 1_795_638_600,
    holidayEnd: 1_796_002_200,
  },
} as const;
