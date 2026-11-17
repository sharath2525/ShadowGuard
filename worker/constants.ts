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

export const MAG7_SPOKE_DEPLOY_BLOCK = 51_478_830n;
export const USDC_RESERVE_ID = 7n;

export const EQUITY_FEEDS = [
  { reserveId: 0, symbol: 'AAPLc', yahooTicker: 'AAPL', token: '0xb200000000000000000000C2e324d24d7eEcd1fb', feed: '0x787f13dEa48Db0897CbCDD985de77809D837F988' },
  { reserveId: 1, symbol: 'AMZNc', yahooTicker: 'AMZN', token: '0xb200000000000000000000d9192b6B456483C2E8', feed: '0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295' },
  { reserveId: 2, symbol: 'GOOGLc', yahooTicker: 'GOOGL', token: '0xb2000000000000000000002D0BA3164cc74f58B7', feed: '0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2' },
  { reserveId: 3, symbol: 'METAc', yahooTicker: 'META', token: '0xb2000000000000000000008bC8786B856E61707C', feed: '0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D' },
  { reserveId: 4, symbol: 'MSFTc', yahooTicker: 'MSFT', token: '0xB200000000000000000000Ab99cFa739E253872B', feed: '0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c' },
  { reserveId: 5, symbol: 'NVDAc', yahooTicker: 'NVDA', token: '0xb20000000000000000000078ee7ce2fE4908108C', feed: '0x04689a41629776563E6822F76f2e57D148d28513' },
  { reserveId: 6, symbol: 'TSLAc', yahooTicker: 'TSLA', token: '0xb2000000000000000000001e800a7f5189430cD0', feed: '0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4' },
  { reserveId: 8, symbol: 'SPCXc', yahooTicker: null, token: '0xb2000000000000000000007b9fcbd005511aCBd5', feed: '0x6A634B235903C4ad6376892180d6fF8612e3Fa68' },
] as const;

export const SPOKE_ABI = parseAbi([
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

export const ORACLE_ABI = parseAbi([
  'function getReservePrice(uint256 reserveId) view returns (uint256)',
  'function getReserveSource(uint256 reserveId) view returns (address)',
]);

export const FEED_ABI = parseAbi([
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() view returns (uint8)',
]);

export const B20_ABI = parseAbi([
  'function symbol() view returns (string)',
  'function uiMultiplier() view returns (uint256)',
  'function newUIMultiplier() view returns (uint256)',
  'function effectiveAt() view returns (uint256)',
]);

export const ERC20_ABI = parseAbi([
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
]);

export const SHADOW_GUARD_ABI = parseAbi([
  'event GuardConfigured(address indexed borrower, bool enabled, uint24 cooldownSec, uint32 windowStartSec, uint32 windowEndSec, uint40 holidayStart, uint40 holidayEnd, uint96 maxPerTx, uint96 targetHfAtClose, uint96 emergencyTriggerHf)',
  'event GuardDisabled(address indexed borrower)',
  'event NextWindowSkipped(address indexed borrower, uint40 untilTimestamp)',
  'event RepayExecuted(address indexed borrower, address indexed executor, uint256 usdcRepaid, uint256 hfBefore, uint256 hfAfter, bool isEmergency)',
  'function previewRepay(address borrower) view returns (bool executable, uint8 reasonCode, uint256 neededUsdc, uint256 executableUsdc, uint256 currentHf, uint256 projectedHf)',
  'function executeRepay(address borrower) returns (uint256 actualRepaid)',
  'function configs(address borrower) view returns (bool enabled, uint24 cooldownSec, uint32 windowStartSec, uint32 windowEndSec, uint40 lastExecutedAt, uint40 skipUntil, uint40 holidayStart, uint40 holidayEnd, uint96 maxPerTx, uint96 targetHfAtClose, uint96 emergencyTriggerHf)',
  'function usdcReserveId() view returns (uint256)',
]);
