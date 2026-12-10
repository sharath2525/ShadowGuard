# ShadowGuard — Complete System & Technical Architecture

Deep technical specification of every frontend component, Next.js API handler, Viem/Wagmi client configuration, smart contract module, background daemon, persistence cache, and mathematical formula across `d:\BaseStock`.

---

## 1. End-to-End Topology & Data Flow

```text
+------------------------------------------------------------------------------------------------+
|                            BASE MAINNET (8453) & EXTERNAL DATA SOURCES                         |
|  * Aave V4 MAG7_SPOKE (0x1790...7B8D): Reserves 0..8, dynamic CF/liqBonus, getUserAccountData  |
|  * GIVER_POSITION_MANAGER (0x9E81...5F08): Non-custodial repayOnBehalfOf() executor            |
|  * Chainlink 24/5 Feeds (8 Equities) & Coinbase B20 Tokens (ERC-8056 uiMultiplier)             |
|  * Coinbase Tokenized Stocks API (api.coinbase.com/v1/tokenized-stocks)                        |
|  * DexScreener Token Pairs API (Base pools > $10k) + Yahoo Finance Equity Quotes               |
|  * Basenames L2Resolver (0xC6d5...83BCD)                                                       |
+-------------------+-----------------------------------+----------------------------------------+
                    |                                   |
     60s Indexer & Keeper / 60m Spreads & Catalog       | Direct SSR & API Onchain Multicalls
                    v                                   v
+---------------------------------------+   +----------------------------------------------------+
|        worker/index.ts (Daemon)       |   |       web/src/lib/serverData.ts & API Routes       |
| * Writes atomic JSON to .cache/:      |   | * Bounded ROOT_DIR (cwd / ..) -> data/ & .cache/  |
|   - .cache/b20-catalog.json           |   | * 5-endpoint Base RPC fallback transport           |
|   - .cache/indexer.json               |   | * 20s in-memory + 90s worker-cache TTL -> live RPC |
|   - .cache/spreads.json               |   |   -> Gate 1 baseline fallback                      |
|   - .cache/keeper-state.json          |   | * 9 App Router API routes (web/src/app/api/*)      |
|   - .cache/candidates-private.json    |   | * HTTP 451 Geo-Fence Middleware (middleware.ts)    |
+-------------------+-------------------+   +-------------------------+--------------------------+
                    |                                                 |
                    | Keeper TX (executeRepay + ERC-8021)              | User TX (setUserPositionManager,
                    |                                                 | approve, setConfig, executeRepay)
                    v                                                 v
+------------------------------------------------------------------------------------------------+
|                         SOLIDITY LAYER (foundry/src/ — Solidity 0.8.28)                        |
|  * Core: ShadowGuard.sol -> previewRepay(), executeRepay(), setConfig(), disable(), skipNext() |
|    - Transfers USDC from borrower -> approves GIVER -> repayOnBehalfOf -> reset approval 0     |
|    - Sweeps delta surplus back to borrower -> emits RepayExecuted                              |
|  * Experimental/Sidecars: ShadowGuardAutomationAdapter.sol, ShadowGuardFlashRepay.sol,         |
|    adapters/MorphoBlueGuardAdapter.sol, interfaces/IShadowGuardMarketAdapter.sol               |
+------------------------------------------------------------------------------------------------+
```

---

## 2. Canonical Base Mainnet (Chain ID `8453`) Contract Registry

Defined in [`web/src/lib/contracts.ts`](./web/src/lib/contracts.ts) and [`worker/constants.ts`](./worker/constants.ts):

| Constant | Base Address | Purpose |
| :--- | :--- | :--- |
| `MAG7_SPOKE` | `0x17905Db0e4A3514467539956c084180616AE7B8D` | Target Aave V4 tokenized equity Spoke (deployed block `51,478,830`) |
| `GIVER_POSITION_MANAGER` | `0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08` | Active Aave V4 repay-only position manager authorized via Step 1 |
| `TAKER_POSITION_MANAGER` | `0x8481204E528735aF2F3391AD98f36E757A56D695` | Governance-active Spoke taker position manager (monitored read-only) |
| `MAG7_SPOKE_ORACLE` | `0xaBaf048fD7675Ea34a84332371ffd5D55E322A47` | Spoke oracle aggregator returning 8-decimal prices per `reserveId` |
| `EQUITIES_HUB` | `0xa4d5947Eb727A052bae69C593FfC84247EC9864E` | Underlying Aave V4 liquidity Hub (`worker/constants.ts`) |
| `ACCESS_MANAGER` | `0x4010C94698EDE9d895814502B6EB122D764a1Cc6` | Aave V4 Spoke access manager |
| `USDC` | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | Base native USDC (6 decimals), Spoke `Reserve ID 7` |
| `B20_REGISTRY` | `0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD` | Coinbase/ADGM B20 registry address |
| `BASE_L2_RESOLVER_ADDRESS` | `0xC6d566A56A1aFf6508b41f6c90ff131615583BCD` | Official Basenames `addr(bytes32)` resolver ([`basenames.ts`](./web/src/lib/basenames.ts#L4)) |
| `ShadowGuard.sol` | Resolved from `SHADOW_GUARD_ADDRESS` / `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS` | Core guardrail router (**currently `null` / undeployed on Mainnet**) |

### Aave V4 `MAG7_SPOKE` Reserves (`0..8`)
Verified onchain parameters from [`data/gate1-spoke-probe.json`](./data/gate1-spoke-probe.json) and [`.cache/indexer.json`](./.cache/indexer.json):

| Reserve ID | Symbol | Underlying B20 / Token Address | Collateral Factor (bps) | Max Liq Bonus (bps) | Chainlink Feed (`decimals = 8`) |
| :---: | :--- | :--- | :---: | :---: | :--- |
| `0` | `AAPLc` | `0xb200000000000000000000C2e324d24d7eEcd1fb` | `7800` (`78%`) | `10550` (`5.5%`) | `0x787f13dEa48Db0897CbCDD985de77809D837F988` |
| `1` | `AMZNc` | `0xb200000000000000000000d9192b6B456483C2E8` | `7300` (`73%`) | `10550` (`5.5%`) | `0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295` |
| `2` | `GOOGLc` | `0xb2000000000000000000002D0BA3164cc74f58B7` | `7600` (`76%`) | `10550` (`5.5%`) | `0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2` |
| `3` | `METAc` | `0xb2000000000000000000008bC8786B856E61707C` | `6500` (`65%`) | `10550` (`5.5%`) | `0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D` |
| `4` | `MSFTc` | `0xB200000000000000000000Ab99cFa739E253872B` | `7900` (`79%`) | `10550` (`5.5%`) | `0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c` |
| `5` | `NVDAc` | `0xb20000000000000000000078ee7ce2fE4908108C` | `7000` (`70%`) | `10550` (`5.5%`) | `0x04689a41629776563E6822F76f2e57D148d28513` |
| `6` | `TSLAc` | `0xb2000000000000000000001e800a7f5189430cD0` | `6500` (`65%`) | `10550` (`5.5%`) | `0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4` |
| `7` | `USDC` | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | `0` (Debt) | `10000` | `0xC7d0f8dCC1F860ca752054c59Ea82Ba2A5AaB50c` *(borrowable)* |
| `8` | `SPCXc` | `0xb2000000000000000000007b9fcbd005511aCBd5` | `5500` (`55%`) | `10650` (`6.5%`) | `0x6A634B235903C4ad6376892180d6fF8612e3Fa68` |

---

## 3. Smart Contract Architecture (`foundry/src/`)

Compiled under `solc 0.8.28`, `optimizer = true`, `optimizer_runs = 200`, `fuzz = { runs = 1000 }`, `invariant = { runs = 500, depth = 100 }` ([`foundry/foundry.toml`](./foundry/foundry.toml)).

### 3.1 Core Router: [`ShadowGuard.sol`](./foundry/src/ShadowGuard.sol)

Non-upgradeable, zero-owner, zero-fee contract inheriting OpenZeppelin `ReentrancyGuard`.

- **Immutables & Constants:** `SPOKE`, `GIVER`, `USDC`, `usdcReserveId` (discovered dynamically in constructor via loop over `getReserveCount()`, after validating `SPOKE.isPositionManagerActive(_giver)` and `GIVER.isSpokeRegistered(_spoke)`). Constants: `WEEK = 7 days` (`604_800`), `MONDAY_OFFSET = 3 days` (`259_200`), `MIN_REPAY = 10e6` (`10 USDC`), `MIN_COOLDOWN = 300` (`5m`), `MIN_TARGET_HF = 1.05e18`, `MAX_TARGET_HF = 10e18`, `MIN_EMERGENCY_HF = 1.02e18`.
- **3-Slot Packed `GuardConfig` per Borrower (`mapping(address borrower => GuardConfig) public configs`):**
  - *Slot 0:* `enabled` (`bool`), `cooldownSec` (`uint24`), `windowStartSec` (`uint32`), `windowEndSec` (`uint32`), `lastExecutedAt` (`uint40`), `skipUntil` (`uint40`), `holidayStart` (`uint40`), `holidayEnd` (`uint40`).
  - *Slot 1:* `maxPerTx` (`uint96`), `targetHfAtClose` (`uint96`).
  - *Slot 2:* `emergencyTriggerHf` (`uint96`).
- **Config Mutators (`msg.sender` scoped only):**
  - `setConfig(...)`: Enforces bounds, preserves existing `lastExecutedAt`, resets `skipUntil = 0`.
  - `disable()`: Sets `configs[msg.sender].enabled = false`.
  - `skipNextWindow(uint40 untilTimestamp)`: Requires `untilTimestamp == 0 || untilTimestamp > block.timestamp`.
- **Execution Engine & Deterministic `previewRepay(address borrower)`:**
  - Evaluates in strict order (mapping directly to `PREVIEW_REASONS` `0..9`):
    - `1` `REASON_GUARD_DISABLED`: `!cfg.enabled`
    - `2` `REASON_GIVER_NOT_AUTHORIZED`: `!SPOKE.isPositionManager(borrower, address(GIVER))`
    - `3` `REASON_UNSUPPORTED_DEBT_STATE`: `data.borrowCount != 1 || usdcDebt == 0`
    - `4` `REASON_RESERVE_PAUSED`: `SPOKE.getReserveConfig(usdcReserveId).paused` *(Note: frozen reserves are still repayable)*
    - Trigger check (`_evaluateTrigger`): `inWeekly = _isInWeeklyWindow(...)` using `(block.timestamp + MONDAY_OFFSET) % WEEK` (supports wrap-around e.g. `410400 -> 5400`), `inHoliday` if `[holidayStart, holidayEnd]` active, `notSkipped = block.timestamp >= skipUntil`, `scheduledActive = (inWeekly || inHoliday) && notSkipped && currentHf < targetHfAtClose`, `emergencyActive = emergencyTriggerHf != 0 && currentHf < emergencyTriggerHf`. Emits `7` `REASON_WINDOW_SKIPPED`, `5` `REASON_HEALTH_ABOVE_TARGET`, or `6` `REASON_OUTSIDE_WINDOW`.
    - `8` `REASON_COOLDOWN_ACTIVE`: `caller != borrower && cfg.lastExecutedAt != 0 && block.timestamp < lastExecutedAt + cooldownSec` *(borrower can bypass their own cooldown)*.
    - Exact needed USDC calculation (`Math.Rounding.Ceil`):
      $$\text{needed} = \left\lceil \frac{\text{usdcDebt} \times (\text{targetHfAtClose} - \text{currentHf})}{\text{targetHfAtClose}} \right\rceil$$
      Clamped via `_computeCappedAmount` to `min(needed, maxPerTx, USDC.balanceOf(borrower), USDC.allowance(borrower, address(this)), usdcDebt)`.
    - `9` `REASON_ZERO_OR_DUST_REPAY`: Rejects if `amount == 0 || (amount < MIN_REPAY && amount < usdcDebt)`.
  - **`executeRepay(address borrower)` (`nonReentrant`):** Commits `cfg.lastExecutedAt = uint40(block.timestamp)` under **CEI** *before* external calls -> records `balBefore` -> `USDC.safeTransferFrom(borrower, address(this), amount)` -> `USDC.forceApprove(GIVER, amount)` -> `GIVER.repayOnBehalfOf(SPOKE, usdcReserveId, amount, borrower)` -> resets `USDC.forceApprove(GIVER, 0)` -> refunds any `balAfter - balBefore` clamp surplus back to `borrower` (preserving stray donations) -> verifies post-repay anti-griefing dust invariant -> emits `RepayExecuted`.

### 3.2 Sidecar & Experimental Contracts (`foundry/src/`)
*(Important: Explicitly **QUARANTINED** (`@custom:security QUARANTINED`), omitted from `DeployShadowGuard.s.sol`, never called by `web/` or `worker/` write paths — see [PROJECT_STATUS.md](./PROJECT_STATUS.md).)*

1. [`ShadowGuardAutomationAdapter.sol`](./foundry/src/ShadowGuardAutomationAdapter.sol): **QUARANTINED** Chainlink `AutomationCompatibleInterface` (`checkUpkeep`, `performUpkeep` over `maxBatch = 10`). Open audit blocker: `unregisterBorrower(borrower)` lacks access control (`line 41`), and `checkUpkeep` iterates linearly over `_monitoredBorrowers`.
2. [`ShadowGuardFlashRepay.sol`](./foundry/src/ShadowGuardFlashRepay.sol): **QUARANTINED** EIP-3156 flash-borrow unwind prototype. Verified blockers: `collateralReserveId` is unused, `safeTransferFrom` pulls unlocked wallet stock tokens rather than withdrawing locked Spoke collateral, Uniswap V2 `swapExactTokensForTokens` ABI mismatches Aerodrome/Slipstream, and `executeAutoUnwind` is permissionless without slippage bounds.
3. [`IShadowGuardMarketAdapter.sol`](./foundry/src/interfaces/IShadowGuardMarketAdapter.sol) & [`MorphoBlueGuardAdapter.sol`](./foundry/src/adapters/MorphoBlueGuardAdapter.sol): **QUARANTINED** Morpho Blue adapter stub (`getAccountHealth(address)` returns hardcoded `(1.25e18, 1000e6)`).

---

### Core Configuration & Client Providers
- **Build & Styling:** Next.js `15.5.29` ([`web/package.json`](./web/package.json)), Tailwind CSS `3.4.17` ([`tailwind.config.ts`](./web/tailwind.config.ts)), [`next.config.ts`](./web/next.config.ts) separating `.next-dev` and `.next-build` and aliasing unused optional `@wagmi/connectors` transitive SDKs (`@base-org/account`, `porto`, `@metamask/sdk`, etc.) to `false`.
- **Warm Editorial Fintech Design Tokens ([`globals.css`](./web/src/app/globals.css#L6-L56)):** Canvas `#FBF3E1`, card surface `#FFFAF0`, hover `#F5EEDB`, ink `#15120F` (`2px` borders + offset box shadows), divider `#E6DAC4`, primary Base Blue `#0000FF`, success `#0E9A52`, danger `#E0353A`, warning `#FFC83D`, reduced-motion overrides.
- **Wagmi Wallet Config ([`Providers.tsx`](./web/src/components/Providers.tsx)):** React Query (`staleTime: 30s`) + Wagmi `base` (`8453`) mounting both **`coinbaseWallet`** (Coinbase Wallet SDK) and **`injected()`** connectors over 5-endpoint Base RPC `fallback()`, paired with EIP-5792 capability detection (`useCapabilities` / `useSendCalls`).
- **ERC-8021 Builder Codes ([`erc8021.ts`](./web/src/lib/erc8021.ts)):** Calls `Attribution.toDataSuffix({ codes: [RAW_CODE] })` (`ox/erc8021`) per write tx via `withAttribution()` to prevent injected wallets from dropping config-level suffixes (Wagmi #5248). Returns `undefined` when `NEXT_PUBLIC_BASE_BUILDER_CODE` is unset.
- **Orphaned Legacy Component:** [`LayerArchitectureView.tsx`](./web/src/components/LayerArchitectureView.tsx) uses pre-redesign slate/white styles and hardcoded stock fallbacks; it is not imported by any active page route.

### Server Data Pipeline ([`web/src/lib/serverData.ts`](./web/src/lib/serverData.ts))
- **`ROOT_DIR` & `readJsonSafe()`:** Resolves `ROOT_DIR` directly via `existsSync(resolve(CWD, 'data', 'coinbase-catalog-all.json')) || existsSync(resolve(CWD, 'data')) ? CWD : resolve(CWD, '..')` so file resolution works cleanly from both `d:\BaseStock` and `d:\BaseStock\web` without triggering `@vercel/nft` wildcard glob hangs during `next build`.
- **`verifyGuardDeployment()`:** Inspects live Base Mainnet bytecode (`getBytecode`) plus immutable `SPOKE()`, `GIVER()`, `USDC()`, and `usdcReserveId()` checks (`verified: boolean`, `reason`) before `GuardConsole` or `/security` treats any configured guard contract as valid.
- **`fetchLiveMarketQuotes()` & `getRadarData()` Waterfall:**
  1. Checks 20s process-memory cache (`inMemoryRadarCache`) + request deduplication (`inFlightRadarPromise`).
  2. Checks `.cache/indexer.json` if `< 90,000ms` old (`source: 'worker-cache'`).
  3. Queries Base Mainnet RPC directly (`source: 'live-rpc'`) AND `fetchLiveMarketQuotes()` (45s memory cache): parallel live Base DexScreener `/token-pairs/v1/base/${token}` queries (strictly enforcing `baseToken.address === token` and `liquidity >= $10k`) + Yahoo Finance 1m equity spot (`tradfiPriceUsd`) + `< 2h` recent `.cache/spreads.json` fallback. **Stale `2026-11-12` `data/gate3-dex-b20.json` DEX prices are strictly prohibited when `source === 'live-rpc'`** (`allowHistoricalGate3: false`), preventing old snapshot-vs-live-oracle phantom spreads. Catalog merges `.cache/b20-catalog.json` -> `data/coinbase-catalog-all.json` (`498` tokens, `236` minted as of `2026-12-10`).
  4. Falls back to stale `.cache/indexer.json` or `data/gate1-spoke-probe.json` (`source: 'gate1-baseline'`, only pairing Nov 12 `gate3` DEX prices with matching Nov 12 `gate1` oracle values) if RPC fails.
- **`getPositionData(address)`:** Validates EVM address -> multicalls `MAG7_SPOKE.getUserAccountData`, `getUserTotalDebt(7, user)`, `isPositionManager(user, GIVER)`, `USDC.balanceOf(user)` -> attaches `guardVerification` -> if verified & configured, multicalls `USDC.allowance(user, guard)`, `guard.configs(user)`, `guard.previewRepay(user)`.
- **`getSpreadsData()`:** Reads `data/gate0-gaps.json` (including `weekend`, `overnight_1d`, `holiday_3d_plus`), `data/gate1-spoke-probe.json` / `.cache/indexer.json` (`gate1Reserves` CF & `maxLiqBonusBps`), `data/gate3-dex-b20.json`, and `.cache/spreads.json`.
- **`getSecurityStatus()`:** Reads `.cache/keeper-state.json`, runs live `verifyGuardDeployment()`, checks `MAG7_SPOKE.isPositionManagerActive(GIVER)` (`spokeGiverActive`), returns `checkedBlock`, `checkedAt`, `borrowerAggregateTelemetry`, and real `onchainInvariants` (null when `guardAddress === null`).

### API Endpoints (`web/src/app/api/*`)

| Route | Method | Cache Header | Backing Source & Function |
| :--- | :--- | :--- | :--- |
| `/api/block` | `GET` | `no-store` | RPC `getBlockNumber()`, `getBlock()`, `getGasPrice()` (`block`, `baseFeeGwei`, `gasPriceGwei`) |
| `/api/radar` | `GET` | `s-maxage=60, swr=120` | `getRadarData()` |
| `/api/position/[address]` | `GET` | `no-store` | `getPositionData(address)` (`400` on invalid address) |
| `/api/simulate/[address]` | `GET` | `no-store` | `getPositionData(address)` + builds Markdown dry-run report |
| `/api/spreads` | `GET` | `no-store` | `getSpreadsData()` (`gate0`, `gate1Reserves`, `gate3`, `.cache/spreads.json`) |
| `/api/status` | `GET` | `s-maxage=60, swr=120` | `getSecurityStatus()` (`contractVerification`, `checkedBlock`, `onchainInvariants`) |
| `/api/keeper/status` | `GET` | `no-store` | `guardAddress`, `builderCode`, `keeperTelemetry` slice from `getSecurityStatus()` |
| `/api/resolve-basename/[name]` | `GET` | `max-age=60, s-maxage=300` | `resolveBasename(name)` via Base `L2Resolver` (`404` if unresolved) |
| `/api/alerts` | `GET/POST` | `no-store` | Privacy-hardened read-only threshold preview (`GET` -> zero contact fields; `POST` -> `501` disabled, zero storage/webhooks) |

---

## 5. Worker Daemon & Data Pipelines ([`worker/index.ts`](./worker/index.ts))

Controlled via `POLL_INTERVAL_MS` (`60,000ms`), `SPREAD_INTERVAL_MS` (`3,600,000ms`), and `CATALOG_SYNC_INTERVAL_MS` (`3,600,000ms`), using atomic temp-file writes (`atomicWriteJson` in [`worker/cache.ts`](./worker/cache.ts#L164)):

1. **`syncStockCatalog()` (Startup & every `60m`, or `--catalog-sync`):**
   - Queries paginated `https://api.coinbase.com/v1/tokenized-stocks?page_size=500` (up to `10` pages) plus onchain `MAG7_SPOKE.getReserveCount()` loop.
   - Merges into `.cache/b20-catalog.json` and updates `data/coinbase-catalog-all.json` when new tokens are discovered. As of `2026-12-10`, `.cache/b20-catalog.json` holds `498` tokens (`236` minted with `total_supply > 0`).
2. **`syncIndexer()` (Startup & every `60s`):**
   - Reads live reserves `0..N-1` + Chainlink feeds + B20 `uiMultiplier` fields.
   - Scans incremental Spoke logs (`10,000`-block chunks, capped at `40,000` blocks per tick). Preserves baseline telemetry rather than overwriting with zeros when scanning partial windows, while writing live Spoke reserve balances (`$11.30M` supplied / `$8.72M` borrowed at block `68679135`).
3. **`collectSpreadSnapshot()` (Startup & every `60m`):**
   - Classifies `REGULAR_NYSE`, `EXTENDED_HOURS`, `WEEKEND_CLOSED` (`Fri 20:00 ET -> Sun 20:00 ET`), or `US_HOLIDAY_CLOSED` using DST-aware `America/New_York` timezone + `2026–2027` holiday/early-close calendar.
   - Queries 8 `EQUITY_FEEDS`: Chainlink `latestRoundData()`, best DexScreener Base pair (`baseToken.address` match & `liquidity > $10,000`), and Yahoo Finance 1m spot (`SPCXc` has `yahooTicker: null`). Computes `offchainVsChainlinkPct` and `dexVsChainlinkPct`. Appends to `.cache/spreads.json` (`4` live snapshots as of `2026-12-10`: `Nov 12`, `Nov 26`, `Dec 8`, `Dec 10`).
4. **`runKeeperTick()` (Startup & every `60s`):**
   - If `SHADOW_GUARD_ADDRESS` is unset, writes `guardAddress: null` to `.cache/keeper-state.json` and exits cleanly.
   - If set: incrementally scans `ShadowGuard` events -> calls `previewRepay(borrower)` -> if executable and `KEEPER_PRIVATE_KEY` missing logs `DRY_RUN_READY`; otherwise checks `estimateMaxPriorityFeePerGas() <= MAX_PRIORITY_FEE_GWEI` (`0.25`), calls `simulateContract()`, appends `ox/erc8021` `dataSuffix`, and broadcasts `executeRepay(borrower)`.

---

## 6. Mathematical Formulations (Onchain vs. Frontend Simulators)

1. **Solidity Repayment Requirement ([`ShadowGuard.sol:419-424`](./foundry/src/ShadowGuard.sol#L419-L424)):**
   $$\text{neededUsdc} = \left\lceil \frac{\text{usdcDebt} \times (\text{targetHfAtClose} - \text{healthFactor})}{\text{targetHfAtClose}} \right\rceil$$
   Projected post-repay HF (when `amount < usdcDebt`): $\text{HF}_{\text{proj}} = \left\lfloor \frac{\text{currentHf} \times \text{usdcDebt}}{\text{usdcDebt} - \text{amount}} \right\rfloor$.

2. **Market Radar Gap Simulator ([`RadarView.tsx`](./web/src/components/RadarView.tsx)):**
   - Computes $\text{HF}_{\text{post}} = \frac{\sum (N_i \times P_i \times (1 - g_i) \times \text{CF}_i)}{D}$ and solves required USDC repay toward fixed client target `targetHf = 1.35`.

3. **Guard Console Curve Optimizer ([`GuardConsole.tsx`](./web/src/components/GuardConsole.tsx)):**
   - Derives heuristic calibration inputs: `optTriggerHf = optTargetHf * 0.86`, `optSurvivableDrop = (1 - 1 / optTargetHf) * 100`, `optBufferNeeded = optDebt * (1 - optTriggerHf / optTargetHf)`.

4. **Gap Log Replayer & Empirical VaR Engine ([`SpreadsView.tsx`](./web/src/components/SpreadsView.tsx)):**
   - Crash Replayer reads matching reserve `collateralFactorBps` and `maxLiqBonusBps` (`5.5%` / `6.5%`) directly from `gate1Reserves` and solves repay toward user-chosen `replayTargetHf` (`1.10–1.50`).
   - VaR Engine computes `maxDropTolerancePct = (1 - 1 / hf) * 100` and interpolates empirical weekend breach rates (`n=1,575`) directly from `spreadsData.gate0` `exceedanceCounts` (`3%` to `20%` buckets).
