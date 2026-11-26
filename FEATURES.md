# ShadowGuard Feature Register & Functional Specifications

Complete inventory of every implemented user-facing module, interactive simulator, API endpoint, worker pipeline, verification script, and smart contract primitive in ShadowGuard (Base Chain ID `8453`).

---

## 1. Complete Feature Matrix

| Module / Feature | Route / Location | Key Capabilities | Status |
| :--- | :--- | :--- | :---: |
| **Warm Editorial Fintech Design System & Shell** | `SiteHeader.tsx`, `globals.css`, `layout.tsx` | Unified `#FBF3E1` canvas, `#FFFAF0` cards, `2px #15120F` borders, offset shadows + `-2px` lift, `#0000FF` primary actions, 15s live `/api/block` ticker, Base 8453 wallet switcher, mobile nav drawer, zero emojis | **COMPLETE** |
| **Market Radar & Stress Terminal** | `/` (`RadarView.tsx`) | Base L2 gas HUD, 4 Spoke KPIs, Single & Multi-Asset Monday Gap Simulator, 4 historical shock presets, Off-Hours Spread Radar, 358-Stock Screener (Grid/Table), 5-bucket Borrower HF Distribution (`308` accounts), Basenames self-check | **COMPLETE** |
| **24/7 vs. 24/5 Stock Price Terminal** | `/architecture` (`StockPriceTerminal.tsx`) | Live ET Wall Street session clock, Monday Open countdown, Oracle Mechanics strip, 3-layer equity price comparison (Aerodrome 24/7 vs TradFi Close vs Chainlink Oracle), sector/scope filters, honest `NO PRICE DATA` fallback | **COMPLETE** |
| **Guard Console & ERC-5792 Wizard** | `/guard` (`GuardConsole.tsx`) | Live Spoke & USDC inspector, 10-code `previewRepay()` Decision Explainer, 3-step onboarding, `wallet_sendCalls` JSON batch inspector, 1-click shield presets (`1.35`/`1.20`/`1.08`), Curve Optimizer, Thanksgiving/weekend schedules, manual overrides, Flash-Unwind illustrative estimator, Chainlink adapter telemetry, alerts prototype | **COMPLETE** |
| **Gap Log & Historical Research** | `/spreads` (`SpreadsView.tsx`) | Interactive Historical Crash Replayer (`WITHOUT DEFENSE` vs `WITH SHADOWGUARD`), Base 200ms Block-1 MEV timeline (`T+0ms/40ms/120ms`), Empirical VaR Engine (`n=1,575` weekends, `350` holidays), interactive Crash Catalog, Recharts Spread Timeline | **COMPLETE** |
| **Security & Audit Workstation** | `/security` (`SecurityAuditTerminal.tsx`) | Live `/api/block` & `/api/status` RPC Prober, `INV-1`–`INV-4` Invariant Cards, Interactive EVM Threat Sandbox (`4` vectors + illustrative trace console), Opcode Gas Profiler (`~48,520 gas`), Base Contract Directory | **COMPLETE** |
| **Protocol Whitepaper & Diagrams** | `/docs` (`app/docs/page.tsx`) | 10-chapter documentation hub, interactive Outline jump cards, `/architecture-3-layer.svg` diagram with SVG & PNG downloads, 7-dimension comparison matrix, formulas, linked Tooling Suite cards, Empirical Evidence table | **COMPLETE** |
| **Smart Contract Suite** | `foundry/src/*.sol` | `ShadowGuard.sol`, `ShadowGuardAutomationAdapter.sol`, `ShadowGuardFlashRepay.sol` (Foundry local/fork tested; mainnet deployment configurable via `SHADOW_GUARD_ADDRESS`) | **FOUNDRY TESTED** |
| **Multi-RPC Failover & Root-Safe Loader** | `serverData.ts`, `Providers.tsx`, `basenames.ts` | 5 healthy Base Mainnet RPC fallbacks, sanitized user-facing error handling, dynamic `resolveRootDir()`, non-zero telemetry preservation | **COMPLETE** |
| **Autonomous Worker & Discovery Pipeline** | `worker/index.ts` | 1m borrower indexer & keeper simulation/execution tick, 60m spread logger, 60m Coinbase API + Spoke reserve catalog sync | **COMPLETE** |
| **9 Server API Endpoints** | `web/src/app/api/*` | `/radar`, `/block`, `/position/[address]`, `/simulate/[address]`, `/spreads`, `/status`, `/keeper/status`, `/resolve-basename/[name]`, `/alerts` | **COMPLETE** |

---

## 2. Detailed Feature Specifications by Page & Layer

### Global Navigation, Shell & Data Layer (`SiteHeader.tsx`, `Providers.tsx`, `serverData.ts`, `basenames.ts`, `erc8021.ts`)
- **6-Page Navigation & Live Block Header:** Displays the Base `8453` indicator, routes (`/`, `/architecture`, `/guard`, `/spreads`, `/security`, `/docs`), real-time block number and block age (`(Xs)`) polled every 15s from `/api/block`, stale/error indicator when `age > 30s`, wallet connect button, wrong-chain switcher, and responsive mobile menu drawer.
- **Basenames ENSIP-19 Resolution (`basenames.ts`):** Forward-resolves `.base.eth` and `.eth` domains via Base `L2Resolver` (`0xC6d566A56A1aFf6508b41f6c90ff131615583BCD`) in position lookup forms.
- **ERC-8021 Calldata Builder Attribution (`erc8021.ts`):** Attaches `ox/erc8021` Schema 0 suffixes per write call via `withAttribution()` when `NEXT_PUBLIC_BASE_BUILDER_CODE` is set.
- **Hardened Base RPC Transport:** Uses ordered fallback across `https://base.drpc.org`, `https://base-rpc.publicnode.com`, `https://base-mainnet.public.blastapi.io`, `https://base.gateway.tenderly.co`, and `https://mainnet.base.org` (or custom `BASE_RPC_URL`).

---

### Page 1: Market Radar (`/` — `RadarView.tsx`)
1. **Base L2 Gas & Keeper Telemetry HUD:** Surfaces L2 execution gas metrics (~180B compressed calldata footprint, base fee floor, sub-cent keeper execution comparison vs Ethereum L1).
2. **Macro Spoke KPI Grid (4 Non-Interactive Cards):**
   - Total Aave V4 USDC Debt (`$7,070,866.47` across `$9,116,958.40` supply with utilization bar)
   - Active Borrowers (`308 / 308` `100%` single-USDC debt isolation)
   - High-Risk Accounts (`62` positions with `HF < 1.30`)
   - Tokenized Equities Universe (`72` Minted Onchain / `358` Total Catalog / `8` Aave V4 Collateral) with 60m worker sync indicator.
3. **Monday Open Gap & Multi-Asset Stress Simulator:**
   - Toggle between **Single-Asset** and **Multi-Asset Portfolio** basket modes (add/remove MAG7 stocks with custom shares and USDC debt).
   - Gap severity slider (`-1%` to `-40%`) with preset scenario buttons and 4 historical macro crash cards (**Aug 2024 Yen Carry -8.5%**, **Jan 2025 DeepSeek AI -14.2%**, **Mar 2020 COVID -12.4%**, **Oct 1987 Black Monday -22.6%**).
   - Outputs live post-gap Health Factor gauge, max survivable gap %, survival score, and exact USDC defensive repayment required (`target HF 1.20`).
4. **Off-Hours DEX vs. Oracle Spread Radar:** Interactive lifted asset cards comparing Aerodrome spot price vs Chainlink Spoke feed with divergence badges and 1-click **Test in Simulator** injection.
5. **Base Tokenized Stocks Screener & Markets (`358` Equities):**
   - Scope filters: `All Catalog (358)`, `Minted Onchain (72)`, `Aave V4 Collateral (8)`.
   - Sector filter chips (`AI & Chips`, `Tech Giants`, `Crypto & Disruptive`, `Consumer & EV`, `Healthcare`, etc.), live search input, **Grid** and **Table** toggles, genuine Coinbase/Backed logos (`stock.iconUrl`), 1-click Base contract copy, and pagination (`12`/page Grid, `15`/page Table).
6. **Aave V4 Borrower Health Factor Distribution:** Aggregated Recharts histogram (`< 1.05` `[1]`, `1.05–1.15` `[17]`, `1.15–1.30` `[44]`, `1.30–1.50` `[44]`, `> 1.50` `[202]`), summary pills (`308 Active Borrowers`, `$7.07M USDC Debt`, `Median HF: 1.68`, `62 At-Risk`), accessible data table alternative, and explicit pending/error state if telemetry is syncing.
7. **Private Position Self-Check:** Read-only lookup supporting `0x...` hex addresses and `name.base.eth` Basenames, rendering live Health Factor, USDC debt, wallet coverage buffer, and a direct CTA to `/guard`.

---

### Page 2: 24/7 vs. 24/5 Tokenized Stock Prices (`/architecture` — `StockPriceTerminal.tsx`)
1. **Live Wall Street Session Clock & Countdown:** Computes current US Eastern Time session (`REGULAR TRADING`, `PRE-MARKET`, `AFTER-HOURS`, `WEEKEND MARKET CLOSED`) and live ticking countdown (`Xd Xh Xm to Monday Open (9:30 AM ET)`).
2. **4-Column Session Wells & Oracle Mechanics Strip:** Explains current Wall Street status alongside Layer 1 (`24/7 DEX`), Layer 2 (`TradFi Market`), Layer 3 (`Aave V4 Oracle`), plus Chainlink heartbeat (`24h`) and deviation threshold (`0.50%`).
3. **3-Layer Stock Price Directory (`358` Assets):**
   - Compares **Layer 1 (Aerodrome 24/7 Spot)**, **Layer 2 (TradFi Close)**, and **Layer 3 (Chainlink Oracle)** with spread divergence badges (`CRITICAL DIVERGENCE >= 5%`, `WATCH >= 2%`, `IN SYNC`).
   - Displays honest `—` / `NO PRICE DATA` states for assets without active onchain DEX pools or Chainlink oracle feeds rather than fabricating numbers.
   - Includes scope tabs (`Minted on Base`, `Aave V4 Collateral`, `All Equities`), sector chips, ticker/company search, Grid & Table toggle, 1-click contract copy, pagination, and `Simulate Gap` shortcut to `/`.

---

### Page 3: Guard Console (`/guard` — `GuardConsole.tsx`)
1. **Read-Only Borrower Inspector & Decision Explainer:** Loads any `0x...` or `.base.eth` account via `/api/position/[address]`, renders Coverage Capacity wells, USDC debt/allowance/GIVER status, all 10 `previewRepay()` Solidity reason codes (`0..9`), and a sanitized RPC error notice with a **Retry** button on transport timeout.
2. **3-Step Non-Custodial Onboarding & ERC-5792 Batch Inspector:**
   - **Step 1:** `MAG7_SPOKE.setUserPositionManager(GIVER_POSITION_MANAGER, true)`
   - **Step 2:** `USDC.approve(ShadowGuard, maxAllowance)`
   - **Step 3:** `ShadowGuard.setConfig(...)` supporting weekly schedules (`WEEKEND_DEFAULT`) and holiday windows (`THANKSGIVING_2026`).
   - **ERC-5792 Payload Inspector:** Displays formatted `wallet_sendCalls` atomic 3-call JSON payload for Coinbase Smart Wallet passkey signing and Base Paymaster sponsorship compatibility.
3. **1-Click Risk Presets & Curve Optimizer:**
   - Keyboard-accessible lifted cards for **Conservative Armor (`1.35 HF`)**, **Standard Defense (`1.20 HF`)**, and **Degenerate Edge (`1.08 HF`)**.
   - **Curve Optimizer:** Interactive gap slider (`-2%` to `-40%`), debt preset selector, survivable flash-crash telemetry, required pre-authorized USDC buffer, capital efficiency score, and **Apply to Configuration** sync back into Steps 2 & 3.
4. **Manual Actions, Flash-Unwind Prototype & Alerts:**
   - Manual `executeRepay()`, `skipNextWindow()`, and `disable()` controls (disabled cleanly when `ShadowGuard` address is unset, with inline explanation).
   - **Flash-Unwind (`ShadowGuardFlashRepay`) Estimator:** Explicitly marked `UNVERIFIED` / illustrative for `$0` idle USDC scenarios.
   - **Chainlink Automation Adapter & Alerts Prototype:** Displays adapter monitoring telemetry from `/api/keeper/status` and volatile webhook preference form backed by `/api/alerts`.

---

### Page 4: Gap Log (`/spreads` — `SpreadsView.tsx`)
1. **Interactive Historical Crash Replayer:** Step-by-step stage timeline contrasting `WITHOUT DEFENSE` (`5.0%` liquidation bonus penalty + forced seizure) vs `WITH SHADOWGUARD` across shock scenarios, with stage-aware mechanism trace.
2. **Base 200ms Canonical Fast-Block MEV Timeline:** `T+0ms` (Oracle push) -> `T+40ms` (GIVER `executeRepay()`) -> `T+120ms` (Searcher liquidation reverts) highlighting `99.9% Net Capital Saved`.
3. **Empirical VaR Risk Engine:** Configurable confidence/target HF slider calibrated against 5-year historical equity gaps (`n=1,575` weekends, `350` US market holidays).
4. **Crash Catalog & Recharts Spread Timeline:** Interactive row-selectable historical crash table and Recharts `LineChart` with series toggles and accessible table readout.

---

### Page 5: Security (`/security` — `SecurityAuditTerminal.tsx`)
1. **Live Onchain RPC & Block Prober:** Manual `Run Live Onchain Audit` trigger calling `/api/block` & `/api/status` with `CHECKING`, `UNAVAILABLE`, and live block indicators.
2. **Protocol Security Invariants (`INV-1` to `INV-4`):** Non-interactive ink-bordered cards detailing Zero Custody, Bounded Cap, Single-USDC Scope, and Cooldown & Window checks.
3. **Interactive EVM Threat Sandbox (`4` Vectors):** Clickable lifted cards for Unauthorized USDC Drain, Overdraw Exploitation, Off-Window Execution, and 200ms Fast-Block Sandwich, paired with a `#0A0D14` execution trace console clearly marked `Illustrative Trace · Not a Live Tx`.
4. **Gas Profiler & Contract Directory:** Opcode cost breakdown (`~48,520 gas`, `$0.00024` at `0.005 Gwei`) and Base contract table with Basescan links, per-row copy checkmark feedback, and honest `UNVERIFIED ON MAINNET` / `Foundry Local` status for `ShadowGuard.sol` when undeployed.

---

### Page 6: Protocol Documentation (`/docs` — `web/src/app/docs/page.tsx`)
1. **10-Chapter Whitepaper Hub & Interactive Outline:** Lifted jump cards (`data-testid="docs-nav-*"`) navigating chapters 1–10 (`#problem-statement` through `#master-architecture`).
2. **Vector Architecture Diagram & Matrix:** Embeds `/architecture-3-layer.svg` with direct **SVG** and **PNG** download buttons plus a 7-dimension 3-Layer comparison matrix.
3. **Linked Tooling Cards, Evidence Matrix & Base Specs:** Interactive links to `/architecture`, `/`, `/spreads`, and `/guard`, the 9-claim Empirical Evidence table (`C-01`–`C-12`), protocol FAQ, Base L2 + autonomous 60m token discovery deep-dives, and cross-reference to `docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md`.

---

## 3. Smart Contracts (`foundry/`) & Background Worker (`worker/`)

- **`ShadowGuard.sol`:** Non-custodial, zero-fee, reentrancy-guarded USDC debt guardrail with packed 3-slot `GuardConfig`, weekly/holiday schedule math, dust check (`MIN_REPAY = 10e6`), `previewRepay()`, `executeRepay()`, `skipNextWindow()`, and `disable()`.
- **`ShadowGuardAutomationAdapter.sol`:** Chainlink Automation registry wrapper scanning up to 10 registered borrowers per `checkUpkeep` batch.
- **`ShadowGuardFlashRepay.sol`:** ERC-3156 flash-repay prototype swapping freed collateral on Aerodrome to repay debt with `$0` idle USDC.
- **Foundry Test Suite (`foundry/test/`):** Unit tests (`ShadowGuard.t.sol`, `ShadowGuardAutomation.t.sol`, `ShadowGuardFlashRepay.t.sol`, `MorphoBlueGuardAdapter.t.sol`), invariant fuzzing (`ShadowGuardInvariant.t.sol`), and fork tests (`Gate2GiverSmoke.t.sol`, `ShadowGuardCobaltFork.t.sol`).
- **Worker Daemon (`worker/index.ts`):** `syncStockCatalog()` (60m), `syncIndexer()` & `runKeeperTick()` (1m, simulates before broadcast + ERC-8021 attribution + priority-fee cap), and `collectSpreadSnapshot()` (60m).
