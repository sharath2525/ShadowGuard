# ShadowGuard System Architecture

ShadowGuard is non-custodial risk monitoring, portfolio stress-testing, and automated USDC debt guardrail infrastructure built for tokenized US equities on Base Mainnet (Chain ID `8453`), targeting the **Aave V4 MAG7 Equities Spoke** (`0x17905Db0e4A3514467539956c084180616AE7B8D`).

---

## 1. High-Level 3-Layer & Protocol Flow

```
+----------------------------------------------------------------------------------------+
|                               THE 3-LAYER MARKET REALITY                               |
+-------------------------------+-------------------------------+------------------------+
| Layer 1: Base DEX (24/7/365)  | Layer 2: Wall St TradFi (24/5)| Layer 3: Aave V4 Spoke |
+-------------------------------+-------------------------------+------------------------+
| * Backed B20 ERC-8056 Tokens  | * NASDAQ / NYSE / DTCC        | * 0x1790...7B8D Spoke  |
| * Aerodrome AMM Pools         | * Swiss Bank Custody (T+1)    | * Chainlink 24/5 Feeds |
| * Continuous 200ms pricing    | * Halts Fri 4 PM - Mon 9:30 ET| * Pauses Fri 8 PM ET   |
| * Off-hours spread discovery  | * Holiday closures            | * Block-1 Monday snap  |
+---------------+---------------+---------------+---------------+-----------+------------+
                |                               |                           |
                +-------------------------------+---------------------------+
                                                |
                                                v
+----------------------------------------------------------------------------------------+
|                       SHADOWGUARD WEB TERMINAL & WORKER ENGINE                         |
| * Multi-RPC Failover (drpc, publicnode, blastapi, tenderly, mainnet.base.org)          |
| * Coinbase 358-Stock Catalog + Aave Spoke Reserve Discovery (worker 60m sync)          |
| * Basenames ENSIP-19 Resolver (0xC6d5...83BCD) & ERC-8021 Calldata Builder Suffix      |
| * Stress Simulators, VaR Engine, 3-Layer Price Tracker & Preview Reason Explainer      |
+-----------------------------------------------+----------------------------------------+
                                                |
                   Borrower Pre-Authorizes Once (or ERC-5792 wallet_sendCalls Batch)
                                                |
                                                v
+----------------------------------------------------------------------------------------+
|                        SMART CONTRACT SUITE (foundry/src/*.sol)                        |
| * ShadowGuard.sol: Bounded non-custodial USDC repayment router (configs + cooldown)    |
| * ShadowGuardAutomationAdapter.sol: Chainlink Automation checkUpkeep/performUpkeep     |
| * ShadowGuardFlashRepay.sol: ERC-3156 zero-idle-USDC collateral swap repay module      |
+-----------------------------------------------+----------------------------------------+
                                                |
                      Atomic transferFrom(borrower -> Spoke) via GIVER
                                                |
                                                v
+----------------------------------------------------------------------------------------+
|                AAVE V4 GIVER POSITION MANAGER (0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08)
+----------------------------------------------------------------------------------------+
```

---

## 2. Canonical Base Mainnet Addresses & Collateral Assets

Defined in [`web/src/lib/contracts.ts`](file:///d:/BaseStock/web/src/lib/contracts.ts) and [`worker/constants.ts`](file:///d:/BaseStock/worker/constants.ts):

| Component | Address on Base (8453) | Role |
| :--- | :--- | :--- |
| `MAG7_SPOKE` | `0x17905Db0e4A3514467539956c084180616AE7B8D` | Aave V4 tokenized equity lending Spoke |
| `GIVER_POSITION_MANAGER` | `0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08` | Authorized non-custodial repayment position manager |
| `TAKER_POSITION_MANAGER` | `0x8481204E528735aF2F3391AD98f36E757A56D695` | Secondary liquidation settlement manager |
| `MAG7_SPOKE_ORACLE` | `0xaBaf048fD7675Ea34a84332371ffd5D55E322A47` | Spoke equity valuation aggregator |
| `EQUITIES_HUB` | `0xa4d5947Eb727A052bae69C593FfC84247EC9864E` | Aave V4 liquidity Hub |
| `ACCESS_MANAGER` | `0x4010C94698EDE9d895814502B6EB122D764a1Cc6` | Protocol role access manager |
| `USDC` (Reserve ID `7`) | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | Single debt asset supported by ShadowGuard |
| `B20_REGISTRY` | `0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD` | Backed Finance token issuance registry |
| `Basenames L2Resolver` | `0xC6d566A56A1aFf6508b41f6c90ff131615583BCD` | Canonical `.base.eth` forward resolver |
| `ShadowGuard.sol` | Resolved via `SHADOW_GUARD_ADDRESS` / `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS` | Deployable via `DeployShadowGuard.s.sol` (Foundry Local unless configured) |

Mapped Spoke reserves (`RESERVE_TOKENS` in `contracts.ts`):
`AAPLc` (Reserve 0), `AMZNc` (Reserve 1), `GOOGLc` (Reserve 2), `METAc` (Reserve 3), `MSFTc` (Reserve 4), `NVDAc` (Reserve 5), `TSLAc` (Reserve 6), `USDC` (Reserve 7), `SPCXc` (Reserve 8).

---

## 3. Smart Contract Architecture (`foundry/src/`)

### `ShadowGuard.sol`
Non-custodial, immutable, zero-fee repayment router compiled under Solidity `0.8.28`:
- **3-Slot Packed `GuardConfig` per Borrower:** `enabled`, `cooldownSec` (`MIN_COOLDOWN = 300s`), `windowStartSec` & `windowEndSec` (weekly seconds from Monday 00:00 UTC using `MONDAY_OFFSET = 3 days`), `lastExecutedAt`, `skipUntil`, `holidayStart`, `holidayEnd`, `maxPerTx`, `targetHfAtClose` (`1.05e18`–`10e18`), `emergencyTriggerHf` (`>= 1.02e18`).
- **Deterministic `previewRepay(address borrower)` Reason Codes (`0–9`):**
  `0: EXECUTABLE`, `1: GUARD_DISABLED`, `2: GIVER_NOT_AUTHORIZED`, `3: UNSUPPORTED_DEBT_STATE`, `4: RESERVE_PAUSED`, `5: HEALTH_ABOVE_TARGET`, `6: OUTSIDE_WINDOW`, `7: WINDOW_SKIPPED`, `8: COOLDOWN_ACTIVE`, `9: ZERO_OR_DUST_REPAY` (`MIN_REPAY = 10e6` USDC).
- **Enforced Bytecode Invariants (`INV-1` to `INV-4`):**
  1. **Zero Custody (`INV-1`):** `USDC.balanceOf(address(this))` delta stays zero; funds route borrower -> `SPOKE` atomically.
  2. **Bounded Allowance (`INV-2`):** `actualRepaid <= min(neededUsdc, maxPerTx, balance, allowance)`.
  3. **Single-USDC Scope (`INV-3`):** Enforces `borrowCount == 1 && usdcDebt > 0`.
  4. **Rate-Limit Cooldown & Windows (`INV-4`):** Checks active UTC weekly/holiday schedule or emergency trigger breach plus per-borrower cooldown.

### `ShadowGuardAutomationAdapter.sol`
Chainlink `AutomationCompatibleInterface` adapter implementing `registerBorrower`, `unregisterBorrower`, `checkUpkeep(checkData)` (scans up to `maxBatch = 10` borrowers using `previewRepay()`), and `performUpkeep(performData)`.

### `ShadowGuardFlashRepay.sol`
ERC-3156 flash-borrower module (`IERC3156FlashBorrower`) designed for `$0` idle USDC scenarios: borrows USDC via flash loan, repays debt via `GIVER`, withdraws freed collateral, swaps on an `IDexRouterMinimal` (Aerodrome), repays flash loan + fee, refunds surplus USDC, and asserts `InvariantCustodyViolation()` if contract balances change. Treated as experimental/illustrative in the UI until deployed & externally audited.

---

## 4. Mathematical Solvency Model

- **Health Factor (accounting for Backed ERC-8056 `uiMultiplier`):**
  $$\text{HF} = \frac{\sum_i \left(\text{Collateral}_i \times \text{Price}_i \times \text{uiMultiplier}_i \times \text{CF}_i\right)}{\text{Total USDC Debt}}$$
- **Maximum Survivable Price Drop ($\Delta P_{\max}$):**
  $$\Delta P_{\max} = 1 - \frac{1.00}{\text{HF}_{\text{current}}}$$
- **Required Defensive USDC Repayment ($D_{\text{repay}}$):**
  $$D_{\text{repay}} = \text{Total Debt} - \frac{\sum_i \left(\text{Collateral}_i \times \text{Price}_i \times (1 - \Delta P) \times \text{CF}_i\right)}{\text{HF}_{\text{target}}}$$

---

## 5. Web Application Architecture (`web/`)

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript 5.7**, **Tailwind CSS 3.4**, **Viem 2.30**, **Wagmi 2.14**, **React Query 5**, **Recharts 2.15**, **Ox 1.8 (ERC-8021)**, and **Lucide React**.

- **Build Isolation ([`next.config.ts`](file:///d:/BaseStock/web/next.config.ts)):** Uses `distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next-build'` so verification builds never overwrite active dev server assets.
- **Global Shell ([`SiteHeader.tsx`](file:///d:/BaseStock/web/src/components/SiteHeader.tsx) & [`Providers.tsx`](file:///d:/BaseStock/web/src/components/Providers.tsx)):** Sticky `#FFFAF0` header with `2px #15120F` border, 6 route links, `/api/block` 15s live ticker showing block age, wallet connect/Base 8453 switcher, and multi-endpoint Viem/Wagmi RPC fallback (`base.drpc.org`, `base-rpc.publicnode.com`, `base-mainnet.public.blastapi.io`, `base.gateway.tenderly.co`, `mainnet.base.org`). Deprecated endpoints (`1rpc.io`, Cloudflare-challenged `llamarpc`) were purged.
- **Root-Safe Server Data Loader ([`serverData.ts`](file:///d:/BaseStock/web/src/lib/serverData.ts)):** Dynamically locates repo root (`resolveRootDir()`) across `APP_ROOT_DIR`, `cwd`, `..`, and `web/..` by probing for `data/coinbase-catalog-all.json`, ensuring screener/borrower telemetry works regardless of process CWD. Prioritizes non-zero verified borrower datasets over empty RPC fallbacks.
- **API Endpoints (`web/src/app/api/`):**
  - `GET /api/block` — Lightweight Base block number & timestamp ticker (`no-store`)
  - `GET /api/radar` — Screener catalog (`358`), minted stocks (`72`), Spoke collateral (`8`), borrower HF histogram (`308`), and spread radar (`s-maxage=60`)
  - `GET /api/position/[address]` — Live onchain Spoke debt, HF, wallet USDC, allowance, GIVER status & `previewRepay()`
  - `GET /api/simulate/[address]` — Markdown + JSON dry-run decision report with sanitized RPC timeout guidance
  - `GET /api/spreads` — 5-year historical gaps (`n=1,575` weekends, `350` holidays) & DEX spread snapshots
  - `GET /api/status` — Security checks, claim provenance, Base L2 gas telemetry, and keeper state
  - `GET /api/keeper/status` — Guard contract address, ERC-8021 builder code status & recent keeper executions
  - `GET /api/resolve-basename/[name]` — Forward-resolves `.base.eth` via Base `L2Resolver` (`0xC6d5...83BCD`)
  - `GET / POST /api/alerts` — Volatile in-memory webhook/channel alert preference store + sample breach message generator

---

## 6. Background Worker & Data Scripts (`worker/` & `scripts/`)

### Worker (`worker/index.ts`)
Supports daemon mode (`npm --prefix worker run dev`), single pass (`--once`), and catalog sync (`--catalog-sync`):
1. **`syncStockCatalog()` (every 60m):** Merges Coinbase tokenized stocks API (`https://api.coinbase.com/v1/tokenized-stocks`) with dynamic onchain `MAG7_SPOKE.getReserveCount()` + B20 `uiMultiplier()` / `totalSupply()` -> writes `data/coinbase-catalog-all.json` & `.cache/` catalog cache.
2. **`syncIndexer()` & `runKeeperTick()` (every 1m):** Scans incremental Spoke borrower events, aggregates non-PII HF histograms to `.cache/indexer.json`, checks keeper priority-fee ceiling, simulates `executeRepay()` before signing, attaches ERC-8021 attribution suffix, and writes telemetry to `.cache/keeper-state.json`.
3. **`collectSpreadSnapshot()` (every 60m):** Records 24/7 vs 24/5 market sessions (including US holiday rules), Chainlink freeze likelihood, and spread logs to `.cache/spreads.json`.

### Verification Scripts (`scripts/`)
- `verify-status.mjs` — Ensures every `VERIFIED` claim row in `docs/STATUS.md` maps to an existing file in `evidence/`
- `find-emojis.mjs` — Scans all `.ts`/`.tsx` files under `web/src/` to enforce zero consumer emojis
- `gate0-gaps.mjs`, `gate1-spoke-probe.mjs`, `gate3-dex-b20.mjs`, `review-check.mjs` — Evidence generation & review capture scripts
