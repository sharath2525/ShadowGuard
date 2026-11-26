# ShadowGuard: Non-Custodial Liquidation Defense for Tokenized Stocks on Base

> **"Markets close. Your debt stays open."**
>
> ShadowGuard is a non-custodial programmable risk engine and automated USDC debt guardrail for tokenized US equities on Base Mainnet (Chain ID `8453`), targeting the **Aave V4 MAG7 Equities Spoke**. Built for the **Base StocksMaxxing Hackathon** (**Programmable Stock Markets** Track).

[![Base Mainnet](https://img.shields.io/badge/Network-Base%20Mainnet%208453-0000FF)](https://base.org)
[![Aave V4 Spoke](https://img.shields.io/badge/Aave%20V4-MAG7%20Spoke-15120F)](https://basescan.org/address/0x17905Db0e4A3514467539956c084180616AE7B8D)
[![Next.js 15](https://img.shields.io/badge/Frontend-Next.js%2015-15120F)](https://nextjs.org)
[![Foundry](https://img.shields.io/badge/Contracts-Foundry%200.8.28-15120F)](https://getfoundry.sh)
[![Evidence Verified](https://img.shields.io/badge/Onchain%20Evidence-9%20Claims%20Verified-0E9A52)](docs/STATUS.md)

---

## 1. The Core Problem: 24/7 DeFi vs. 24/5 Wall Street

On Base Mainnet, Aave V4's MAG7 Equities Spoke (`0x17905Db0e4A3514467539956c084180616AE7B8D`) lets borrowers deposit Backed Finance B20 ERC-8056 tokenized equities (`NVDAc`, `AAPLc`, `TSLAc`, `MSFTc`, `GOOGLc`, `AMZNc`, `METAc`, `SPCXc`) and borrow native USDC (`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`).

However, tokenized stocks live across three mismatched time layers:

| Layer | Venue / Contract | Trading Schedule | Risk Dynamic |
| :--- | :--- | :--- | :--- |
| **Layer 1: Onchain DEX** | Aerodrome / Base ERC-20s (`24/7/365`) | Continuous 200ms Base blocks | Reprices immediately on weekend/holiday news; shallower off-hours liquidity (`$465k–$1.92M`) |
| **Layer 2: TradFi Custody** | NASDAQ / NYSE / DTCC (`24/5`) | Mon–Fri 9:30 AM – 4:00 PM ET | Trading and Swiss bank mint/burn (`T+1`) halt over weekends & US market holidays |
| **Layer 3: Lending Oracle** | Aave V4 MAG7 Spoke + Chainlink 24/5 feeds | Paused Fri 8:00 PM ET – Mon 9:30 AM ET (`61.5h`) | Valuations stay frozen all weekend, then snap in a **single canonical block** at Monday open |

When weekend macro news pushes Layer 1 DEX prices down `-8%` to `-22%`, Layer 3 Chainlink feeds catch up in Block 1 at Monday open (`9:30 AM ET`), liquidating borrowers under `HF < 1.30` with up to a `5.0%` liquidation bonus penalty before manual intervention is possible.

On Base, onchain Spoke telemetry captured **308 single-USDC borrowers** holding **$7,070,866.47 USDC** in debt, with **62 accounts** below `HF 1.30`.

---

## 2. Complete Platform & Feature Suite

ShadowGuard spans a **6-page Next.js App Router web terminal** (styled in a unified warm editorial fintech system: `#FBF3E1` canvas, `#FFFAF0` cards, `2px #15120F` ink borders, offset shadows, `#0000FF` primary actions), **9 API endpoints**, **3 Solidity smart contracts**, and a **standalone TypeScript keeper/indexer worker**.

### Web Terminal Modules (`web/src/app/` & `web/src/components/`)

1. **Market Radar (`/`, `RadarView.tsx`)**
   - **Base L2 Gas & Keeper Telemetry HUD:** Real-time gas floor, compressed calldata footprint (`~180B`), and sub-cent L2 keeper execution estimates vs Ethereum L1.
   - **4 Live Protocol KPIs:** Aave V4 USDC debt & utilization bar (`$9.12M` supplied / `$7.07M` debt), single-USDC borrower count (`308 / 308`), high-risk account exposure (`62 < 1.30 HF`), and autonomous token universe (`72 Minted Onchain` / `358 Total Catalog` / `8 Aave V4 Collateral`).
   - **Monday Open Gap & Multi-Asset Stress Simulator:** Toggle between **Single-Asset** and **Multi-Asset Portfolio** baskets with `-1%` to `-40%` gap sliders, Health Factor gauge, and 1-click historical crash presets (**Aug 2024 Yen Carry -8.5%**, **Jan 2025 DeepSeek -14.2%**, **Mar 2020 COVID -12.4%**, **Oct 1987 Black Monday -22.6%**).
   - **Off-Hours DEX vs. Oracle Spread Radar:** Asset cards showing DEX spot vs Chainlink oracle divergence with 1-click **Test in Simulator** injection.
   - **358-Stock Base Screener:** Filterable across `All Catalog (358)`, `Minted Onchain (72)`, and `Aave V4 Collateral (8)` with Grid/Table views, sector chips, instant search, genuine Coinbase/Backed logos, and 1-click contract copy.
   - **Borrower Health Factor Distribution & Private Self-Check:** 5-bucket Recharts histogram + metric pills, plus zero-wallet inspection supporting both `0x...` addresses and **Basenames (`name.base.eth`)**.

2. **24/7 vs. 24/5 Tokenized Stock Prices (`/architecture`, `StockPriceTerminal.tsx`)**
   - **Live Market Clock & Monday Open Countdown:** Classifies active NYSE/NASDAQ session (`REGULAR TRADING`, `PRE-MARKET`, `AFTER-HOURS`, `WEEKEND MARKET CLOSED`) in ET with ticking countdown to Monday 9:30 AM ET oracle unfreeze.
   - **3-Layer Equity Comparison Terminal:** Side-by-side Layer 1 (Aerodrome 24/7 spot), Layer 2 (Wall Street close), and Layer 3 (Chainlink Spoke oracle) prices with divergence badges (`CRITICAL DIVERGENCE`, `WATCH`, `IN SYNC`) and honest `NO PRICE DATA` states when a feed is absent.
   - **Table & Grid Modes:** Sector chips, scope tabs, 12-item pagination, contract copy, and 1-click `Simulate Gap` jump links.

3. **Guard Console (`/guard`, `GuardConsole.tsx`)**
   - **Read-Only Position Inspector & Decision Explainer:** Queries live Spoke balances, GIVER authorization status, USDC allowance, Coverage Capacity wells, and `previewRepay()` across all 10 Solidity reason codes (`0..9`), with human-readable RPC error banners & Retry button.
   - **3-Step Non-Custodial Onboarding + ERC-5792 Atomic Batch Inspector:**
     1. Authorize `GIVER_POSITION_MANAGER` (`0x9E81...5F08`) on `MAG7_SPOKE`
     2. Approve bounded USDC allowance to `ShadowGuard`
     3. Configure `setConfig()` window/target parameters (with `WEEKEND_DEFAULT` & `THANKSGIVING_2026` presets), plus JSON payload inspector for Coinbase Smart Wallet `wallet_sendCalls` batching and `ox/erc8021` builder attribution.
   - **1-Click Risk Presets & Curve Optimizer:** `Conservative Armor (1.35 HF)`, `Standard Defense (1.20 HF)`, and `Degenerate Edge (1.08 HF)` presets, paired with an interactive gap/debt Calibration Optimizer that applies parameters directly to Steps 2 & 3.
   - **Manual Overrides, Flash-Unwind Preview & Alerts:** `Skip Next Window`, `Disable Guard`, illustrative `ShadowGuardFlashRepay` calculator (labeled `UNVERIFIED`), Chainlink Automation Adapter telemetry, and webhook alert preference prototype (`/api/alerts`).

4. **Gap Log (`/spreads`, `SpreadsView.tsx`)**
   - **Historical Crash Replayer:** Step-by-step comparative simulation contrasting `WITHOUT DEFENSE` (`5.0%` liquidation penalty) vs `WITH SHADOWGUARD` across shock scenarios.
   - **Base 200ms Canonical Fast-Block MEV Sequence:** `T+0ms` Oracle Push -> `T+40ms` GIVER Repay -> `T+120ms` Searcher Liquidation Reverts (`99.9% Net Capital Saved`).
   - **Empirical VaR Engine & Crash Catalog:** Analyzes `n=1,575` historical weekends and `350` US market holidays alongside a live Recharts `LineChart` spread timeline with toggleable series.

5. **Security (`/security`, `SecurityAuditTerminal.tsx`)**
   - **Live RPC Block & Status Prober:** Queries `/api/block` & `/api/status` with explicit `CHECKING` / `UNAVAILABLE` / live block states.
   - **Onchain Invariant Cards (`INV-1` to `INV-4`) & Interactive EVM Threat Sandbox:** Explores 4 hostile attack vectors (USDC Drain, Overdraw, Off-Window Execution, 200ms Sandwich) in an illustrative EVM execution trace console (`Illustrative Trace · Not a Live Tx`).
   - **Gas Profiler & Contract Directory:** Opcode breakdown (`~48,520 gas`, `$0.00024` at `0.005 Gwei`) and Base contract table (honestly showing `ShadowGuard.sol` as `UNVERIFIED ON MAINNET` / `Foundry Local` unless configured via env).

6. **Protocol Documentation (`/docs`, `web/src/app/docs/page.tsx`)**
   - 10 structured whitepaper chapters covering the 24/7 vs 24/5 conflict, mathematical equations, invariants, `/architecture-3-layer.svg` diagram with SVG & PNG downloads, 7-dimension comparison matrix, cross-linked Tooling Suite cards, Empirical Onchain Evidence table (`C-01`–`C-12`), FAQ, Base native architecture, autonomous discovery pipeline, and reference link to `docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md`.

---

## 3. Repository Structure & Verified Base Contracts

```
d:\BaseStock\
├── web/                              # Next.js 15 App Router frontend & API routes
│   ├── next.config.ts                # Splits .next-dev (dev) vs .next-build (prod)
│   └── src/
│       ├── app/
│       │   ├── page.tsx              # /             Market Radar & Stress Tester
│       │   ├── architecture/page.tsx # /architecture 24/7 vs 24/5 Stock Prices
│       │   ├── guard/page.tsx        # /guard        Guard Console & ERC-5792 Setup
│       │   ├── spreads/page.tsx      # /spreads      Gap Log, Replayer & VaR
│       │   ├── security/page.tsx     # /security     Audit Workstation & Threat Sandbox
│       │   ├── docs/page.tsx         # /docs         Protocol Whitepaper & Diagrams
│       │   └── api/                  # 9 Next.js route handlers (radar, block, position,
│       │                             # simulate, spreads, status, keeper/status,
│       │                             # resolve-basename/[name], alerts)
│       ├── components/               # RadarView, StockPriceTerminal, GuardConsole,
│       │                             # SpreadsView, SecurityAuditTerminal, SiteHeader, Providers
│       └── lib/                      # serverData.ts, contracts.ts, basenames.ts, erc8021.ts
├── foundry/
│   ├── src/
│   │   ├── ShadowGuard.sol                  # Non-custodial GIVER USDC guardrail router
│   │   ├── ShadowGuardAutomationAdapter.sol # Chainlink Automation batch keeper adapter
│   │   └── ShadowGuardFlashRepay.sol        # ERC-3156 self-deleveraging zero-idle-USDC module
│   ├── script/DeployShadowGuard.s.sol
│   └── test/                         # Unit, invariant, and fork tests
├── worker/                           # Standalone TypeScript daemon (--once / --catalog-sync)
│   ├── index.ts                      # Keeper tick (1m), spreads (60m), catalog sync (60m)
│   ├── cache.ts & constants.ts
├── scripts/                          # verify-status.mjs, find-emojis.mjs, review-check.mjs, gate*.mjs
├── data/                             # Coinbase 358-stock catalog, Gate 0/1/3 datasets
├── evidence/                         # Empirical verification JSONs backing docs/STATUS.md
└── docs/                             # STATUS.md, COMPLETE_ARCHITECTURE_AND_FEATURES.md, screenshots
```

### Canonical Base Mainnet (Chain ID 8453) Addresses (`web/src/lib/contracts.ts`)

| Component | Base Mainnet Address | Status |
| :--- | :--- | :--- |
| **MAG7_SPOKE (Aave V4)** | `0x17905Db0e4A3514467539956c084180616AE7B8D` | Verified on Base |
| **GIVER_POSITION_MANAGER** | `0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08` | Verified on Base |
| **TAKER_POSITION_MANAGER** | `0x8481204E528735aF2F3391AD98f36E757A56D695` | Verified on Base |
| **MAG7_SPOKE_ORACLE** | `0xaBaf048fD7675Ea34a84332371ffd5D55E322A47` | Verified on Base |
| **Native USDC (Reserve 7)** | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | Verified on Base |
| **B20_REGISTRY** | `0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD` | Verified on Base |
| **Basenames L2Resolver** | `0xC6d566A56A1aFf6508b41f6c90ff131615583BCD` | Verified on Base |
| **ShadowGuard.sol** | Configured via `SHADOW_GUARD_ADDRESS` | Foundry Local / Not yet deployed on Mainnet |

### Empirical Onchain Evidence Matrix ([docs/STATUS.md](file:///d:/BaseStock/docs/STATUS.md))

| Claim ID | Verified Fact | Evidence File | Status |
| :--- | :--- | :--- | :---: |
| **C-01** | Core Base Mainnet contract bytecodes verified | `evidence/gate1-summary.json` | **VERIFIED** |
| **C-02** | `GIVER_POSITION_MANAGER` active on `MAG7_SPOKE` | `evidence/gate1-summary.json` | **VERIFIED** |
| **C-03** | `MAG7_SPOKE` registered on `GIVER_POSITION_MANAGER` | `evidence/gate1-summary.json` | **VERIFIED** |
| **C-04** | Oracle freshness schedule and 9 Chainlink 24/5 feeds observed | `evidence/gate1-summary.json` | **VERIFIED** |
| **C-05** | 308 live borrowers, 100% single-USDC debt (`$7,070,866.47`) | `evidence/gate1-summary.json` | **VERIFIED** |
| **C-06** | Borrower Health Factor distribution across 5 tiers | `evidence/gate1-summary.json` | **VERIFIED** |
| **C-07** | 5-Year MAG7 weekend (`n=1,575`) & holiday (`n=350`) gap dataset | `evidence/gate0-gaps.json` | **VERIFIED** |
| **C-08** | Aerodrome DEX pool liquidity (`$465k–$1.92M`) confirmed | `evidence/gate3-dex-liquidity.json` | **VERIFIED** |
| **C-12** | Direct onchain RPC precedence confirmed over third-party MCPs | `evidence/gate1-summary.json` | **VERIFIED** |

---

## 4. Local Development & Verification

### Prerequisites
- Node.js v20+
- Optional `.env` copied from `.env.example` (`BASE_RPC_URL`, optional `SHADOW_GUARD_ADDRESS` / `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS`, `NEXT_PUBLIC_BASE_BUILDER_CODE`)

### Run Web Terminal (Recommended)
```bash
npm --prefix web run dev
```
Open [http://localhost:3000](http://localhost:3000).
*(Note: [`web/next.config.ts`](file:///d:/BaseStock/web/next.config.ts) uses `.next-dev` for `dev` and `.next-build` for `build`/`start`. `npm start` requires a completed production `.next-build`, and bare `next build` requires running via `npm --prefix web run build` rather than globally in `PATH`. On Windows, `next build` has previously stalled at `Creating an optimized production build ...` — use `npm --prefix web run dev` for local execution.)*

### Run Worker Sync (Read-Only Modes)
```bash
npm --prefix worker run catalog-sync   # Sync Coinbase 358-stock catalog + Aave Spoke reserves
npm --prefix worker run once           # Run 1 pass of catalog, indexer, spreads & preview check
npm --prefix worker run typecheck
```

### Run Verification Checks
```bash
node scripts/verify-status.mjs         # Validates all 9 VERIFIED claims against evidence/
node scripts/find-emojis.mjs           # Ensures 0 consumer emojis across web/src
npm --prefix web run typecheck         # TypeScript check (tsc --noEmit)
```

---

## 5. Additional Documentation Map
- [FEATURES.md](file:///d:/BaseStock/FEATURES.md) — Complete page-by-page & API feature register
- [ARCHITECTURE.md](file:///d:/BaseStock/ARCHITECTURE.md) — 3-layer mechanics, contracts, APIs, worker & math
- [PROJECT_STATUS.md](file:///d:/BaseStock/PROJECT_STATUS.md) — Current build, verification, and UI completion status
- [CHANGELOG.md](file:///d:/BaseStock/CHANGELOG.md) — Chronological record of releases, hotfixes & UI upgrades
- [KNOWN_ISSUES.md](file:///d:/BaseStock/KNOWN_ISSUES.md) — Honest ledger of open limits & unresolved Windows build constraints
- [UI_GUIDELINES.md](file:///d:/BaseStock/UI_GUIDELINES.md) & [UI_CHANGES.md](file:///d:/BaseStock/UI_CHANGES.md) — Warm editorial fintech design system & all 6-page UI changes
- [docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md](file:///d:/BaseStock/docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md) — Full 13-chapter whitepaper specification

---

## 6. Disclaimer

ShadowGuard is experimental, non-custodial open-source risk tooling on Base (`8453`). It does not provide financial, legal, or investment advice. Backed Finance B20 tokens convey no shareholder voting rights, and mainnet deployments of `ShadowGuard.sol` should undergo an independent external audit prior to capital exposure.
