# ShadowGuard Feature Register & Functional Specifications

This document catalogs every user-facing feature, mathematical simulator, and smart contract capability implemented in ShadowGuard for the Base **Programmable Stock Markets** track.

---

## Complete Feature Matrix

| Feature | Category | Route | User Benefit | Status |
| :--- | :--- | :--- | :--- | :---: |
| **24/7 vs. 24/5 Stock Price Terminal** | Market Terminal | `/architecture` | Real-time price tracking comparing 24/7 DEX, 24/5 NYSE close, and frozen Aave Spoke oracles with live divergence badges. | **COMPLETE** |
| **Off-Hours DEX vs Oracle Spread Radar** | Risk Radar | `/` & `/architecture` | Early warning system alerting borrowers to weekend divergence before Monday opening liquidations. | **COMPLETE** |
| **Multi-Asset Portfolio Stress Tester** | Risk Simulator | `/` | Model multi-collateral portfolios (e.g. 50 NVDAc + 20 TSLAc + $8k debt) against historical macro shocks with survival scores. | **COMPLETE** |
| **1-Click Shield Presets** | Liquidation Defense | `/guard` | Instant preset buttons (Conservative Armor, Standard Defense, Degenerate Edge) that auto-configure HF thresholds and USDC caps. | **COMPLETE** |
| **Interactive Monday Open Gap Simulator** | Risk Simulator | `/` & `/guard` | Real-time slider simulating -2% to -40% price gaps, showing post-gap HF and exact USDC defense requirement. | **COMPLETE** |
| **358 Tokenized Equities Screener** | Market Screener | `/` & `/architecture` | Full catalog of Base tokenized stocks with pagination, sector chips, search, Base contract copy, and genuine token logos. | **COMPLETE** |
| **Non-Custodial USDC Guardrail Router** | Smart Contract | `foundry/src/` | Pure repayment router via Aave V4 GIVER Position Manager (`0x9E81...5F08`) with zero escrow custody. | **COMPLETE** |
| **Protocol Documentation & Diagrams** | Documentation | `/docs` | Complete technical whitepaper with embedded SVG/PNG architecture diagrams, invariants, formulas, and verified claims. | **COMPLETE** |
| **Historical Gap Research & Distributions** | Market Research | `/spreads` | 5-year empirical distribution of 1,575 weekend and 350 holiday opening gaps across MAG7 equities. | **COMPLETE** |
| **Atomic Smart Wallet Onboarding** | Smart Wallet | `/guard` | One-click transaction bundling via ERC-7821 for supported smart wallets (GIVER authorization + approval + guard setup). | **COMPLETE** |
| **Automated Risk Alerts & Webhooks** | Alerting | `/api/alerts` | Webhook preferences for weekend close notifications and imminent danger alerts when HF < 1.15. | **COMPLETE** |
| **Security Disclosures & Invariants** | Security | `/security` | Live verification status of 9 empirical onchain claims and formal definitions of INV-1 through INV-4. | **COMPLETE** |

---

## Detailed Feature Specifications

### 1. 24/7 vs. 24/5 Tokenized Stock Price Terminal (`/architecture`)
* **Core Purpose:** Visualizes the temporal friction between continuous onchain markets and traditional banking hours.
* **Key Capabilities:**
  * Displays all 3 price layers side-by-side: **Layer 1** (Aerodrome/Uniswap DEX 24/7 price), **Layer 2** (Wall Street Friday close), and **Layer 3** (Aave V4 Spoke Chainlink frozen oracle).
  * Calculates real-time **DEX vs. Oracle Spread %**.
  * Dynamic divergence status badges: `CRITICAL DIVERGENCE` (spread $\ge 5\%$), `WATCH` ($2\% \le \text{spread} < 5\%$), and `IN SYNC` ($\text{spread} < 2\%$).
  * Genuine token logos (`stock.iconUrl`) from Coinbase/Backed asset metadata with monogram fallbacks.
  * Base token contract address with 1-click clipboard copy.
  * 1-Click `Simulate Gap` CTA directly injecting selected asset parameters into the risk simulator.
  * Scope filters: `Minted Onchain (72)`, `Aave V4 Collateral (8)`, `All Equities (358)`.
  * Grid and Table view toggles with 12-item pagination and instant ticker search.

### 2. Multi-Asset Portfolio Stress Tester (`/`)
* **Core Purpose:** Empowers borrowers to stress-test complex, multi-collateral lending portfolios against real-world market crashes.
* **Key Capabilities:**
  * Add and remove multiple tokenized stock collateral holdings (e.g. 50 `NVDAc` + 20 `TSLAc` + 10 `AAPLc`) with custom USDC debt.
  * **Historical Macro Shock Replays:**
    * **August 2024 Yen Carry-Trade Shock (-8.5%):** Nikkei crash and global margin contraction.
    * **January 2025 DeepSeek AI Shock (-14.2%):** Major tech and semiconductor sell-off.
    * **October 1987 Black Monday Shock (-22.6%):** Worst single-day market collapse in modern history.
    * **March 2020 COVID Market Crash (-12.4%):** Global liquidity squeeze.
  * Computes **Post-Shock Health Factor** and visual **Survival Score (0%–100%)**.
  * Shows exact liquidation threshold and required USDC buffer to maintain solvency.

### 3. 1-Click Shield Presets on Guard Console (`/guard`)
* **Core Purpose:** Eliminates manual solvency math by offering institutional risk profiles with a single click.
* **Preset Profiles:**
  * **Conservative Armor:** Pre-authorizes repayment if HF drops below **1.35**. Provides a wide safety margin suitable for institutional treasuries and risk-averse borrowers.
  * **Standard Defense:** Triggers at **1.20 HF**. The optimal balance of capital efficiency and weekend liquidation protection.
  * **Degenerate Edge:** Triggers at **1.08 HF**. Maximum capital leverage; only intervenes to prevent final collateral seizure.
* Automatically updates target Health Factor, repayment buffer, and USDC allowance cap in the guard setup workflow.

### 4. Interactive Monday Open Gap Simulator (`/` and `/guard`)
* **Core Purpose:** Models the single-block oracle snap when Wall Street opens at 9:30 AM ET on Monday.
* **Key Capabilities:**
  * Interactive price gap slider from **-2% to -40%**.
  * Real-time calculation of post-gap account Health Factor.
  * Instant calculation of the exact defensive repayment ($D_{\text{repay}}$) required to restore HF to safe territory ($HF \ge 1.20$).
  * Dynamic visual health gauge transitioning from green (Safe) to amber (Warning) to red (Liquidatable).

### 5. Non-Custodial USDC Guardrail Router (`foundry/src/ShadowGuard.sol`)
* **Core Purpose:** Automates partial debt repayment on Monday opening without requiring custodial escrow of borrower assets.
* **Architectural Guarantees:**
  * Interacts with Aave V4's native `GIVER_POSITION_MANAGER` (`0x9E81...5F08`).
  * Enforces **INV-1 (Zero Custody)**: USDC is transferred atomically from borrower wallet to the Spoke pool. ShadowGuard never retains a token balance.
  * Enforces **INV-2 (Bounded Cap)**: Repayment amount is strictly capped by the borrower's pre-approved limit.
  * Enforces **INV-3 (Single-USDC Scope)**: Only single-debt USDC borrowers are routed, preventing multi-asset liquidation contagion.
  * Enforces **INV-4 (Rate-Limiting Cooldown)**: Enforces cooldown intervals between consecutive executions to prevent execution spam.

### 6. Protocol Documentation & Embedded Vector Architecture (`/docs`)
* **Core Purpose:** Institutional technical transparency and whitepaper reference.
* **Content:**
  * Embedded high-resolution vector architecture diagrams with 1-click SVG and PNG downloads.
  * Full 7-dimension comparison matrix across all 3 layers.
  * Formal mathematical equations for Health Factor, maximum survivable gap ($\Delta P_{\max}$), and repayment requirement ($D_{\text{repay}}$).
  * Smart contract security invariants (`INV-1` to `INV-4`).
  * Complete empirical onchain evidence table with verified claim IDs (`C-01` to `C-12`).
  * Protocol FAQ addressing flash-loan immunity and non-custodial safety.
