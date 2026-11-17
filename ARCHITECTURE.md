# ShadowGuard System Architecture

ShadowGuard is non-custodial risk and liquidation defense infrastructure designed specifically for tokenized equity money markets on Base (Aave V4 MAG7 Spoke).

---

## 1. High-Level Architectural Diagram

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               THE 3-LAYER MARKET REALITY                               │
└────────────────────────────────────────────────────────────────────────────────────────┘

  LAYER 1: ONCHAIN DEX (24/7/365)        LAYER 2: WALL ST TRADFI (24/5)        LAYER 3: AAVE V4 SPOKE (24/5 FROZEN)
  ┌──────────────────────────────┐       ┌────────────────────────────┐        ┌──────────────────────────────────┐
  │  Base ERC-20 Tokens (B20)    │       │  NASDAQ / NYSE / DTCC      │        │  Aave V4 Spoke (0x9fb5...AFc5)   │
  │  Continuous AMM Pools        │       │  Swiss Vault Custody       │        │  Chainlink 24/5 Feeds            │
  │  Reprices on weekend news    │       │  Closes Friday 4:00 PM ET  │        │  Frozen Fri 8 PM - Mon 9:30 AM   │
  └──────────────┬───────────────┘       └─────────────┬──────────────┘        └────────────────┬─────────────────┘
                 │                                     │                                        │
                 ▼                                     ▼                                        ▼
  ┌───────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
  │                                     SHADOWGUARD DEFENSE ENGINE                                                │
  ├───────────────────────────────────────────────────────────────────────────────────────────────────────────────┤
  │                                                                                                               │
  │  1. Early Warning Spread Radar          2. Multi-Asset Stress Tester       3. 1-Click Shield Presets          │
  │     Tracks DEX vs. Oracle Divergence       Simulates historical shocks        Conservative / Standard / Edge  │
  │     Flags Monday opening cliff risk        Computes survival score            Auto-calculates USDC buffer     │
  │                                                                                                               │
  └──────────────────────────────────────────────────────┬────────────────────────────────────────────────────────┘
                                                         │
                                                         ▼
                                          ┌─────────────────────────────┐
                                          │     SHADOWGUARD ROUTER      │
                                          │   (foundry/ShadowGuard.sol) │
                                          └──────────────┬──────────────┘
                                                         │
                                  Atomically triggers repayment via GIVER
                                  (INV-1: Zero Custody | INV-2: Bounded Cap)
                                                         │
                                                         ▼
                                          ┌─────────────────────────────┐
                                          │   AAVE V4 GIVER MANAGER     │
                                          │      (0x9E81...5F08)        │
                                          └──────────────┬──────────────┘
                                                         │
                                  Restores borrower HF >= 1.20 in Block 1
                                                         │
                                                         ▼
                                          ┌─────────────────────────────┐
                                          │    BORROWER POSITION SAVED  │
                                          │    Liquidation Prevented    │
                                          └─────────────────────────────┘
```

---

## 2. The 3-Layer Financial Mechanics

Tokenized equities introduce an unprecedented temporal mismatch between continuous blockchain trading and physical asset clearing. ShadowGuard bridges these layers:

### Layer 1: Continuous Onchain Token Layer (Base L2 · 24/7/365)
* **Underlying:** Backed Finance B20 token contracts deployed on Base (`NVDAc`, `AAPLc`, `TSLAc`, `GOOGLc`, etc.).
* **Trading Venue:** Aerodrome AMM and Uniswap V3 decentralized exchange pools.
* **Pricing Dynamics:** Trades 24 hours a day, 7 days a week, 365 days a year. When major macroeconomic announcements or weekend news occur, token prices move instantly onchain.
* **Vulnerability:** Weekend DEX pool depth is relatively shallow ($10,000–$50,000), making pools vulnerable to temporary volatility, but providing an invaluable early price-discovery signal.

### Layer 2: Institutional Physical Custody (Wall Street & DTCC · 24/5)
* **Underlying:** Real-world equity shares held in bankruptcy-remote Swiss bank custody (InCore Bank, Maerki Baumann & Co).
* **Trading Venue:** Traditional equity exchanges (NASDAQ, NYSE) cleared by the Depository Trust & Clearing Corporation (DTCC).
* **Operating Hours:** Monday 9:30 AM to Friday 4:00 PM ET.
* **Settlement:** T+1 delivery-versus-payment. No new token minting or burning can take place while banking rails are closed over the weekend.

### Layer 3: Money Market Lending & Price Oracles (Aave V4 Spoke · 24/5 Frozen)
* **Lending Hub:** Aave V4 MAG7 Spoke contract (`0x9fb5...AFc5`) deployed on Base.
* **Oracle Feeds:** Institutional Chainlink tokenized stock price feeds.
* **Frozen Feed Policy:** To protect the protocol from low-liquidity flash-loan manipulation on weekends, Chainlink feeds freeze at Friday 8:00 PM ET and remain unchanged until Monday 9:30 AM ET.
* **The Monday Opening Cliff:** When Wall Street opens on Monday, Chainlink updates the oracle price in a **single block**. If a token has dropped -10% or -15% over the weekend, borrowers whose Health Factor was below 1.20 are instantly liquidated without warning.

---

## 3. Smart Contract Architecture & Invariants

The ShadowGuard contract suite resides in `foundry/src/` and interfaces with Aave V4 governance primitives.

### Core Contract: `ShadowGuard.sol`
* **Non-Custodial Design:** Operates purely as a conditional repayment router. It does not hold user collateral, tokens, or USDC in escrow.
* **GIVER Position Manager Integration:** Utilizes Aave V4's `GIVER_POSITION_MANAGER` (`0x9E81...5F08`). Borrowers grant approval to GIVER once, which permits repayments on their behalf while strictly forbidding unauthorized borrows or collateral withdrawals.

### Formally Enforced Invariants

| Invariant | Formal Definition | Description |
| :--- | :--- | :--- |
| **INV-1: Zero Custody** | `token.balanceOf(address(this)) == 0` | The contract ends every transaction with zero residual USDC. Funds transfer atomically from the borrower wallet directly to the Aave pool. |
| **INV-2: Bounded Cap** | `repayAmount <= userAuthorizedCap` | The keeper or automation network can never draw more USDC than the explicit allowance cap configured by the user. |
| **INV-3: Single-USDC Scope** | `debtAssetCount == 1 && debtAsset == USDC` | Repayment logic strictly enforces single-debt USDC profiles, preventing collateral contagion across complex debt compositions. |
| **INV-4: Execution Cooldown** | `block.timestamp >= lastExecution[user] + cooldownSec` | Enforces rate-limiting to prevent reentrancy and multiple rapid keeper calls in a single volatile epoch. |

---

## 4. Mathematical Solvency Model

ShadowGuard calculates borrower solvency using onchain Spoke collateral parameters and ERC-8056 corporate action share multipliers:

### 1. Account Health Factor (HF)
$$\text{HF} = \frac{\sum_{i} \left( \text{Collateral}_i \times \text{Price}_i \times \text{Multiplier}_i \times \text{CF}_i \right)}{\text{Total USDC Debt}}$$

Where:
* $\text{CF}_i$ = Collateral Factor (Liquidation Threshold) for asset $i$ (e.g., 70% for NVDAc, 78% for AAPLc).
* $\text{Multiplier}_i$ = Corporate action adjustment factor (ERC-8056).

### 2. Maximum Survivable Price Gap ($\Delta P_{\max}$)
$$\Delta P_{\max} = 1 - \frac{1.00}{\text{HF}_{\text{current}}}$$

* A position at **HF 1.15** can only withstand a **-13.04%** price decline before liquidation.
* A position at **HF 1.08** is liquidated on any drop exceeding **-7.41%**.

### 3. Required Defensive Repayment ($D_{\text{repay}}$)
$$D_{\text{repay}} = \text{Total Debt} - \frac{\text{Collateral}_{\text{shocked}} \times \text{CF}}{\text{HF}_{\text{target}}}$$

When a Monday opening gap drops HF below the user's defense threshold, ShadowGuard repays exactly $D_{\text{repay}}$ (bounded by `authorizedCap`) to restore solvency to $\text{HF}_{\text{target}}$ (e.g. 1.20) in block 1.

---

## 5. Web Application Architecture

Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Viem**, and **Wagmi**.

```
web/src/
├── app/
│   ├── layout.tsx              # Root shell, font loaders, Wagmi & React Query providers
│   ├── page.tsx                # Market Radar & Multi-Asset Portfolio Stress Tester
│   ├── architecture/page.tsx   # 24/7 vs. 24/5 Tokenized Stock Price Terminal
│   ├── docs/page.tsx           # Full Protocol Documentation & Architecture Diagrams
│   ├── guard/page.tsx          # Guard Console & 1-Click Shield Presets
│   ├── spreads/page.tsx        # Historical Off-Hours Gap Research & Distributions
│   ├── security/page.tsx       # Onchain Verification Claims & Security Invariants
│   └── api/                    # Dynamic server endpoints (/radar, /simulate, /alerts, /block)
├── components/
│   ├── StockPriceTerminal.tsx  # 24/7 vs. 24/5 Terminal with logos, spreads & contract copy
│   ├── RadarView.tsx           # Collateral reserves, Health Factor radar, Stress Tester
│   ├── GuardConsole.tsx        # 1-Click Shield presets, GIVER setup, simulation preview
│   ├── LayerArchitectureView.tsx# The 3-Layer live price tracking table
│   └── SiteHeader.tsx          # Institutional navigation header
└── lib/
    ├── serverData.ts           # Onchain RPC aggregators, B20 catalogs & pricing feeds
    ├── contracts.ts            # Contract addresses, ABIs, and shield preset configs
    └── erc8021.ts              # Base builder attribution helpers
```

### Data Pipeline & State Management
1. **Server-Side Fetching (`serverData.ts`):** Reads live Aave V4 Spoke contract data (`0x9fb5...AFc5`), Chainlink 24/5 oracle feeds, Aerodrome pool reserves, and catalog metadata for 358 tokenized equities.
2. **Client-Side React Query:** Caches position simulations, health factor queries, and real-time block numbers (`/api/block`) without redundant RPC pressure.
3. **Strict Verification Mode:** Any value not confirmed by direct onchain read is marked `UNVERIFIED`. All 9 core protocol assertions have automated validation in `scripts/verify-status.mjs`.
