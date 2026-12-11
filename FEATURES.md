# ShadowGuard — Complete Feature Register & User Workflow Guide

Exhaustive inventory of every page, UI control, button, form input, calculation flow, API endpoint, worker command, script, and smart contract interface currently implemented in the repository (`2026-12-10`), paired with honest operational classification.

---

## 1. Global Application Shell & Cross-Cutting Controls

### Header & Wallet Navigation ([`SiteHeader.tsx`](./web/src/components/SiteHeader.tsx))
- **Brand Badge & Network Pill:** Links home (`/`), displays `Aave V4 · Base · MAG7` subtitle and pulsing `Base 8453` badge.
- **6 Route Tabs (`NAV_LINKS`):** `Market Radar` (`/`), `24/7 vs 24/5 Prices` (`/architecture`), `Guard Console` (`/guard`), `Gap Log` (`/spreads`), `Security` (`/security`), `Docs` (`/docs`).
- **Live Block Ticker (`fetchBlock`):** Polls `GET /api/block` every `15,000ms` (`no-store`) and ticks block age every `1s`. Shows green pulse + `Block #<num> (<age>s)` when fresh; switches dot to amber when `/api/block` errors or `age > 30s`.
- **Wallet Controls (Wagmi):**
  - `Connect Wallet`: Exposes a connector dropdown menu mounting **`coinbaseWallet` (Coinbase Wallet SDK)** and **`injected()`** browser wallets from [`Providers.tsx`](./web/src/components/Providers.tsx).
  - `Switch to Base`: Amber button shown when connected to any chain ID other than `8453`.
  - Address Pill (`0x1234…abcd`): Clicking triggers `disconnect()`.
  - Mobile Menu Toggle & Drawer: Collapsible mobile route navigation showing `Base 8453` + current block height.

### Accessibility, Layout, Error Boundaries & Geofencing
- **Skip Link & Footer ([`layout.tsx`](./web/src/app/layout.tsx#L28-L76)):** Keyboard `<a href="#main-content" class="skip-link">`, warm `#FBF3E1` canvas, footer disclaimers + Basescan links (`MAG7_SPOKE`, `GIVER`, `USDC`).
- **Route States:** Custom [`loading.tsx`](./web/src/app/loading.tsx) skeleton cards/table, [`error.tsx`](./web/src/app/error.tsx) `Try again` boundary, and [`not-found.tsx`](./web/src/app/not-found.tsx) recovery card.
- **Jurisdiction Gate ([`middleware.ts`](./web/src/middleware.ts)):** Trusts edge CDN headers (`x-vercel-ip-country`, `cf-ipcountry`, plus `UA` regions `43`/`14`/`09`) across `/guard`, `/api/keeper/*`, `/api/simulate/*`. Generic `x-country-code` headers are ignored unless `ALLOW_TEST_COUNTRY_HEADER=true` is explicitly enabled in local tests. Returns `HTTP 451` JSON for API paths or an HTML block page for `/guard` in `US`, `CU`, `IR`, `KP`, `SY`, `RU`, `BY`.

---

## 2. Page 1 — Market Radar (`/` · [`RadarView.tsx`](./web/src/components/RadarView.tsx))

### Controls & Interactive Sections (Top to Bottom)
1. **Header & Telemetry Refresh:**
   - Badges (`BASE 8453`, `Chainlink 24/5 Feeds Active`).
   - `Refresh Telemetry` button: Calls `GET /api/radar` (`cache: 'no-store'`). On failure, keeps the previous dataset visible and renders an error banner (`Refresh failed. The previous snapshot is still shown.`).
   - `Open Guard Console` button: Links to `/guard`.
2. **Base L2 Gas Telemetry Bar ([`RadarView.tsx`](./web/src/components/RadarView.tsx)):**
   - Displays live Base RPC `gasPriceGwei` & `baseFeeGwei` polled from `/api/block` (`0.0066 Gwei` at block `67815160`), with explicit Base fee formula notes and L1 comparison context.
3. **4 Protocol Telemetry KPI Cards (`RadarView.tsx`):**
   - **Card 1:** Aave V4 `USDC` Supplied / Debt (`formatUsd`) + live utilization bar (`% util`). Reads live `reserves[]` USDC metrics (`$11.30M` supplied / `$8.72M` debt at block `68679135`; `$9.12M / $7.07M` in Gate 1 baseline).
   - **Card 2:** Single-USDC Borrowers (`308 / 308 accounts` in `gate1-spoke-probe.json`), `Median HF` (`1.68`), and `Min` (`1.017`).
   - **Card 3:** Positions Under `1.30 HF` (`1 + 17 + 44 = 62 high-risk`) and `giverAuthorizedActiveCount` (`1 / 308 authorized GIVER` baseline).
   - **Card 4:** Base Tokenized Universe (`498` total / `236` minted after `2026-12-10` `worker` catalog sync) + honest `Catalog Freshness` age pill (`Snapshot · Xd ago`, replacing any fake unconditional auto-sync spinner).
4. **Interactive Monday Open Gap & Liquidation Simulator (`RadarView.tsx`):**
   - **Mode Toggle:** `Single Asset Gap` | `Multi-Asset Portfolio`.
   - **Single-Asset Controls:**
     - `Load Connected Wallet Debt`: Appears if wallet connected & lookup succeeded; sets debt input to connected borrower's rounded USDC debt.
     - `Collateral Stock Asset` `<select>`: Grouped into **Aave V4 MAG7_SPOKE Reserves** (live price + CF% LTV) and **Minted Base Stocks** (explicitly flags `priceAssumed` when reference `$150.0` assumption applies for unpriced minted assets).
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
5. **Off-Hours DEX vs. Oracle Spread Radar ([`RadarView.tsx`](./web/src/components/RadarView.tsx)):**
   - Renders 10 equity cards (`NVDAc`, `AAPLc`, `TSLAc`, `GOOGLc`, `MSFTc`, `AMZNc`, `METAc`, `SPCXc`, `MSTRc`, `AMDc`).
   - Status badges: `critical` (`< -8%`), `warning` (`< -4.5%`), `watch` (`< -1.5%`), `normal`, or `unavailable` when live Chainlink oracle or Aerodrome DEX pool data is absent.
   - **No Synthetic Prices/Spreads:** Unmapped or non-pool tokens (`MSTRc`, `AMDc`) display `—` (`Chainlink Close —`) / `No DEX Pool` / `Unavailable` instead of fabricated `$150` / `-1.50%` defaults.
   - `Test in Simulator` button: Switches simulator to `Single Asset`, loads that symbol and `abs(spreadPct)` gap (or default conservative stress gap if DEX spread unavailable), and smooth-scrolls to the simulator.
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

## 3. Page 2 — 24/7 vs. 24/5 Tokenized Stock Prices (`/architecture` · [`StockPriceTerminal.tsx`](./web/src/components/StockPriceTerminal.tsx))

### Controls & Workflows
1. **Page Header ([`architecture/page.tsx`](./web/src/app/architecture/page.tsx)):** `BASE 8453`, live asset count description, `Read Architecture Docs ->` button (`/docs`).
2. **Live 24/7 vs. 24/5 Telemetry Panel:**
   - Computes US Eastern Time (`America/New_York`) session every `60s` with full `2026–2027` NYSE/NASDAQ holiday & early-close calendars (`US_EQUITY_HOLIDAYS`, `US_EARLY_CLOSE_DAYS`): `Regular Trading (NYSE / NASDAQ)` (`09:30–16:00 ET`), `Pre-Market Trading` (`04:00–09:30 ET`), `After-Hours Trading` (`16:00–20:00 ET`), `Early Close (1:00 PM ET)` / `Holiday Market Closed`, or `Weekend Market Closed` + ticking countdown to next NYSE open.
   - 4 Status Wells: `Wall Street Session`, `Layer 1 · 24/7 DEX`, `Layer 2 · TradFi Market`, `Layer 3 · Aave V4 Oracle` (`Live Feeds Active` vs `Frozen at Close`).
3. **Oracle Mechanics Strip:** Documents Chainlink push feed `24 Hours` heartbeat, `0.50%` deviation threshold, and Monday `9:30:00 AM ET` unfreeze timing.
4. **Category Tabs, Sector Filters & Search:**
   - **Tabs:** `Minted on Base`, `Aave V4 Collateral`, `All Equities` + total matching count badge + `Table` / `Grid` view switch (`12` assets/page).
   - **6 Sector Filters:** `All Sectors`, `AI & Chips`, `Tech Giants`, `Crypto & Disruptive`, `Consumer & EV`, `Healthcare`.
   - **Search Input:** Matches ticker, company name, or `0x` address; sorts Aave reserves first, then priced assets, then by `totalSupply`.
5. **3-Layer Comparison Table & Cards:**
   - Columns / Wells per stock: Symbol + `Aave Spoke`/`Minted`/`Catalog` badge + sector chip, abbreviated address + Copy button, `Layer 1: 24/7 DEX`, `Layer 2: TradFi`, `Layer 3: Aave Oracle`, `DEX vs. Oracle` divergence (`>= 5%` `CRITICAL DIVERGENCE`, `>= 2%` `WATCH`, `< 2%` `IN SYNC`, or `UNAVAILABLE` when either feed is missing), Total Supply & Max LTV (`CF%` for Aave reserves, or `Non-Collateral` for non-Spoke B20 assets), and `Simulate Gap` button.
   - **Zero Price Masking:** When `dexPriceUsd` is null (e.g., `MSTRc`, `HIMSc`), renders `No DEX pool` and `UNAVAILABLE` divergence rather than cloning Chainlink oracle prices into DEX fields.

---

## 4. Page 3 — Guard Console (`/guard` · [`GuardConsole.tsx`](./web/src/components/GuardConsole.tsx))

### What Permissions the User Grants (Security Scope)
- **Step 1 (`MAG7_SPOKE.setUserPositionManager(GIVER, true)`):** Authorizes Aave V4's governance-active `GIVER_POSITION_MANAGER` (`0x9E81...5F08`) strictly for `repayOnBehalfOf`. **Neither `GIVER` nor `ShadowGuard.sol` can borrow or withdraw stock collateral.**
- **Step 2 (`USDC.approve(ShadowGuard, capUsdc)`):** Authorizes **only Base `USDC`** up to the borrower's chosen finite dollar cap. Zero ERC-20 approval is ever requested for `AAPLc`–`SPCXc` or `ETH`.
- **Step 3 (`ShadowGuard.setConfig(...)`):** Saves per-sender weekly/holiday windows, `cooldownSec`, `maxPerTx`, `targetHfAtClose`, and `emergencyTriggerHf`.

### Interactive Sections & Controls
1. **Configuration, Safety & Wallet Match Gates ([`GuardConsole.tsx`](./web/src/components/GuardConsole.tsx)):**
   - Displays `Guard Contract Active` when `SHADOW_GUARD_ADDRESS` passes live Base Mainnet bytecode + immutable verification (`guardVerification.verified === true`), or `UNDEPLOYED / UNVERIFIED` + warning alert when undeployed/unverified (`actionDisabledReason` disables Steps 2, 3, Atomic/3-Step Onboarding, `Run Guard Now`, `Skip 48h`, and `Revoke`).
   - Enforces **Chain ID `8453`** (`isWrongChain`) and **Connected-vs-Inspected Wallet Match** (`isAccountMismatch` when connected address differs from inspected borrower) before any state-mutating transaction (`Steps 1–3`, `Onboarding`, `Skip`, `Revoke`).
2. **Pre-Signing Approval Safety Receipt & Explicit Confirmation:**
   - Displays verified **Chain Target** (`Base Mainnet 8453`), **USDC Spender (`ShadowGuard`)** & **`GIVER`** Basescan links, **Exact Single-Call Cap (`$maxPerTx`)**, **Cumulative Approval Allowance (`$capUsdc`)** with explicit repeated-execution & emergency-overshoot disclosures (`emergencyTriggerHf` bypasses `skipUntil`), and an explicit user confirmation checkbox (`safetyConfirmed`) required before signing approvals or guard rules.
3. **Borrower Address & Live Coverage Capacity (Left Card):**
   - Form accepting `0x` address or `name.base.eth` (`Load` button -> `/api/resolve-basename` -> `/api/simulate/[address]`), auto-populates connected wallet on mount, shows sanitized RPC error + `Retry` button on failure.
   - `Coverage Capacity` bar: Computes live `min(Wallet USDC, Allowance, maxPerTx)` and shows Wallet USDC, Guard Allowance, and `MAG7_SPOKE` USDC Debt wells (with `0.00 USDC in Wallet` alert).
4. **Decision Explainer & Dry-Run Report (Right Card):**
   - Shows `Current HF`, `Needed USDC`, `Executable Now`, a client-side `DeepSeek -16.8% Shock` max tolerable gap badge (`1 - 1/HF`), and live `previewRepay()` outcome (`WILL FIRE` / `WILL NOT FIRE` with exact `reasonCode` `0..9` + `reasonSummary`), or falls back to Single-USDC & GIVER checks if `ShadowGuard` is undeployed.
   - `Copy Dry-Run Report`: Copies structured Markdown report from `/api/simulate/[address]`.
5. **Capability-Aware Atomic Batch vs. 3-Step EOA Onboarding (`GuardConsole.tsx`):**
   - Checks live wallet **`useCapabilities({ chainId: 8453 })` (`atomicBatch`)**: uses real EIP-5792 `sendCallsAsync` (`wallet_sendCalls`) ONLY when the connected Smart Wallet supports atomic batching on Base `8453`; otherwise renders honest **`3-Step EOA Onboarding`** (`encodeFunctionData` + `writeContractAsync` sequentially for Step 1 `GIVER` -> Step 2 finite `USDC.approve` -> Step 3 `setConfig`), never mislabeling EOA TXs as an atomic batch.
   - `Inspect ERC-5792 Payload` toggle: Shows exact Base `wallet_sendCalls` batch payload (`calls[0..2]` + `withAttribution` ERC-8021 suffix).
6. **1-Click Risk Defense Presets & Quantitative Calibration Optimizer:**
   - **Conservative Armor Card:** Sets Trigger `< 1.30`, Target `1.50`, Buffer `$1,500`, `cooldown = 300s`.
   - **Standard Defense Card:** Sets Trigger `< 1.20`, Target `1.35`, Buffer `$1,000`, `cooldown = 600s`.
   - **Degen Parachute Card:** Sets Trigger `< 1.08`, Target `1.15`, Buffer `$500`, `cooldown = 900s`.
   - **Capital Efficiency vs. Safety Curve Optimizer:** Interactive `Target HF` slider (`1.15`–`1.60`, presets `1.20`, `1.35`, `1.50`) + `Position USDC Debt` input (quick pills `$5k/$10k/$25k/$50k` + live `Use My Debt`). Solves `optTriggerHf = optTargetHf * 0.86` and `optBufferNeeded = optDebt * (1 - 0.86)` -> `Apply to Configuration (Steps 2 & 3)` fills form state.
7. **Explicit 3-Step Forms & Independent Revocation Controls (`GuardConsole.tsx`):**
   - **Step 1 Card:** `1. Authorize GIVER on MAG7_SPOKE` (guarded by `8453` + connected/inspected match).
   - **Step 2 Form:** `Max USDC Allowance Granted to ShadowGuard` (`min=10`) -> `2. Approve <X> USDC`.
   - **Step 3 Form:** `Weekend Preset` button (`410400 -> 5400`, clearing holiday), `Thanksgiving 2026 Preset` button (`1795638600 -> 1796002200`), 8 parameter inputs (`targetHf`, `emergencyHf`, `maxPerTx`, `cooldownSec`, `windowStartSec`, `windowEndSec`, `holidayStart`, `holidayEnd`), `Enable automated guardrail` checkbox -> `3. Save Guard Configuration Onchain`.
   - **Manual Execution, Skip Window & Independent Revoke:** `Run Guard Now (Permissionless)`, `Skip Scheduled Window (48h)`, `Full Revoke (3 TXs)` plus **3 independent 1-step revoke controls** (`Disable Guard`, `Zero USDC Allowance`, `Revoke GIVER`) reporting exact partial-revoke progress on failure.
8. **Quarantined Adapters & Read-Only Alerts Preview (`GuardConsole.tsx`):**
   - **Flash-Unwind & Automation / Morpho Cards:** Explicitly badged **`QUARANTINED · NOT DEPLOYED`** (`ShadowGuardFlashRepay.sol`, `ShadowGuardAutomationAdapter.sol`, `MorphoBlueGuardAdapter.sol`); zero write paths wired.
   - **Alerts Section (`Alert Threshold Preview · Read-Only`):** Calls `GET /api/alerts?address=...` to evaluate read-only HF thresholds (`POST /api/alerts` outbound webhook storage/delivery disabled -> HTTP `501`, collecting zero contact/webhook PII).

---

## 5. Page 4 — Gap Log (`/spreads` · [`SpreadsView.tsx`](./web/src/components/SpreadsView.tsx))

1. **Historical Gap Crash Replayer (`Section B`):**
   - Select from `5` preset historic crashes: `DeepSeek AI (-16.8% NVDAc)`, `Yen Carry-Trade (-8.5% NVDAc)`, `Meta Q4 Earnings (-26.4% METAc)`, `SVB Weekend Run (-9.8% AAPLc)`, `Black Monday 1987 (-22.6% SPCXc)`.
   - Inputs: `Collateral Value ($)` (`min=500`, default `12000`), `Borrowed Debt ($ USDC)` (`min=500`, default `7500`), `ShadowGuard Target HF` slider (`1.10–1.50`, default `1.20`), and 3 Timeline Stage buttons (`1. Friday Close`, `2. Weekend Crash`, `3. Monday Snap`).
   - **Worked Example (Default `DeepSeek -16.8% NVDAc` State):** Matches real `NVDAc` Aave V4 reserve parameters from `gate1Reserves` (`CF = 70%`, `maxLiqBonusBps = 10550` -> `5.5%` penalty; `SPCXc` uses `55%` CF & `6.5%` bonus). `$12,000` collateral @ `0.70` / `$7,500` debt -> initial HF `1.12`. Under `-16.8%`: collateral falls to `$9,984`, shocked HF = `0.932` (`LIQUIDATED`, `$412.50` penalty at `5.5%` on `$7,500` debt). `WITH SHADOWGUARD` (`1.20` target): repays `7500 - (9984 × 0.70 / 1.20) = $1,676.00`, keeping HF at `1.20` and saving `$412.50`.
2. **Base 200ms Block-1 Sequence (`Section C`):** Static 3-card walkthrough (`T+0` Chainlink Oracle Unfreeze -> Block-1 `GIVER` Repay -> Remaining Slot Searcher Reverts, explicitly labeled *Illustrative Base Block-1 Execution Timing*).
3. **Empirical Weekend VaR Engine (`Section D`):**
   - Slider (`1.05`–`2.00`, default `1.18`) + 4 Presets (`1.10`, `1.18`, `1.25`, `1.40`). Computes `maxDropTolerancePct = (1 - 1/hf)*100`.
   - Computes real empirical breach probabilities & frequencies directly by interpolating `exceedanceCounts` (`n=1,575` weekends) from `data/gate0-gaps.json` (e.g. at `HF 1.18`: `-15.3%` tolerance, `0 / 1,575` weekends -> `0.02%`; at `HF 1.10`: `-9.1%` tolerance, `4 / 1,575` weekends -> `0.25%`; at `HF 1.15`: `1 / 1,575` -> `0.06%`).
4. **Historical MAG7 Crash Catalog (`Section E`):** Filter pills (`All`, `Crisis`, `Earnings`, `Macro`), liquidation threshold formula (`HF < 1 / (1 - gap)`), and `Replay` button loading that row into Section B.
5. **Live Off-Hours DEX vs. Chainlink Spread Timeline (`Section F`):**
   - Series toggle buttons (`NVDAc`, `AAPLc`, `TSLAc`), `Refresh` button (`GET /api/spreads`, `no-store`, preserves prior state + `Retry` on error).
   - **Provenance & Freshness Strip:** Displays `Samples` count (`4` snapshots as of `2026-12-10`), `Latest` UTC timestamp, `marketSession`, `Oracle Frozen Window` badge, and `STALE SNAPSHOT` badge if `> 2h` old (`Updated Xd Xh ago` when fresh).
   - **Honest Rendering States:** `No Spread Snapshots Available` (0 samples), `All Equity Series Hidden` (0 toggles), `DEX / Oracle Spread Data Unavailable`, `Insufficient History` (single observation renders 3 KPI summary cards instead of a misleading line chart), and **Multi-Point Recharts `LineChart`** (plots strictly `dexVsChainlinkPct` with custom hover tooltip showing DEX Spot, Oracle Price, Session + accessible UTC table below).

---

## 6. Page 5 — Security (`/security` · [`SecurityAuditTerminal.tsx`](./web/src/components/SecurityAuditTerminal.tsx))

1. **Security Header & Prober (`Section A`):**
   - Queries `/api/block` AND `/api/status` cleanly (`checkedBlock`, `contractVerification.verified`, `onchainInvariants`), replacing pre-stamped mocks.
   - Shows **`UNDEPLOYED GUARD`** (`Live Mainnet Checks: 1/4 Verified (Guard Undeployed)`) when `guardAddress === null` (only `INV-3` governance-active `GIVER` on `MAG7_SPOKE` is verified live on Base Mainnet; `INV-1`, `INV-2`, `INV-4` display `UNAVAILABLE / UNVERIFIED ON MAINNET` until `ShadowGuard.sol` is deployed and verified). `Evidence & Docs ->` links to `/docs`.
2. **Invariant Cards (`INV-1` to `INV-4`, `Section B`):** Displays Zero Custody, Bounded Cap (`configs(address)` `maxPerTx` + `USDC.allowance`), Single-USDC Scope (`308` baseline borrowers), and Cooldown (`>= 300s` floor), with real bytecode verification status (`Unconfigured (Pending Mainnet Deploy)` when null—zero Anvil `0x5FbDB231...` placeholders).
3. **Interactive Threat Sandbox (`Section C`):** 4 clickable vector cards (`Flash Loan`, `Overdraw`, `Collateral Theft`, `200ms Sandwich`) -> triggers deterministic rule-simulation trace clearly labeled **`RULE SIMULATION (NOT LIVE TX)`**.
4. **Gas Profiler (`Section D`) & Contract Directory (`Section E`):** Shows labeled Foundry local gas estimates (`executeRepay ~48,500`, `setConfig ~45,200` at current Base gas context) + 4-row contract directory (`ShadowGuard.sol`, `MAG7_SPOKE`, `GIVER_POSITION_MANAGER`, `USDC`) showing `UNVERIFIED ON MAINNET` when undeployed, per-row copy checkmark, and Basescan links.

---

## 7. Page 6 — Protocol Documentation (`/docs` · [`docs/page.tsx`](./web/src/app/docs/page.tsx))

- **10 Whitepaper Chapters, Outline Jump Cards & Interactive Alex Walkthrough (`data-testid="docs-nav-*"`):** Sections 1–10 covering the 24/7 vs 24/5 problem, 3 math equations, security invariants, 3-layer diagram (`/architecture-3-layer.svg` + SVG & PNG download buttons), 7-dimension table, 4 linked Tooling Suite cards, Empirical Evidence table (`C-01..C-08`), FAQ, Base architecture (`Coinbase ADGM B20` tokens, `MAG7_SPOKE` `Reserve 7` USDC, `3 Fuzz + 4 Checks` verified invariants), 60m autonomous discovery specs, `docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md` card, **Section 11 ([`AlexWalkthroughGuide.tsx`](./web/src/components/AlexWalkthroughGuide.tsx) `#alex-guide`)** embedding the interactive 26-step Alex story reader, illustrative `-25%` (`$2,500` approval vs. `$1,500` cap) slider calculator, and 16 edge-case accordions, and CTA footer.

---

## 8. CLI Scripts (`scripts/*.mjs`)

| Script | Purpose & Outputs |
| :--- | :--- |
| [`scripts/verify-status.mjs`](./scripts/verify-status.mjs) | Parses [`docs/STATUS.md`](./docs/STATUS.md) Markdown table rows marked `VERIFIED` and asserts every referenced `evidence/` file exists on disk (checks existence only, not content freshness). |
| [`scripts/find-emojis.mjs`](./scripts/find-emojis.mjs) | Recursively scans `web/src/**/*.ts*` against Unicode emoji ranges to guarantee zero consumer emojis. |
| [`scripts/gate0-gaps.mjs`](./scripts/gate0-gaps.mjs) | Downloads 5 years of Yahoo Finance (with Stooq fallback) daily OHLC data for 7 MAG7 tickers and writes weekend/holiday/overnight exceedance stats to `data/gate0-gaps.json` and `data/gate0-summary.csv`. |
| [`scripts/gate1-spoke-probe.mjs`](./scripts/gate1-spoke-probe.mjs) | Queries live Base `MAG7_SPOKE` reserves, Chainlink feeds, logs from deploy block `51478830`, and anonymized borrower debt/HF distribution into `data/gate1-spoke-probe.json`. |
| [`scripts/gate3-dex-b20.mjs`](./scripts/gate3-dex-b20.mjs) | Fetches `api.coinbase.com/v1/tokenized-stocks` catalog, queries B20 `uiMultiplier` + DexScreener Base pools (`> $10k`), writing `data/coinbase-catalog-all.json` and `data/gate3-dex-b20.json`. |
| [`scripts/regression-tests.mjs`](./scripts/regression-tests.mjs) | Runs `8` zero-dependency regression checks validating security gates, live DEX/oracle epoch parity, privacy (`POST 501` / no webhook leak), non-fabricated spreads, empirical `gate0` VaR, honest `/security` gating, accurate `/docs` facts, and Solidity quarantine rules. |
| [`scripts/review-check.mjs`](./scripts/review-check.mjs) | Harness (`network` | `web-types` | `worker-types` | `build` | `status`) writing structured command output into `evidence/review-*.json` or `evidence/ui-repair-*.json`. |

---

## 9. Complete Borrower Workflow Example ("Alex" Scenario — Non-US Supported Borrower)

Illustrative walkthrough matching Aave V4 `MAG7_SPOKE` math (`USDC` Reserve `7` debt only):

1. **Position & Weekend Exposure (Friday 4:00 PM ET):**
   - Alex deposits `61` `NVDAc` tokens @ `$164.20` (`$10,016.20` collateral value, `70%` collateral factor -> `$7,011.34` risk-weighted collateral) and borrows `$5,850` `USDC` on `MAG7_SPOKE`. Initial `HF = $7,011.34 / $5,850.00 = 1.1985` (`~1.20`).
   - Alex connects a Coinbase Wallet or injected wallet on **Base (`8453`)** (never from a `US` or sanctioned jurisdiction -> `/guard` is geofenced via `HTTP 451`) and holds `$1,500 USDC` idle in their wallet.
2. **Simulation on `/` & `/spreads`:**
   - Under a `-16.8%` weekend gap (`DeepSeek` scenario), Chainlink's 24/5 oracle opens Monday morning at `$136.61`, dropping HF to `0.997` (`< 1.00`, risking a `$321.75` `5.5%` liquidation bonus penalty).
   - Empirical `gate0-gaps.json` shows `-16.8%` exceeds the 5-year `-14.18%` weekend max (`n=1,575`), and ShadowGuard calculates exact repayment to reach `targetHf = 1.35`: `ceil(5850 * (1.35 - 0.997) / 1.35) ≈ $1,529.67`, clamped to Alex's finite cap.
3. **Bounded Configuration on `/guard` (`Pre-Signing Approval Safety Receipt` verified):**
   - After inspecting verified bytecode and confirming Chain ID `8453` + connected/inspected match + checking `safetyConfirmed`:
     - **Step 1:** `MAG7_SPOKE.setUserPositionManager(GIVER_POSITION_MANAGER, true)` (repay-only; zero collateral withdrawal rights).
     - **Step 2:** `USDC.approve(ShadowGuard, 1500e6)` (finite `$1,500 USDC` lifetime cap—zero approval on `NVDAc`).
     - **Step 3:** `ShadowGuard.setConfig({ enabled: true, maxPerTx: 750e6, targetHfAtClose: 1.35e18, emergencyTriggerHf: 1.08e18, cooldownSec: 600, windowStartSec: 410400, windowEndSec: 5400, holidayStart: 0, holidayEnd: 0 })`.
     - *(Smart wallets with EIP-5792 `atomicBatch` combine Steps 1–3 cleanly via `wallet_sendCalls`; standard EOAs execute the explicit 3-step sequence.)*
4. **Outcome & Independent Revocation:**
   - During the weekend/holiday window (or any time `HF < 1.08`), `worker/index.ts` or any caller runs permissionless `executeRepay(Alex)`. `ShadowGuard` transfers only the needed bounded `USDC` (up to `maxPerTx = $750` per cooldown and remaining allowance), approves `GIVER` strictly for that amount, calls `repayOnBehalfOf`, resets `GIVER` allowance to `0`, and refunds any surplus back to Alex.
   - Any time Alex closes or wants to unwind permissions, `/guard` offers 1-click **Full Revoke (3 TXs)** or independent 1-step **Disable Guard**, **Zero USDC Allowance**, and **Revoke GIVER** actions. *(Note: Live mainnet execution awaits deployment of `ShadowGuard.sol`.)*
