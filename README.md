<div align="center">

# ShadowGuard

### Tokenized Stock Liquidation Defense & Off-Hours Gap Risk Terminal on Base

**Markets close. Your debt stays open.**

*Built for Base Stocks Maxxing — Track 3: Programmable Stock Markets*

[![Chain: Base 8453](https://img.shields.io/badge/Base-Mainnet%208453-0000FF?style=for-the-badge)](https://basescan.org/address/0x17905Db0e4A3514467539956c084180616AE7B8D)
[![Protocol: Aave V4 MAG7_SPOKE](https://img.shields.io/badge/Aave%20V4-MAG7__SPOKE-15120F?style=for-the-badge)](https://basescan.org/address/0x17905Db0e4A3514467539956c084180616AE7B8D)
[![Solidity 0.8.28](https://img.shields.io/badge/Solidity-0.8.28-363636?style=for-the-badge)](./foundry/src/ShadowGuard.sol)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-15120F?style=for-the-badge)](./web/package.json)
[![Regression Checks: 9/9 PASS](https://img.shields.io/badge/Regression%20Checks-9%2F9%20PASS-0E9A52?style=for-the-badge)](./scripts/regression-tests.mjs)

[Architecture Specs](./ARCHITECTURE.md) · [Complete Feature Register](./FEATURES.md) · [Verification & Submission Ledger](./PROJECT_STATUS.md)

</div>

---

ShadowGuard is a non-custodial risk-monitoring and debt-protection platform for borrowers using tokenized equities as collateral on **Aave V4's `MAG7_SPOKE`** (`0x17905Db0e4A3514467539956c084180616AE7B8D`) on **Base Mainnet (`8453`)**.

It combines **498 Coinbase Tokenized Stocks (`B20` / ERC-8056, `236` minted onchain)**, live Base DEX liquidity pools, traditional stock market reference prices, Chainlink oracle valuations, and empirical 5-year gap-risk simulations so borrowers can measure opening-bell liquidation risk and configure bounded, user-controlled `USDC` repayments.

> **Honest Current Status (`2026-12-10`):** All read-only Base RPC/DexScreener/Yahoo telemetry, empirical VaR simulations, security headers, wallet safety receipts, TypeScript checks, production `next build` / `next start`, and cross-viewport browser QA checks (`0` console errors, `0 px` overflow) pass locally. However, [`ShadowGuard.sol`](./foundry/src/ShadowGuard.sol) is **not yet deployed on Base Mainnet** (`SHADOW_GUARD_ADDRESS === null`), so onchain write paths on `/guard` remain safely disabled until verified deployment. See [PROJECT_STATUS.md](./PROJECT_STATUS.md) for full **PASS / FAIL / NOT TESTED** evidence.

---

## Why ShadowGuard Exists

Traditional US stock markets follow regulated `24/5` trading hours (closing overnight, `~61.5` hours across weekends, and on US holidays). DeFi lending debt remains open `24/7`.

ShadowGuard bridges three distinct views of the same tokenized equity:

| Layer | Venue / Feed | Active Schedule | Behavior & Risk Impact |
| :--- | :--- | :--- | :--- |
| **Layer 1 · 24/7 DEX** | Aerodrome DEX & Base pools | `24/7/365` (Base blocks) | Continuous onchain liquidity & real-time spot discovery (e.g., `$4.09M` `NVDAc` pool depth) |
| **Layer 2 · TradFi Market** | NYSE / NASDAQ + Equity Custody | `24/5` (Closes weekends/holidays) | Regular equity trading closes at Friday settlement and reopens Monday `9:30 AM ET` |
| **Layer 3 · Aave Oracle** | Aave V4 `MAG7_SPOKE` + Chainlink | Frozen off-hours -> snaps at open | Collateral valuation stays frozen off-hours, then reprices in a single update when US markets open |

When negative news pushes off-hours DEX prices down while the lending oracle is frozen, a borrower can look safe all weekend—then drop below `HF 1.00` in a single block at Monday open, incurring a `5.5%–6.5%` liquidation bonus penalty (`maxLiqBonusBps` `10550–10650` on `MAG7_SPOKE`). Missing or stale DEX feeds are explicitly surfaced as **`No DEX Pool` / `Unavailable`**—never masked as `0%` or synthetic spreads.

![ShadowGuard 3-Layer Timing & Defense Architecture](./web/public/architecture-3-layer.svg)

---

## What You Can Do Across All 6 Pages

| Page | Route | Core Capabilities |
| :--- | :--- | :--- |
| **Market Radar** | `/` ([`RadarView.tsx`](./web/src/components/RadarView.tsx)) | Track `498` Coinbase B20 tokens (`236` minted), live Base L2 gas telemetry, Aave `MAG7_SPOKE` USDC pool utilization (`$11.30M` supplied / `$8.72M` debt at block `68679135`), real-time DEX vs. Oracle spreads, Single/Multi-Asset gap simulators, HF histogram, and read-only wallet/Basename checks. |
| **24/7 vs. 24/5 Prices** | `/architecture` ([`StockPriceTerminal.tsx`](./web/src/components/StockPriceTerminal.tsx)) | Compare Layer 1 (`24/7` Aerodrome DEX), Layer 2 (Yahoo NYSE/NASDAQ spot / market close), and Layer 3 (Aave Chainlink oracle) side-by-side with DST-aware `2026–2027` US equity holiday tracking and `IN SYNC` / `CRITICAL DIVERGENCE` / `NO DEX POOL` statuses. |
| **Guard Console** | `/guard` ([`GuardConsole.tsx`](./web/src/components/GuardConsole.tsx)) | Inspect borrower positions (`getPositionData`), preview onchain decisions (`previewRepay` reasons `0..9`), calibrate risk presets/curves, review the **Pre-Signing Approval Safety Receipt**, inspect capability-aware EIP-5792 vs. 3-Step EOA flows, independently revoke permissions, and preview alert thresholds (`GET /api/alerts`). Writes stay gated until a verified guard is deployed. |
| **Gap Log** | `/spreads` ([`SpreadsView.tsx`](./web/src/components/SpreadsView.tsx)) | Replay historical crashes (`DeepSeek`, `Yen Carry`, `Meta Q4`, `SVB`, `Black Monday`) using real Aave reserve LTV & liquidation bonuses (`5.5%` / `6.5%`), inspect empirical weekend VaR (`n=1,575` intervals from [`data/gate0-gaps.json`](./data/gate0-gaps.json)), and view live recorded spread timelines (`4` snapshots). |
| **Security** | `/security` ([`SecurityAuditTerminal.tsx`](./web/src/components/SecurityAuditTerminal.tsx)) | Run live `/api/status` & `/api/block` verification (reporting honest `UNDEPLOYED GUARD` while unconfigured), inspect `INV-1`–`INV-4`, step through deterministic `RULE SIMULATION` attack traces, check Foundry gas estimates, and verify Basescan links. |
| **Docs** | `/docs` ([`docs/page.tsx`](./web/src/app/docs/page.tsx)) | Read the 10-chapter protocol whitepaper covering fixed-point Solidity equations, Coinbase ADGM B20 structure, `MAG7_SPOKE` Reserve `7` USDC details, downloadable SVG/PNG diagrams, empirical datasets, and FAQ. |

---

## How It Works — Alex's Example

Suppose Alex supplies `100 NVDAc` at an illustrative `$200` per share (`$20,000` collateral) on Aave V4 (`70%` simplified collateral factor) and borrows `10,000 USDC` (`Reserve ID 7`). His initial simplified Health Factor is **`1.40`**:

1. **Inspect (`/`):** Alex enters his address or `.base.eth` Basename. ShadowGuard reads his collateral, USDC debt, and Health Factor without requiring a wallet signature.
2. **Stress-Test (`/` & `/spreads`):** Alex models a `-25%` off-hours drop to `$150/share` (`$15,000` collateral). When Chainlink updates at market open, his simplified Health Factor falls to **`1.05`**.
3. **Plan Defense (`/guard`):** Alex sets a `1.20` target Health Factor, a `1,500 USDC` per-execution cap (`maxPerTx`), and a `2,500 USDC` bounded token allowance.
4. **Inspect & Authorize *(after verified contract deployment)*:** Alex verifies Base Chain ID `8453`, matching wallet address, and contract bytecode in the **Pre-Signing Approval Safety Receipt**, then explicitly grants:
   - `GIVER_POSITION_MANAGER` repay-only authorization on `MAG7_SPOKE`,
   - a finite `2,500 USDC` allowance to [`ShadowGuard.sol`](./foundry/src/ShadowGuard.sol), and
   - his custom rules via `setConfig(...)`.
5. **Conditional Execution:** If rules trigger, funds and allowance suffice, and an executor (or [`worker/index.ts`](./worker/index.ts)) submits `executeRepay` cleanly before liquidation, an illustrative **`1,250 USDC`** repayment cuts debt to `8,750 USDC` and restores simplified HF to **`1.20`**.
6. **Verify or Independently Revoke:** Alex can inspect transaction receipts/remaining allowance and either **Disable Guard**, **Zero USDC Allowance**, or **Revoke GIVER** independently at any time.

> *Numbers above are illustrative simplified math, not live quotes or an executed transaction. Repayment is conditional—sufficient wallet funds, contract configuration, market moves, and transaction execution all apply.*

---

## Borrower Permissions & Security Architecture

ShadowGuard takes **zero custody of tokenized equity collateral** (`AAPLc`–`SPCXc` or `ETH`) and requests only narrowly scoped permissions:

| Action | Permission Scope | Built-In Safety Verification |
| :--- | :--- | :--- |
| **Connect Wallet** | Public address discovery only (`coinbaseWallet` + `injected`); zero token spend | Validates **Base Mainnet (`8453`)** and connected-vs-inspected borrower match before writes. |
| **Authorize GIVER** | Permits Aave `GIVER_POSITION_MANAGER` solely to call `repayOnBehalfOf` | Repay-only role on `MAG7_SPOKE`; cannot borrow or withdraw stock collateral. |
| **Approve USDC** | Grants finite `USDC` spending up to remaining allowance (never `MaxUint256`) | UI enforces `>= 10 USDC` & `$25M` max ceiling, verifies spender bytecode/immutables, and warns on repeated executions up to cumulative allowance. |
| **Save Configuration** | Stores per-caller rules (`targetHf`, `emergencyHf`, `maxPerTx`, `cooldown`, windows) | Requires explicit `safetyConfirmed` checkbox; documents emergency trigger bypass of `skipUntil`. |
| **Disable & Revoke** | Stops guard and revokes both permissions (`Full Revoke` or 3 independent 1-step buttons) | Clear partial-revoke progress reporting if a user cancels mid-sequence. |

### Hardened Production Controls
- **Web & API Hardening:** Enforces `X-Frame-Options: DENY`, `frame-ancestors 'none'` CSP, `X-Content-Type-Options: nosniff`, `rel="noopener noreferrer"` on external links, strict Basename regex/length validation, `HTTP 451` geofencing on `/guard`, `/api/keeper/*`, and `/api/simulate/*` using trusted CDN edge headers (`middleware.ts`), and disables unauthenticated webhook PII storage (`POST /api/alerts` -> `HTTP 501`).
- **Quarantined Experimental Contracts:** [`ShadowGuardFlashRepay.sol`](./foundry/src/ShadowGuardFlashRepay.sol), [`ShadowGuardAutomationAdapter.sol`](./foundry/src/ShadowGuardAutomationAdapter.sol), and [`MorphoBlueGuardAdapter.sol`](./foundry/src/adapters/MorphoBlueGuardAdapter.sol) carry `@custom:security QUARANTINED` notices and are excluded from [`DeployShadowGuard.s.sol`](./foundry/script/DeployShadowGuard.s.sol) and all runtime write flows.

---

## Architecture at a Glance

```mermaid
flowchart TD
    S["Base RPC / Aave MAG7_SPOKE / Chainlink / DexScreener / Yahoo / Coinbase B20"] --> W["Node.js Worker (Catalog, Indexer, Spreads, Keeper)"]
    S --> A["Next.js Server Data & APIs (Read-Only RPC + Live Quotes)"]
    W --> C[".cache/ (Tokens, Pool Telemetry, Spread Snapshots)"]
    C --> A
    A --> U["6-Page ShadowGuard Interface (/ , /architecture, /guard, /spreads, /security, /docs)"]
    U --> M["Gap & VaR Risk Simulations + Position Inspection"]
    U --> G["Safety-Gated Guard Setup & Permission Revocation"]
    G -. "Only after verified deployment (Chain 8453)" .-> X["ShadowGuard.sol (Immutable Zero-Fee Router)"]
    K["Permissionless Caller / Keeper (ERC-8021)"] -. "Eligible executeRepay()" .-> X
    X --> V["Aave GIVER Position Manager"]
    V --> L["Aave V4 MAG7_SPOKE (Reserve 7 USDC Repay)"]
```

**Core Stack:** Next.js `15.5`, React `19`, TypeScript, Wagmi, Viem, Recharts, Node.js Worker, Solidity `0.8.28`, Foundry. Detailed code, endpoints, and math live in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

---

## Getting Started

**Requirements:** Node.js `v20+`, `npm`, and outbound network access for live Base RPC/market endpoints *(Foundry `forge` is optional on Linux/macOS/WSL/CI for Solidity suites)*.

### 1. Install Workspaces & Configure `.env`

```bash
npm --prefix web install
npm --prefix worker install
npm --prefix scripts install
```

*(Optional for deployed write flows)* Copy [`.env.example`](./.env.example) to `.env` at repository root and populate `BASE_RPC_URL`, `SHADOW_GUARD_ADDRESS`, `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS`, `GUARD_DEPLOY_BLOCK`, `NEXT_PUBLIC_BASE_BUILDER_CODE`, and server-only `KEEPER_PRIVATE_KEY`. **Never commit `.env` or private keys.**

### 2. Run Web App, Worker & Verification

```bash
# Development server (http://localhost:3000)
npm --prefix web run dev

# Production build & start
npm --prefix web run build
npm --prefix web run start

# Background worker (read-only telemetry & spread snapshots)
npm --prefix worker run catalog-sync
npm --prefix worker run once
npm --prefix worker run dev

# Verification checks
npm --prefix web run typecheck
npm --prefix worker run typecheck
node scripts/regression-tests.mjs       # 9 security, live-pricing & contract quarantine assertions
node scripts/verify-status.mjs          # Validates docs/STATUS.md VERIFIED claims against evidence/
node scripts/find-emojis.mjs            # Ensures 0 consumer emojis in web/src/**/*.ts*
```

*(On Windows PowerShell with restricted script policies, invoke `npm.cmd` instead of `npm`.)*

---

## Empirical Evidence & Limitations

- **Empirical Base Baseline (`2026-11-12`–`2026-12-10`):** Repository snapshots in [`data/`](./data/) and [`evidence/`](./evidence/) cover 5 years of historical weekend/holiday gaps (`n=1,575` weekends) and live Base Spoke reserve/oracle telemetry (`498` tokens, `4` live spread snapshots). Historical artifacts carry timestamps and are never blended across epochs (`gate3` Nov 12 DEX snapshots are blocked whenever live Chainlink RPC is active).
- **Remaining Pre-Submission / Production Requirements:**
  1. Deploy core [`ShadowGuard.sol`](./foundry/src/ShadowGuard.sol) cleanly from a Linux/WSL/CI runner (`DeployShadowGuard.s.sol` only) and verify on Basescan.
  2. Configure `SHADOW_GUARD_ADDRESS`, `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS`, and your ERC-8021 `NEXT_PUBLIC_BASE_BUILDER_CODE`.
  3. Host `web/` with CDN geo headers enabled (`HTTP 451`) and run `worker` continuously before enabling funded accounts.

---

## Documentation

This repository maintains four primary project guides:

- [`README.md`](./README.md) — Overview, features, Alex walkthrough, safety model, and quickstart *(this file)*.
- [`FEATURES.md`](./FEATURES.md) — Exhaustive page-by-page control, simulator, API, and user workflow reference.
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Frontend, backend APIs, smart contracts, worker pipelines, and exact formulas.
- [`PROJECT_STATUS.md`](./PROJECT_STATUS.md) — Current verified functionality, **PASS / FAIL / NOT TESTED** ledger, blockers, Loom script, and Track 3 submission checklist.

---

## Disclaimer

ShadowGuard is experimental, non-custodial open-source software, not investment, financial, legal, or tax advice, and does not guarantee liquidation prevention. Tokenized equities, lending markets, oracles, and smart contracts carry technical and market risks. Always verify deployed contract addresses, bytecode, permissions, and jurisdictional eligibility (`HTTP 451`) prior to using real funds. ShadowGuard is not affiliated with Base, Aave, Coinbase, Chainlink, or underlying equity issuers.
