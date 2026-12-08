# ShadowGuard — Complete Feature Register & User Workflow Guide

Exhaustive inventory of every page, UI control, button, form input, calculation flow, API endpoint, worker command, script, and smart contract interface currently implemented in the repository (`2026-11-30`), paired with honest operational classification.

---

## 1. Global Application Shell & Cross-Cutting Controls

### Header & Wallet Navigation ([`SiteHeader.tsx`](file:///d:/BaseStock/web/src/components/SiteHeader.tsx))
- **Brand Badge & Network Pill:** Links home (`/`), displays `Aave V4 · Base · MAG7` subtitle and pulsing `Base 8453` badge.
- **6 Route Tabs (`NAV_LINKS`):** `Market Radar` (`/`), `24/7 vs 24/5 Prices` (`/architecture`), `Guard Console` (`/guard`), `Gap Log` (`/spreads`), `Security` (`/security`), `Docs` (`/docs`).
- **Live Block Ticker (`fetchBlock`):** Polls `GET /api/block` every `15,000ms` (`no-store`) and ticks block age every `1s`. Shows green pulse + `Block #<num> (<age>s)` when fresh; switches dot to amber when `/api/block` errors or `age > 30s`.
- **Wallet Controls (Wagmi):**
  - `Connect Wallet`: Uses `connectors[0]` (`injected()` browser wallet from [`Providers.tsx`](file:///d:/BaseStock/web/src/components/Providers.tsx#L10)).
  - `Switch to Base`: Amber button shown when connected to any chain ID other than `8453`.
  - Address Pill (`0x1234…abcd`): Clicking triggers `disconnect()`.
  - Mobile Menu Toggle & Drawer: Collapsible mobile route navigation showing `Base 8453` + current block height.

### Accessibility, Layout, Error Boundaries & Geofencing
- **Skip Link & Footer ([`layout.tsx`](file:///d:/BaseStock/web/src/app/layout.tsx#L28-L76)):** Keyboard `<a href="#main-content" class="skip-link">`, warm `#FBF3E1` canvas, footer disclaimers + Basescan links (`MAG7_SPOKE`, `GIVER`, `USDC`).
- **Route States:** Custom [`loading.tsx`](file:///d:/BaseStock/web/src/app/loading.tsx) skeleton cards/table, [`error.tsx`](file:///d:/BaseStock/web/src/app/error.tsx) `Try again` boundary, and [`not-found.tsx`](file:///d:/BaseStock/web/src/app/not-found.tsx) recovery card.
- **Jurisdiction Gate ([`middleware.ts`](file:///d:/BaseStock/web/src/middleware.ts)):** Inspects `x-vercel-ip-country`, `cf-ipcountry`, `x-country-code` (plus `UA` regions `43`/`14`/`09`) across `/guard`, `/api/keeper/*`, `/api/simulate/*`. Returns `HTTP 451` JSON for API paths or an HTML block page for `/guard` in `US`, `CU`, `IR`, `KP`, `SY`, `RU`, `BY`.

---

## 2. Page 1 — Market Radar (`/` · [`RadarView.tsx`](file:///d:/BaseStock/web/src/components/RadarView.tsx))

### Controls & Interactive Sections (Top to Bottom)
1. **Header & Telemetry Refresh:**
   - Badges (`BASE 8453`, `Chainlink 24/5 Feeds Active`).
   - `Refresh Telemetry` button: Calls `GET /api/radar` (`cache: 'no-store'`). On failure, keeps the previous dataset visible and renders an error banner (`Refresh failed. The previous snapshot is still shown.`).
   - `Open Guard Console` button: Links to `/guard`.
2. **Base L2 Gas Telemetry Bar (`RadarView.tsx:482-516`):**
   - Static display strip (`0.0050 Gwei (Floor)`, `~180 Bytes (FastLZ)`, `< $0.0004 USD (85k gas)`, `99.9% Cheaper Than Ethereum L1 ($24.80)`, `200ms Canonical Blocks`). *(Hardcoded static text—not fetched from RPC).*
3. **4 Protocol Telemetry KPI Cards (`RadarView.tsx:519-622`):**
   - **Card 1:** Aave V4 `USDC` Supplied / Debt (`formatUsd`) + live utilization bar (`% util`). Reads live `reserves[]` USDC metrics (`$10.86M / $8.29M` in `.cache/indexer.json`, `$9.12M / $7.07M` in Gate 1 baseline).
   - **Card 2:** Single-USDC Borrowers (`308 / 308 accounts`), `Median HF` (`1.68`), and `Min` (`1.017`).
   - **Card 3:** Positions Under `1.30 HF` (`1 + 17 + 44 = 62 high-risk`) and `giverAuthorizedActiveCount` (`1 / 308 authorized GIVER`).
   - **Card 4:** Base Tokenized Universe (`435` total / `138` minted from `.cache/b20-catalog.json`, falling back to `358` / `72` baseline) + spinning `60m Auto-Sync` pill. *(Note: the pill spins unconditionally in JSX regardless of whether `worker` is running).*
4. **Interactive Monday Open Gap & Liquidation Simulator (`RadarView.tsx:624-1222`):**
   - **Mode Toggle:** `Single Asset Gap` | `Multi-Asset Portfolio`.
   - **Single-Asset Controls:**
     - `Load Connected Wallet Debt`: Appears if wallet connected & lookup succeeded; sets debt input to connected borrower's rounded USDC debt.
     - `Collateral Stock Asset` `<select>`: Grouped into **Aave V4 MAG7_SPOKE Reserves** (live price + CF% LTV) and top `15` **Minted Base Stocks** (defaults unknown CF to `75%`, unknown price to `$150.0`).
     - `Collateral Shares` (`min=0.1`), `USDC Debt ($)` (`min=1`), and `Simulate Monday Open Gap Drop` slider (`0%`–`35%`, step `0.5%`).
     - **5 Quick Gap Preset Pills:** `-4% Normal`, `-8% Pullback`, `-14% NVDA Weekend Max`, `-20% Crash`, `-24.5% Historical Max`.
     - **Step-by-Step Worked Example (Default State):**
       - Inputs: `50` `NVDAc` shares @ `~$164.20` (`CF = 70%` / `0.70`), `$5,000` `USDC` debt, `-12.0%` gap drop.
       - Initial HF = `(50 × 164.20 × 0.70) / 5000 = 1.149` (shows `1.15`).
       - Post-Gap Price = `164.20 × (1 - 0.12) = $144.50`; Shocked HF = `(50 × 144.50 × 0.70) / 5000 = 1.011`.
       - Liquidation Price = `5000 / (50 × 0.70) = $142.86`; Max Gap Tolerance = `-13.0%`.
       - Defensive USDC Needed to reach **`1.35` target HF**: `5000 - (50 × 144.50 × 0.70) / 1.35 ≈ $1,253.70` -> CTA `Shield in Guard Console`.
   - **Multi-Asset Portfolio Mode Controls:**
     - Preloaded basket (`40 NVDAc @ 70%`, `25 AAPLc @ 78%`, `15 TSLAc @ 65%`, `$10,000` debt).
     - Per-row `Shares` number input & Trash delete icon; `+ Add stock to portfolio basket…` dropdown; `Total USDC Borrowed Debt ($)` input (`min=100`).
     - **4 Crisis Scenario Buttons:**
       - `Yen Carry (-8.5%)`: Applies `-11.2%` on `NVDAc`, `-10.5%` on `TSLAc`, `-8.5%` others.
       - `DeepSeek (-16.8%)`: Applies `-16.8%` on `NVDAc`, `-3.5%` on `TSLAc`, `-4.5%` others.
       - `COVID Day 1 (-12%)`: Uniform `-12.0%`.
       - `Black Monday (-20%)`: Uniform `-20.0%`.
     - Outputs Asset Risk Breakdown table, Post-Shock HF gauge, and USDC Deficit for `1.35` HF + `Shield Basket in Guard Console`.
5. **Off-Hours DEX vs. Oracle Spread Radar (`RadarView.tsx:1224-1325`):**
   - Renders 10 equity cards (`NVDAc`, `AAPLc`, `TSLAc`, `GOOGLc`, `MSFTc`, `AMZNc`, `METAc`, `SPCXc`, `MSTRc`, `AMDc`).
   - Status badges: `critical` (`< -8%`), `warning` (`< -4.5%`), `watch` (`< -1.5%`), `normal`.
   - **Important Implementation Fact (`RadarView.tsx:364-368`):** If a stock lacks an oracle or DEX price in `data`, the UI falls back to `oraclePrice = 150.0` and `dexPrice = oraclePrice * 0.985`, displaying a synthetic `-1.50%` divergence for unmapped tokens like `MSTRc`/`AMDc`.
   - `Test in Simulator` button: Switches simulator to `Single Asset`, loads that symbol and `abs(spreadPct)` gap (clamped `0.5%–35%`), and smooth-scrolls to the simulator.
6. **Direct Terminal Banner (`RadarView.tsx:1327-1360`):**
   - Quick navigation buttons: `Launch Terminal` (`/architecture`) and `Architecture Docs` (`/docs`).
7. **All Base Tokenized Stocks Screener (`RadarView.tsx:1362-1874`):**
   - **Mode Tabs:** `Aave V4 Collateral (8)` | `Minted Onchain` | `All Catalog` (default `minted`, includes Aave reserves + minted catalog assets).
   - **Layout Toggle:** `Grid` (`12` cards/page) vs `Table` (`15` rows/page).
   - **Sector Chips:** `All Sectors`, `AI & Chips`, `Tech Giants`, `Crypto & Space` (`Crypto & Disruptive`), `Consumer & EV`, `Healthcare`.
   - **Search Input:** Filters by `symbol`, company `name`, or Base `contractAddress`.
   - **Per-Asset Actions:**
     - Copy Base contract address icon (`Check` feedback for `2s`).
     - `Wallet` (`+`): Invokes EIP-747 `wallet_watchAsset` to add the B20 token to MetaMask/Coinbase Wallet (`decimals: 8`, `iconUrl`).
     - `DEX`: Opens `https://aerodrome.finance/swap?from=<USDC>&to=<tokenAddress>`.
     - `Simulate`: Loads that ticker into the page's gap simulator and scrolls up.
   - Pagination bar (`Previous`, up to 5 page numbers, `Next`).
8. **Borrower Health Factor Histogram & Private Position Self-Check (`RadarView.tsx:1876-2076`):**
   - Recharts `BarChart` across `5` HF buckets (`< 1.05` `[1]`, `1.05–1.15` `[17]`, `1.15–1.30` `[44]`, `1.30–1.50` `[44]`, `> 1.50` `[202]`).
   - Private Self-Check form: Accepts `0x...` or `.base.eth` -> calls `/api/resolve-basename/[name]` if needed -> calls `/api/position/[address]` -> shows `Position Health Factor`, `USDC Debt`, `Wallet Idle USDC`, `Weekend Liquidation Risk: HIGH` alert if finite `HF < 1.30` (with rough `debt * (1 - hf / 1.35)` needed estimate), and `Configure 1-Click Defense Shield` CTA (`/guard`).

---

## 3. Page 2 — 24/7 vs. 24/5 Tokenized Stock Prices (`/architecture` · [`StockPriceTerminal.tsx`](file:///d:/BaseStock/web/src/components/StockPriceTerminal.tsx))

### Controls & Workflows
1. **Page Header ([`architecture/page.tsx`](file:///d:/BaseStock/web/src/app/architecture/page.tsx)):** `BASE 8453`, live asset count description, `Read Architecture Docs ->` button (`/docs`).
2. **Live 24/7 vs. 24/5 Telemetry Panel:**
   - Computes US Eastern Time (`America/New_York`) session every `60s`: `Regular Trading (NYSE / NASDAQ)` (`09:30–16:00 ET`), `Pre-Market Trading` (`04:00–09:30 ET`), `After-Hours Trading` (`16:00–20:00 ET`), or `Weekend Market Closed` + ticking countdown to Monday `09:30 AM ET`. *(Note: Client clock logic does not include US equity holidays, unlike `worker/index.ts`).*
   - 4 Status Wells: `Wall Street Session`, `Layer 1 · 24/7 DEX`, `Layer 2 · TradFi Market`, `Layer 3 · Aave V4 Oracle` (`Live Feeds Active` vs `Frozen at Close`).
3. **Oracle Mechanics Strip:** Documents Chainlink push feed `24 Hours` heartbeat, `0.50%` deviation threshold, and Monday `9:30:00 AM ET` unfreeze timing.
4. **Category Tabs, Sector Filters & Search:**
   - **Tabs:** `Minted on Base`, `Aave V4 Collateral`, `All Equities` + total matching count badge + `Table` / `Grid` view switch (`12` assets/page).
   - **6 Sector Filters:** `All Sectors`, `AI & Chips`, `Tech Giants`, `Crypto & Disruptive`, `Consumer & EV`, `Healthcare`.
   - **Search Input:** Matches ticker, company name, or `0x` address; sorts Aave reserves first, then priced assets, then by `totalSupply`.
5. **3-Layer Comparison Table & Cards:**
   - Columns / Wells per stock: Symbol + `Aave Spoke`/`Minted`/`Catalog` badge + sector chip, abbreviated address + Copy button, `Layer 1: 24/7 DEX`, `Layer 2: TradFi`, `Layer 3: Aave Oracle`, `DEX vs. Oracle` divergence (`>= 5%` `CRITICAL DIVERGENCE`, `>= 2%` `WATCH`, `< 2%` `IN SYNC`, or `NO PRICE DATA` when neither feed exists), Total Supply & Max LTV (`CF%`, defaults `70%` if non-Spoke), and `Simulate Gap` button (`/?simStock=<SYM>&simGap=<max(4,|spread||8)>`).
   - **Important Implementation Fact (`StockPriceTerminal.tsx:540, 743`):** For stocks that have an oracle price but no `dexPriceUsd` pool mapping, `dexP` falls back to `oracleP` (`const dexP = stock.dexPriceUsd ?? oracleP`), showing `24/7 DEX Live` equal to the Chainlink price unless `dexPriceUsd` is explicitly absent AND `oraclePriceUsd` is null.

---

## 4. Page 3 — Guard Console (`/guard` · [`GuardConsole.tsx`](file:///d:/BaseStock/web/src/components/GuardConsole.tsx))

### What Permissions the User Grants (Security Scope)
- **Step 1 (`MAG7_SPOKE.setUserPositionManager(GIVER, true)`):** Authorizes Aave V4's governance-active `GIVER_POSITION_MANAGER` (`0x9E81...5F08`) strictly for `repayOnBehalfOf`. **Neither `GIVER` nor `ShadowGuard.sol` can borrow or withdraw stock collateral.**
- **Step 2 (`USDC.approve(ShadowGuard, capUsdc)`):** Authorizes **only Base `USDC`** up to the borrower's chosen finite dollar cap. Zero ERC-20 approval is ever requested for `AAPLc`–`SPCXc` or `ETH`.
- **Step 3 (`ShadowGuard.setConfig(...)`):** Saves per-sender weekly/holiday windows, `cooldownSec`, `maxPerTx`, `targetHfAtClose`, and `emergencyTriggerHf`.

### Interactive Sections & Controls
1. **Configuration Banner & Status Badge:** Displays `Guard Contract Active` when `SHADOW_GUARD_ADDRESS` is resolved, or `Inspection Mode · Guard Unconfigured` + amber warning alert when undeployed (`actionDisabledReason` disables Steps 2, 3, Atomic Onboarding, `Run Guard Now`, `Skip 48h`, and `Revoke`).
2. **Borrower Address & Live Coverage Capacity (Left Card):**
   - Form accepting `0x` address or `name.base.eth` (`Load` button -> `/api/resolve-basename` -> `/api/simulate/[address]`), auto-populates connected wallet on mount, shows sanitized RPC error + `Retry` button on failure.
   - `Coverage Capacity` bar: Computes live `min(Wallet USDC, Allowance, maxPerTx)` and shows Wallet USDC, Guard Allowance, and `MAG7_SPOKE` USDC Debt wells (with `0.00 USDC in Wallet` alert).
3. **Decision Explainer & Dry-Run Report (Right Card):**
   - Shows `Current HF`, `Needed USDC`, `Executable Now`, a client-side `DeepSeek -16.8% Shock` max tolerable gap badge (`1 - 1/HF`), and live `previewRepay()` outcome (`WILL FIRE` / `WILL NOT FIRE` with exact `reasonCode` `0..9` + `reasonSummary`), or falls back to Single-USDC & GIVER checks if `ShadowGuard` is undeployed.
   - `Copy Dry-Run Report`: Copies structured Markdown report from `/api/simulate/[address]`.
4. **1-Click Atomic Onboarding & ERC-5792 Inspector (`GuardConsole.tsx:324-373, 841-924`):**
   - Header notes `ox/erc8021` `dataSuffix` preview (`Set NEXT_PUBLIC_BASE_BUILDER_CODE in .env · no suffix` when unset).
   - `Inspect ERC-5792 Payload` toggle: Displays an illustrative JSON `wallet_sendCalls` batch payload (`calls[0..2]` + Base paymaster snippet).
   - `1-Click Atomic Onboarding` button: **Implementation Fact** — calls `handleAtomicSmartWalletOnboarding()`, which currently runs `execWrite` **3 sequential times** (`writeContractAsync` x3 for GIVER -> USDC Approve -> `setConfig`), rather than EIP-5792 `wallet_sendCalls`.
5. **1-Click Risk Defense Presets & Quantitative Calibration Optimizer:**
   - **Conservative Armor Card:** Sets Trigger `< 1.30`, Target `1.50`, Buffer `$1,500`, `cooldown = 300s`.
   - **Standard Defense Card:** Sets Trigger `< 1.20`, Target `1.35`, Buffer `$1,000`, `cooldown = 600s`.
   - **Degen Parachute Card:** Sets Trigger `< 1.08`, Target `1.15`, Buffer `$500`, `cooldown = 900s`.
   - **Capital Efficiency vs. Safety Curve Optimizer:** Interactive `Target HF` slider (`1.15`–`1.60`, presets `1.20`, `1.35`, `1.50`) + `Position USDC Debt` input (quick pills `$5k/$10k/$25k/$50k` + live `Use My Debt`). Solves `optTriggerHf = optTargetHf * 0.86` and `optBufferNeeded = optDebt * (1 - 0.86)` -> `Apply to Configuration (Steps 2 & 3)` fills form state.
6. **Explicit 3-Step Forms (`GuardConsole.tsx:1283-1486`):**
   - **Step 1 Card:** `1. Authorize GIVER on MAG7_SPOKE` (active whenever wallet connected, even without `ShadowGuard` deployed).
   - **Step 2 Form:** `Max USDC Allowance Granted to ShadowGuard` (`min=10`) -> `2. Approve <X> USDC`.
   - **Step 3 Form:** `Weekend Preset` button (`410400 -> 5400`, clearing holiday), `Thanksgiving 2026 Preset` button (`1795638600 -> 1796002200`), 8 parameter inputs (`targetHf`, `emergencyHf`, `maxPerTx`, `cooldownSec`, `windowStartSec`, `windowEndSec`, `holidayStart`, `holidayEnd`), `Enable automated guardrail` checkbox -> `3. Save Guard Configuration Onchain`.
7. **Manual Execution, Skip Window & Full Revoke (`GuardConsole.tsx:1488-1540`):**
   - `Run Guard Now (Permissionless)`: Requires `isConnected`, `guardAddress`, and `preview.executable === true` -> calls `executeRepay(targetAddress)`.
   - `Skip Scheduled Window (48h)`: Calls `skipNextWindow(nowSec + 48 * 3600)`.
   - `Revoke permissions (3 transactions)`: Sequential `ShadowGuard.disable()` -> `USDC.approve(guard, 0)` -> `MAG7_SPOKE.setUserPositionManager(GIVER, false)`.
8. **Flash-Unwind Illustrative Check, Alerts Prototype & Automation Adapter Info (`GuardConsole.tsx:1542-1703`):**
   - **Flash-unwind (`Preview illustrative estimate`):** Requires loaded position with debt > 0; computes illustrative `repayAmount = min(debt * 0.2, 500)` using fixed `$356.40` AAPLc price, `0.05%` fee, and `1.5%` surplus, labeled `UNVERIFIED illustrative calculation`.
   - **Alert preferences (`Activate Bot`):** Select `Telegram Bot` / `Discord Webhook` / `Push Protocol Channel`, `Warning Threshold HF` (`1.05`–`2.00`), Contact/URL input -> `POST /api/alerts` (volatile server memory Map, no outbound delivery).
   - **Automation adapter card:** Static summary of `ShadowGuardAutomationAdapter.sol` & `MorphoBlueGuardAdapter.sol` (`deployment unverified`).

---

## 5. Page 4 — Gap Log (`/spreads` · [`SpreadsView.tsx`](file:///d:/BaseStock/web/src/components/SpreadsView.tsx))

1. **Historical Gap Crash Replayer (`Section B`):**
   - Select from `5` preset historic crashes: `DeepSeek AI (-16.8% NVDAc)`, `Yen Carry-Trade (-8.5% NVDAc)`, `Meta Q4 Earnings (-26.4% METAc)`, `SVB Weekend Run (-9.8% AAPLc)`, `Black Monday 1987 (-22.6% SPCXc)`.
   - Inputs: `Collateral Value ($)` (`min=500`, default `12000`), `Borrowed Debt ($ USDC)` (`min=500`, default `7500`), `ShadowGuard Target HF` slider (`1.10–1.50`, default `1.20`), and 3 Timeline Stage buttons (`1. Friday Close`, `2. Weekend Crash`, `3. Monday Snap`).
   - **Worked Example (Default State):** `CF = 0.70`, penalty fixed `0.08` (`8%` debt). `$12,000` collateral @ `0.70` / `$7,500` debt -> initial HF `1.12`. Under DeepSeek `-16.8%`: collateral falls to `$9,984`, shocked HF = `0.932` (`LIQUIDATED`, `$600` penalty). `WITH SHADOWGUARD` (`1.20` target): repays `7500 - (9984 × 0.70 / 1.20) = $1,676.00`, keeping HF at `1.20` and saving `$600`.
2. **Base 200ms Block-1 Sequence (`Section C`):** Static 3-card walkthrough (`T+0ms Oracle Push` -> `T+40ms GIVER Repay` -> `T+120ms MEV Reverts`) + `$600 vs $0.0004` comparison bar.
3. **Empirical Weekend VaR Engine (`Section D`):**
   - Slider (`1.05`–`2.00`, default `1.18`) + 4 Presets (`1.10`, `1.18`, `1.25`, `1.40`). Computes `maxDropTolerancePct = (1 - 1/hf)*100`.
   - **Important Implementation Fact (`SpreadsView.tsx:213-235`):** Despite referencing `n=1,575 weekends`, `varStats` uses 5 hardcoded tolerance buckets (`<4%`: `34.2%`, `<8%`: `14.8%`, `<14%`: `4.6%`, `<20%`: `1.2%`, `>=20%`: `0.18%`) and `max(50, round((1 - hf/1.35)*10000))` buffer instead of computing exact exceedance counts from `spreadsData.gate0`.
4. **Historical MAG7 Crash Catalog (`Section E`):** Filter pills (`All`, `Crisis`, `Earnings`, `Macro`), liquidation threshold formula (`HF < 1 / (1 - gap)`), and `Replay` button loading that row into Section B.
5. **Live Off-Hours DEX vs. Chainlink Spread Timeline (`Section F`):**
   - Series toggle buttons (`NVDAc`, `AAPLc`, `TSLAc`), `Refresh` button (`GET /api/spreads`, `no-store`, preserves prior state + `Retry` on error).
   - **Provenance & Freshness Strip:** Displays `Samples` count, `Latest` UTC timestamp, `marketSession`, `Oracle Frozen Window` badge, and `STALE SNAPSHOT` badge if `> 2h` old (`Updated Xd Xh ago` when fresh).
   - **Honest Rendering States:** `No Spread Snapshots Available` (0 samples), `All Equity Series Hidden` (0 toggles), `DEX / Oracle Spread Data Unavailable`, `Insufficient History` (single observation renders 3 KPI summary cards instead of a misleading line chart), and **Multi-Point Recharts `LineChart`** (plots strictly `dexVsChainlinkPct` with custom hover tooltip showing DEX Spot, Oracle Price, Session + 6-row accessible UTC table below).

---

## 6. Page 5 — Security (`/security` · [`SecurityAuditTerminal.tsx`](file:///d:/BaseStock/web/src/components/SecurityAuditTerminal.tsx))

1. **Security Header & Prober (`Section A`):**
   - `Run Live Onchain Audit` button: **Implementation Fact (`SecurityAuditTerminal.tsx:99-140`)** — initializes `INV-1..INV-4` as `'VERIFIED'` at hardcoded block `58241080` (`38ms`), and clicking `Run Live Onchain Audit` calls ONLY `/api/block` to update `currentBlock` and re-stamps `'VERIFIED'` across all 4 cards (it does not call `/api/status` or check `initialStatus.onchainInvariants`). Displays `'UNAVAILABLE'` on `/api/block` failure. `Evidence & Docs ->` links to `/docs`.
2. **Invariant Cards (`INV-1` to `INV-4`, `Section B`):** Displays Zero Custody (`0x5FbDB231...` Anvil fallback if `guardAddress === null`), Bounded Cap, Single-USDC Scope (`308` borrowers), Cooldown (`1,800s`). *(Note: card copy lists `userAuthorizedCap()` / `lastExecution()`, whereas `ShadowGuard.sol` stores `configs(address)` struct).*
3. **Interactive Threat Sandbox (`Section C`):** 4 clickable vector cards (`Flash Loan`, `Overdraw`, `Collateral Theft`, `200ms Sandwich`) -> triggers a `450ms setTimeout` updating a `#0A0D14` trace console clearly labeled `Illustrative Trace · Not a Live Tx`.
4. **Gas Profiler (`Section D`) & Contract Directory (`Section E`):** Static gas table (`~48,500 gas`, `$0.00024` @ `0.005 Gwei`) + 4-row contract directory (`ShadowGuard.sol`, `MAG7_SPOKE`, `GIVER_POSITION_MANAGER`, `USDC`) showing `UNVERIFIED ON MAINNET` / `Foundry Local` when undeployed, per-row copy checkmark, and Basescan links.

---

## 7. Page 6 — Protocol Documentation (`/docs` · [`docs/page.tsx`](file:///d:/BaseStock/web/src/app/docs/page.tsx))

- **10 Whitepaper Chapters & Outline Jump Cards (`data-testid="docs-nav-*"`):** Sections 1–10 covering the 24/7 vs 24/5 problem, 3 math equations, security invariants, 3-layer diagram (`/architecture-3-layer.svg` + SVG & PNG download buttons), 7-dimension table, 4 linked Tooling Suite cards, Empirical Evidence table (`C-01..C-08`), FAQ, Base architecture, 60m autonomous discovery specs, `docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md` card, and CTA footer.
- **Known Copy Drift in Current `docs/page.tsx` JSX:** References outdated strings (`Backed Finance bTokens`, `Swiss banking institutions`, `0x9fb5...AFc5` borrower address as pool, `Reserve 8` for USDC, `5 Invariants Formally Verified`, `T+40ms`, and `~85,000` vs `~48.5k` gas). See [PROJECT_STATUS.md](file:///d:/BaseStock/PROJECT_STATUS.md).

---

## 8. CLI Scripts (`scripts/*.mjs`)

| Script | Purpose & Outputs |
| :--- | :--- |
| [`scripts/verify-status.mjs`](file:///d:/BaseStock/scripts/verify-status.mjs) | Parses [`docs/STATUS.md`](file:///d:/BaseStock/docs/STATUS.md) Markdown table rows marked `VERIFIED` and asserts every referenced `evidence/` file exists on disk (checks existence only, not content freshness). |
| [`scripts/find-emojis.mjs`](file:///d:/BaseStock/scripts/find-emojis.mjs) | Recursively scans `web/src/**/*.ts*` against Unicode emoji ranges to guarantee zero consumer emojis. |
| [`scripts/gate0-gaps.mjs`](file:///d:/BaseStock/scripts/gate0-gaps.mjs) | Downloads 5 years of Yahoo Finance (with Stooq fallback) daily OHLC data for 7 MAG7 tickers and writes weekend/holiday/overnight exceedance stats to `data/gate0-gaps.json` and `data/gate0-summary.csv`. |
| [`scripts/gate1-spoke-probe.mjs`](file:///d:/BaseStock/scripts/gate1-spoke-probe.mjs) | Queries live Base `MAG7_SPOKE` reserves, Chainlink feeds, logs from deploy block `51478830`, and anonymized borrower debt/HF distribution into `data/gate1-spoke-probe.json`. |
| [`scripts/gate3-dex-b20.mjs`](file:///d:/BaseStock/scripts/gate3-dex-b20.mjs) | Fetches `api.coinbase.com/v1/tokenized-stocks` catalog, queries B20 `uiMultiplier` + DexScreener Base pools (`> $10k`), writing `data/coinbase-catalog-all.json` and `data/gate3-dex-b20.json`. |
| [`scripts/review-check.mjs`](file:///d:/BaseStock/scripts/review-check.mjs) | Harness (`network` | `web-types` | `worker-types` | `build` | `status`) writing structured command output into `evidence/review-*.json` or `evidence/ui-repair-*.json`. |
