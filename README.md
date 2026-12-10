<div align="center">

# ShadowGuard

### Non-Custodial Liquidation Defense & Off-Hours Gap Risk Terminal for Tokenized Stocks on Base

**Built for Base Stocks Maxxing — Track 3: Programmable Stock Markets**

[![Chain: Base 8453](https://img.shields.io/badge/Base-Mainnet%208453-0000FF?style=for-the-badge)](https://basescan.org/address/0x17905Db0e4A3514467539956c084180616AE7B8D)
[![Protocol: Aave V4 MAG7_SPOKE](https://img.shields.io/badge/Aave%20V4-MAG7__SPOKE-15120F?style=for-the-badge)](https://basescan.org/address/0x17905Db0e4A3514467539956c084180616AE7B8D)
[![Solidity 0.8.28](https://img.shields.io/badge/Solidity-0.8.28-363636?style=for-the-badge)](./foundry/src/ShadowGuard.sol)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-15120F?style=for-the-badge)](./web/package.json)
[![Regression Tests: 9/9 PASS](https://img.shields.io/badge/Regression%20Checks-9%2F9%20PASS-0E9A52?style=for-the-badge)](./scripts/regression-tests.mjs)

> **"Markets close. Your debt stays open."**
>
> ShadowGuard monitors **498 Coinbase Tokenized Stocks (`B20` / `*c`)**, compares real-time **24/7 Base DEX liquidity** against **24/5 Chainlink equity feeds**, models opening-bell liquidation VaR across **5 years of market gaps (`n=1,575` weekends)**, and arms **Aave V4 `MAG7_SPOKE`** borrowers with a zero-custody, finite-cap `USDC` repayment guardrail.

[Architecture Specs](./ARCHITECTURE.md) · [Complete Feature Register](./FEATURES.md) · [Verification & Submission Ledger](./PROJECT_STATUS.md)

</div>

---

## Why ShadowGuard Exists

On **Base Mainnet (`8453`)**, tokenized equities issued by **Coinbase Onchain SPV Ltd (ADGM `B20` / ERC-8056 standard)** trade continuously on decentralized exchanges like Aerodrome (`24/7/365`). Meanwhile, Aave V4's **`MAG7_SPOKE`** (`0x17905Db0e4A3514467539956c084180616AE7B8D`) lets borrowers supply eight tokenized stocks (`AAPLc`, `AMZNc`, `GOOGLc`, `METAc`, `MSFTc`, `NVDAc`, `TSLAc`, `SPCXc`) as collateral to borrow single-asset `USDC` (`Reserve ID 7`).

Because US stock markets close overnight, for `~61.5` hours every weekend, and on US holidays, Chainlink pauses its equity oracle updates off-hours to prevent thin-pool manipulation. That creates a **3-Layer Timing Mismatch**:

| Layer | Venue / System | Active Schedule | What Happens Over Weekends & Holidays |
| :--- | :--- | :--- | :--- |
| **Layer 1 · Onchain Token** | Aerodrome DEX & Base ERC-20s | `24/7/365` (Base blocks) | Continuous live price discovery (`~$126.11` live `NVDAc`, `$4.09M` Base pool liquidity) |
| **Layer 2 · Equity Custody** | NYSE / NASDAQ / DTCC + Custody | `24/5` (Closes weekends/holidays) | Regulated equity venues close at Friday settlement & reopen Monday `9:30 AM ET` |
| **Layer 3 · Money Market** | Aave V4 `MAG7_SPOKE` + Chainlink | Frozen off-hours -> snaps at open | Collateral oracle stays frozen off-hours, then reprices in **one single Base block** at market open |

If an equity drops `-8%` to `-24%` between Friday's close and Monday's opening bell, frozen positions look safe all weekend—then plunge below `HF < 1.00` in Block 1 when Chainlink snaps, triggering an instant **`5.5%–6.5%` liquidation bonus penalty** (`maxLiqBonusBps` `10550–10650`).

![ShadowGuard 3-Layer Timing & Defense Architecture](./web/public/architecture-3-layer.svg)

### Live Onchain & Empirical Research Baseline

- **Aave V4 Base Exposure ([`data/gate1-spoke-probe.json`](./data/gate1-spoke-probe.json) & [`.cache/indexer.json`](./.cache/indexer.json)):**
  - Historical probe at block `56607509` (`2026-11-12`): `308 / 308` borrowers held **100% single-asset `USDC` debt** (`$7,070,853.93`), `62` sat below `HF 1.30`, and only `1 / 308` had authorized Aave's repay-only `GIVER` manager.
  - Latest live index snapshot at block `68679135` (`2026-12-10`): **`$11,301,232.55`** `USDC` supplied, **`$8,716,063.20`** `USDC` borrowed, **`498`** tracked Coinbase B20 tokens (**`236`** minted onchain).
- **5-Year Opening Gap History ([`data/gate0-gaps.json`](./data/gate0-gaps.json)):**
  - Across **`1,575` weekend closes** (`2021–2026`): `p95` drop `-2.33%`, `p99` `-4.79%`, max weekend gap **`-14.18%`** (`NVDA`); `1d` overnight gaps reach **`-24.53%`** (`META`).

---

## Core Features Across All 6 App Routes

| Page | Route | Key Capabilities |
| :--- | :--- | :--- |
| **1. Market Radar** | `/` ([`RadarView.tsx`](./web/src/components/RadarView.tsx)) | Live Base RPC gas telemetry & `USDC` utilization KPIs; real-time **Off-Hours DEX vs. Oracle Spread Radar** (live DexScreener Base pools vs. Chainlink—showing `No DEX Pool` / `Unavailable` cleanly without fake spreads); Single-Asset & Multi-Asset Crisis Simulator (`Yen Carry`, `DeepSeek`, `COVID`, `Black Monday`); `498`-token screener with EIP-747 `wallet_watchAsset` & Aerodrome swap links; HF histogram & private Basename/wallet check. |
| **2. Price Terminal** | `/architecture` ([`StockPriceTerminal.tsx`](./web/src/components/StockPriceTerminal.tsx)) | Side-by-side **Layer 1 (`24/7` Aerodrome DEX)** vs. **Layer 2 (Yahoo NYSE/NASDAQ Spot / Market Close)** vs. **Layer 3 (Base Chainlink Oracle)** table & card views; DST-aware `2026–2027` NYSE/NASDAQ holiday & early-close ET clock; live divergence status (`IN SYNC`, `WATCH`, `CRITICAL DIVERGENCE`, or `NO DEX POOL`); `Non-Collateral` LTV labels & `Simulate Gap` deep links. |
| **3. Guard Console** | `/guard` ([`GuardConsole.tsx`](./web/src/components/GuardConsole.tsx)) | **Non-custodial onboarding & permission manager**: live `getPositionData()` + onchain `previewRepay()` explainer (`reasonCode 0..9`), Reserve Coverage Gauge (`min(Wallet USDC, Allowance, maxPerTx)`), Risk Presets & Curve Optimizer, **Pre-Signing Approval Safety Receipt**, Chain ID `8453` + connected-vs-inspected + verified-bytecode gates, capability-aware **EIP-5792 batching** vs. **3-Step EOA Onboarding**, independent 1-step revokes, and read-only Alert Threshold Preview (`GET /api/alerts`). |
| **4. Risk & Gap Lab** | `/spreads` ([`SpreadsView.tsx`](./web/src/components/SpreadsView.tsx)) | **Historical Gap Crash Replayer** using per-reserve `collateralFactorBps` and real `5.5%` / `6.5%` liquidation bonuses; **Empirical Weekend VaR Engine** interpolating `gate0-gaps.json` exceedance probabilities (`n=1,575`); **Live DEX vs. Chainlink Spread Timeline** with 2+ snapshot threshold, staleness badges, and custom UTC hover tooltips. |
| **5. Security & Audits** | `/security` ([`SecurityAuditTerminal.tsx`](./web/src/components/SecurityAuditTerminal.tsx)) | Live `/api/status` & `/api/block` prober verifying `ShadowGuard` bytecode + immutables + `MAG7_SPOKE` `GIVER` status (reporting honest `UNDEPLOYED GUARD` while unconfigured); Deterministic **Threat Sandbox** (`RULE SIMULATION`); Foundry gas table (`~48.5k gas` executeRepay); Basescan contract directory. |
| **6. Protocol Docs** | `/docs` ([`docs/page.tsx`](./web/src/app/docs/page.tsx)) | 10-chapter interactive technical whitepaper: 3-Layer mechanism, Solidity fixed-point repayment math, security invariants, SVG/PNG architecture downloads, Coinbase B20 ADGM / `MAG7_SPOKE` Reserve `7` reference, and FAQ. |

---

## How ShadowGuard Works (User Guide & Security Model)

ShadowGuard is engineered so **user collateral is never at risk**, even if the keeper server or frontend goes completely offline.

### Step-by-Step Usage Walkthrough ("Alex" Example)

1. **Measure Exposure (`/` & `/spreads`):**
   - Suppose Alex holds `61` `NVDAc` on `MAG7_SPOKE` against `$5,850` `USDC` debt (`HF ~1.20` at `$164` or scaled proportionally at live `$126`). Using **Market Radar** and the **Empirical VaR Engine** on `/spreads`, Alex models a weekend gap crash and sees how a `-16.8%` Monday open drops HF below `1.00`, risking a `5.5%` liquidation penalty.
2. **Inspect Permissions Before Signing (`/guard`):**
   - Alex connects Coinbase Wallet or an injected wallet on **Base (`8453`)** *(non-US/permitted jurisdictions; `/guard`, `/api/keeper/*`, and `/api/simulate/*` enforce `HTTP 451` geofencing via CDN edge headers)*.
   - The **Pre-Signing Approval Safety Receipt** displays verified Base Mainnet targets, exact `maxPerTx` (`$750`), cumulative `USDC` cap (`$1,500`), repeated-execution and emergency-trigger (`skipUntil` bypass) disclosures, and requires explicit confirmation.
3. **3 Bounded Non-Custodial Authorizations:**
   - **Step 1 — Repay-Only Manager (`MAG7_SPOKE.setUserPositionManager(GIVER, true)`):** Authorizes Aave V4's governance-approved `GIVER_POSITION_MANAGER` (`0x9E81...5F08`) strictly to call `repayOnBehalfOf`. **Neither `GIVER` nor `ShadowGuard.sol` has borrow or collateral-withdrawal authority.**
   - **Step 2 — Finite USDC Cap (`USDC.approve(ShadowGuard, 1500e6)`):** Grants an exact finite `USDC` allowance (enforced `>= 10 USDC` and capped cleanly in UI—never unlimited `MaxUint256`, and zero approval ever requested on `AAPLc`–`SPCXc` or `ETH`).
   - **Step 3 — Onchain Rules (`ShadowGuard.setConfig(...)`):** Saves `targetHfAtClose`, `emergencyTriggerHf`, `maxPerTx`, `cooldownSec` (`>= 300s`), and UTC weekend/holiday windows (`Smart Wallets` supporting EIP-5792 combine Steps 1–3 cleanly via `wallet_sendCalls`; standard EOAs sign the explicit 3-step sequence).
4. **Autonomous Defense & 1-Click Independent Revocation:**
   - During active windows (or emergency `HF` dips), anyone—including [`worker/index.ts`](./worker/index.ts)—calls permissionless `executeRepay(Alex)`. [`ShadowGuard.sol`](./foundry/src/ShadowGuard.sol) updates `lastExecutedAt` first (CEI), transfers only `needed` `USDC` clamped to `min(needed, maxPerTx, walletBalance, allowance, usdcDebt)`, sets transient `GIVER` approval, repays debt on `MAG7_SPOKE`, resets `GIVER` approval back to `0`, and refunds any delta surplus back to Alex.
   - At any moment, Alex can execute **Full Revoke (3 TXs)** or trigger any single step independently (**Disable Guard**, **Zero USDC Allowance**, or **Revoke GIVER**).

### Security & Safety Guarantees

- **Zero Custody / Zero Fees / Non-Upgradeable Core:** [`ShadowGuard.sol`](./foundry/src/ShadowGuard.sol) holds `0` borrower balances (`INV-1`), resets `GIVER` approval to `0` after every execution (`INV-2`), is strictly bounded to single-`USDC` Reserve `7` borrowers (`INV-3`), and enforces per-borrower cooldowns (`INV-4`).
- **Defense-in-Depth Web Security:** Enforces Base Chain ID `8453` + connected-vs-inspected wallet match + live bytecode/immutable checks before write TXs; strips webhook/PII exposure (`POST /api/alerts` -> `HTTP 501`); enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'` CSP, and `rel="noopener noreferrer"` on external links; attaches ERC-8021 Base Builder Codes cleanly via [`erc8021.ts`](./web/src/lib/erc8021.ts).
- **Quarantined Experimental Modules:** [`ShadowGuardFlashRepay.sol`](./foundry/src/ShadowGuardFlashRepay.sol), [`ShadowGuardAutomationAdapter.sol`](./foundry/src/ShadowGuardAutomationAdapter.sol), and [`MorphoBlueGuardAdapter.sol`](./foundry/src/adapters/MorphoBlueGuardAdapter.sol) carry `@custom:security QUARANTINED` notices and are excluded from [`DeployShadowGuard.s.sol`](./foundry/script/DeployShadowGuard.s.sol) and all runtime write flows.

---

## Honest Runtime & Deployment Status (`2026-12-10`)

- **Verified Working Locally Today:**
  - Live Base Mainnet RPC telemetry (`#68680221`), live DexScreener Aerodrome quotes (`NVDAc` `-0.20%` `IN SYNC`), live Yahoo Finance spot quotes, `498` Coinbase B20 tokens (`236` minted), `4` spread snapshots (`Nov 12`, `Nov 26`, `Dec 8`, `Dec 10`), and empirical `gate0` VaR (`n=1,575`).
  - `web` & `worker` TypeScript checks (`tsc --noEmit`), Next.js production build (`next build` + `next start`), `9/9` regression assertions ([`scripts/regression-tests.mjs`](./scripts/regression-tests.mjs)), emoji scan (`0`), status validator ([`scripts/verify-status.mjs`](./scripts/verify-status.mjs)), HTTP security header probes, and Desktop/Tablet/Mobile browser QA (`0` console errors, `0 px` overflow).
- **Remaining Pre-Mainnet Deployment Steps:**
  - Per [`AGENTS.md`](./AGENTS.md) zero-keys rule, no `.env` or private keys are committed.
  - [`ShadowGuard.sol`](./foundry/src/ShadowGuard.sol) is **not yet deployed on Base Mainnet** (`SHADOW_GUARD_ADDRESS === null`), `NEXT_PUBLIC_BASE_BUILDER_CODE` is unset, and `forge`/`slither` are absent from the local Windows host `PATH` (run Solidity suites on Linux/macOS/WSL/CI; prior `37/37` Foundry + `0` High/Med Slither outputs are archived in [`docs/`](./docs/)).
  - Full **PASS / FAIL / NOT TESTED** ledger, Loom script, X post draft, and Track 3 checklist live in [`PROJECT_STATUS.md`](./PROJECT_STATUS.md).

---

## Quickstart & Local Setup

### Prerequisites
- **Node.js `v20+`** and `npm`
- **Foundry (`forge`)** *(optional for Solidity tests/deployment on Linux/macOS/WSL)*

### 1. Install Workspaces

```bash
npm --prefix web install
npm --prefix worker install
npm --prefix scripts install
```

### 2. Configure Environment (`.env`)

Copy [`.env.example`](./.env.example) to `.env` at repository root:

```dotenv
BASE_RPC_URL=https://mainnet.base.org
NEXT_PUBLIC_BASE_BUILDER_CODE=          # Register at https://base.dev (ERC-8021)
NEXT_PUBLIC_SHADOW_GUARD_ADDRESS=       # Populated after deploying ShadowGuard.sol
SHADOW_GUARD_ADDRESS=
GUARD_DEPLOY_BLOCK=
KEEPER_PRIVATE_KEY=                     # Worker-only executor key (NEVER commit)
MAX_PRIORITY_FEE_GWEI=0.25
```

*(Read-only features, live market pricing, simulations, and security verification work immediately without `.env`; onchain write actions on `/guard` unlock once `SHADOW_GUARD_ADDRESS` is deployed & verified.)*

### 3. Run Application, Worker & Tests

```bash
# Development server (http://localhost:3000)
npm --prefix web run dev

# Production build & server
npm --prefix web run build
npm --prefix web run start

# Background telemetry / keeper worker
npm --prefix worker run catalog-sync    # Refresh Coinbase B20 + Spoke catalog
npm --prefix worker run once            # Single read-only indexer/spreads pass
npm --prefix worker run dev             # Continuous 1m/60m daemon

# Verification checks
npm --prefix web run typecheck
npm --prefix worker run typecheck
node scripts/regression-tests.mjs       # 9 security & authenticity tests
node scripts/verify-status.mjs          # Validates docs/STATUS.md -> evidence/
node scripts/find-emojis.mjs            # Guarantees zero consumer emojis
```

*(On Windows PowerShell with restricted script policies, invoke `npm.cmd` instead of `npm`.)*

---

## Repository Structure

```text
ShadowGuard/
├── .env.example                 # Environment template (RPC, Builder Code, Guard address, Keeper)
├── AGENTS.md                    # Evidence-first & zero-keys engineering rules
├── README.md                    # Overview, features, user guide, security & quickstart (this file)
├── FEATURES.md                  # Page-by-page UI inventory & worked Alex borrower walkthrough
├── ARCHITECTURE.md              # Contracts, Next.js APIs, worker pipelines & math formulas
├── PROJECT_STATUS.md            # Component status, PASS/FAIL/NOT TESTED table & Track 3 assets
├── web/                         # Next.js 15 / React 19 / Wagmi / Viem frontend + 9 APIs + HTTP 451 geofence
├── worker/                      # TypeScript telemetry & keeper daemon (index.ts, cache.ts, constants.ts)
├── foundry/                     # Solidity 0.8.28 core router (ShadowGuard.sol), deploy script & 7 test files
├── scripts/                     # regression-tests.mjs, verify-status.mjs, find-emojis.mjs, gate0/1/3 probes
├── data/                        # Empirical datasets (coinbase-catalog-all.json, gate0-gaps, gate1-spoke-probe)
├── evidence/                    # Machine-readable audit & verification JSON artifacts
└── docs/                        # STATUS.md, AUDIT_PACKET.md, Foundry/Slither logs
```

---

## Compliance & Risk Disclaimer

ShadowGuard is experimental, non-custodial, open-source risk software built for Base (`8453`). It conveys no warranty, is not financial, legal, tax, or investment advice, and has zero affiliation with Base, Coinbase, Aave Labs, or underlying equity issuers. Coinbase Tokenized Stocks (`B20` / `*c`) are ADGM-issued certificates conferring no shareholder voting rights, and access to `/guard`, `/api/keeper/*`, and `/api/simulate/*` is geofenced (`HTTP 451`) in US and restricted jurisdictions via edge CDN headers.
