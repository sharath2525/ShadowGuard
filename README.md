# ShadowGuard: Non-Custodial Liquidation Defense for Tokenized Stocks on Base

> **"Markets close. Your debt stays open."**
> 
> ShadowGuard is the first programmable risk engine and non-custodial liquidation guardrail designed specifically for tokenized equity money markets on Base. Built for the **Base StocksMaxxing Hackathon** (**Programmable Stock Markets** Track).

[![Base Mainnet](https://img.shields.io/badge/Network-Base%20Mainnet-blue)](https://base.org)
[![Aave V4 Spoke](https://img.shields.io/badge/Aave%20V4-MAG7%20Spoke-purple)](https://aave.com)
[![Next.js 15](https://img.shields.io/badge/Frontend-Next.js%2015-black)](https://nextjs.org)
[![Foundry](https://img.shields.io/badge/Contracts-Foundry-orange)](https://getfoundry.sh)
[![Evidence Verified](https://img.shields.io/badge/Onchain%20Evidence-9%20Claims%20Verified-success)](docs/STATUS.md)

---

## 1. The Core Problem: The 24/7 vs. 24/5 Liquidation Asymmetry

On Base, decentralized lending markets (such as Aave V4 MAG7 Spoke `0x9fb5...AFc5`) allow borrowers to deposit tokenized US stocks (`NVDAc`, `AAPLc`, `TSLAc`) and borrow USDC.

However, tokenized equities operate under an unprecedented **three-layer temporal friction**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               THE 3-LAYER MARKET REALITY                               │
├───────────────────────────────┬───────────────────────────────┬────────────────────────┤
│ Layer 1: Base DEX (24/7)      │ Layer 2: Wall St TradFi (24/5)│ Layer 3: Aave V4 Spoke │
├───────────────────────────────┼───────────────────────────────┼────────────────────────┤
│ • Aerodrome AMM Pools         │ • NASDAQ / NYSE / DTCC        │ • MAG7 Spoke Contract  │
│ • Continuous trading (24/7/365│ • Mon-Fri 9:30 AM - 4:00 PM ET│ • Chainlink Feeds      │
│ • Reprices on weekend news    │ • Trading halts Friday 4 PM ET│ • FROZEN over weekend  │
│ • Thin off-hours liquidity    │ • Swiss bank custody (T+1)    │ • 1-Block Monday snap  │
└───────────────────────────────┴───────────────────────────────┴────────────────────────┘
```

### The Monday Morning Liquidation Cliff
1. **The Weekend Freeze (61.5 Hours):** To prevent low-liquidity flash-loan manipulation on weekend DEXes, Aave V4 freezes Chainlink equity price feeds from Friday 8:00 PM ET to Monday 9:30 AM ET.
2. **The Weekend Repricing:** When geopolitical events, weekend earnings, or macro news occur, token prices drop -10% or -20% on continuous DEX pools.
3. **The Single-Block Snap:** At 9:30 AM ET on Monday, Chainlink updates the oracle price in a **single block**. Borrowers with Health Factors below 1.25 are instantly liquidated before they can open a wallet or submit a transaction.

On Base alone, **308 single-USDC borrowers** currently hold **$7,070,866.47 in debt**, with **62 accounts** residing in the dangerous $HF < 1.30$ zone.

---

## 2. The Defensive Feature Suite

ShadowGuard provides an end-to-end protective ecosystem for tokenized stock borrowers and protocol risk managers:

### 1. 24/7 vs. 24/5 Stock Price Terminal ([`/architecture`](http://localhost:3000/architecture))
* **Real-Time 3-Layer Comparison:** Displays Layer 1 (24/7 DEX Price), Layer 2 (NYSE Friday Close), and Layer 3 (Aave Spoke Frozen Oracle) side-by-side.
* **Spread Divergence Radar:** Automatically calculates DEX vs. Oracle spread percentage and flags divergence with warning badges (`CRITICAL DIVERGENCE`, `WATCH`, `IN SYNC`).
* **Genuine Token Logos:** Loads verified Coinbase/Backed token metadata logos (`stock.iconUrl`) for all Base tokenized equities.
* **Base Contract Copy:** 1-click clipboard copy of Base token contracts.
* **Scope Filters:** Toggle between `Minted Onchain (72)`, `Aave V4 Collateral (8)`, and `All Equities (358)` with 12-item pagination and table/grid views.

### 2. Multi-Asset Portfolio Stress Tester ([`/`](http://localhost:3000))
* **Multi-Collateral Modeling:** Configure multi-asset baskets (e.g. 50 `NVDAc` + 20 `TSLAc` + $8,000 USDC debt).
* **Historical Macro Shock Replays:**
  * **August 2024 Yen Carry-Trade Shock (-8.5%):** Global margin squeeze.
  * **January 2025 DeepSeek AI Shock (-14.2%):** Semiconductor sector drawdown.
  * **October 1987 Black Monday Shock (-22.6%):** Worst single-day market crash.
  * **March 2020 COVID Crash (-12.4%):** Severe liquidity contraction.
* **Real-Time Survival Score:** Instant 0–100% solvency score and exact USDC top-up requirement.

### 3. 1-Click Shield Presets on Guard Console ([`/guard`](http://localhost:3000/guard))
* **Conservative Armor:** Auto-sets defense trigger at **1.35 HF** for maximum treasury safety.
* **Standard Defense:** Triggers at **1.20 HF** for optimal capital balance.
* **Degenerate Edge:** Triggers at **1.08 HF** to maximize leverage while preventing terminal liquidation.
* Automatically sets GIVER authorizations and computed defense buffers with one click.

### 4. Non-Custodial GIVER Repayment Router (`foundry/src/ShadowGuard.sol`)
* **Zero Escrow Custody (`INV-1`):** ShadowGuard holds zero user funds; USDC moves atomically from borrower wallet to the Aave pool during execution.
* **Strict Allowance Caps (`INV-2`):** Keepers can never draw more than the pre-authorized cap configured by the user.
* **Single-USDC Scope (`INV-3`):** Eliminates multi-collateral debt contagion.
* **Execution Cooldowns (`INV-4`):** Rate-limiting prevents rapid-fire keeper transactions.

### 5. In-App Protocol Whitepaper & Architecture Center ([`/docs`](http://localhost:3000/docs))
* Embedded high-resolution vector architecture diagrams with 1-click **SVG** and **PNG** downloads.
* Full mathematical solvency equations ($\Delta P_{\max}$, $D_{\text{repay}}$, Account Health Factor).
* Formally verified security invariants and protocol FAQ.

---

## 3. Architecture & Verification Guarantees

```
web/
├── src/app/
│   ├── page.tsx               # Market Radar & Multi-Asset Stress Tester
│   ├── architecture/page.tsx  # 24/7 vs. 24/5 Tokenized Stock Price Terminal
│   ├── docs/page.tsx          # Technical Documentation & Vector Architecture Diagrams
│   ├── guard/page.tsx         # Guard Console & 1-Click Shield Presets
│   ├── spreads/page.tsx       # Historical 5-Year Weekend Gap Research
│   ├── security/page.tsx      # Onchain Verification Claims & Security Invariants
│   └── api/                   # Server endpoints (/radar, /simulate, /alerts, /block)
foundry/
└── src/
    └── ShadowGuard.sol        # Non-custodial Aave V4 GIVER router
```

### Empirical Onchain Evidence Matrix
In compliance with project operating guidelines, all claims are verified against raw onchain JSON dumps under `evidence/`:

| Claim ID | Verified Fact | Base Onchain Source | Status |
| :--- | :--- | :--- | :---: |
| **C-01** | Core Base Mainnet addresses verified | Spoke & GIVER bytecodes | **VERIFIED** |
| **C-02** | GIVER Position Manager active | Spoke configuration | **VERIFIED** |
| **C-03** | MAG7_SPOKE registered on GIVER | GIVER Position Manager | **VERIFIED** |
| **C-04** | 9 Chainlink 24/5 feeds observed | Spoke Oracle contracts | **VERIFIED** |
| **C-05** | 308 Live borrowers, 100% single-USDC debt | Spoke account telemetry | **VERIFIED** |
| **C-06** | Borrower Health Factor distribution across 5 tiers | Aggregate telemetry | **VERIFIED** |
| **C-07** | 5-Year MAG7 weekend gap dataset ($n=1,575$) | Historical TradFi closes | **VERIFIED** |
| **C-08** | Aerodrome DEX pool liquidity confirmed | Aerodrome AMM pool queries | **VERIFIED** |
| **C-12** | Direct onchain reads take precedence over MCP | Base RPC consensus | **VERIFIED** |

---

## 4. Local Development & Verification

### Prerequisites
* Node.js v20+
* Windows / macOS / Linux

### Run Status Verification
To verify that all 9 empirical claims match evidence files on disk:
```bash
node scripts/verify-status.mjs
```

### Audit for Emojis (Institutional Visual Standards)
To verify that zero consumer emojis exist across the codebase:
```bash
node scripts/find-emojis.mjs
```

### Typecheck & Build
```bash
npm --prefix web run typecheck
npm --prefix web run build
```

### Start Production Server
```bash
npm --prefix web run start
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 5. Hackathon Track Alignment

* **Contest:** Base StocksMaxxing Hackathon
* **Target Track:** **Programmable Stock Markets** ($20,000 Prize Pool)
* **Track Scope:** *"Create net-new stock market primitives, e.g., custom portfolios, indexes, structured products, financing tools, prediction markets, and market infrastructure."*
* **ShadowGuard Deliverable:** A net-new programmable market primitive — non-custodial off-hours liquidation defense and portfolio stress-testing for tokenized equities.

---

## 6. Disclaimer

ShadowGuard is independent experimental risk tooling. It does not provide financial or legal advice. All onchain smart contract interactions should be reviewed independently before mainnet capital deployment.
