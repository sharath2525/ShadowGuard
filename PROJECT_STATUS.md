# Project Status — 2026-11-17

ShadowGuard is an institutional, non-custodial risk engine and liquidation guardrail for tokenized equities on Base. Built for the **Base StocksMaxxing Hackathon** (**Programmable Stock Markets** Track).

---

## 1. Delivered Feature Suite & Architectural Milestones

* **24/7 vs. 24/5 Stock Price Terminal (`/architecture`):** Real-time exchange terminal comparing continuous Aerodrome AMM pool pricing (Layer 1) against Wall Street Friday close (Layer 2) and frozen Aave Spoke oracles (Layer 3) with live divergence percentage badges, contract copy, and instant simulation triggers.
* **100% Genuine Token Logos:** Verified Coinbase/Backed token metadata logos (`stock.iconUrl`) rendered at 28x28px across table and grid views.
* **Zero Consumer Emojis:** Eradicated consumer emojis across all source files; replaced with Lucide SVG icons (`<Activity />`, `<Layers />`, `<Lock />`, `<Check />`, `<Shield />`, `<Zap />`).
* **Protocol Documentation Hub (`/docs`):** Complete technical whitepaper with embedded high-resolution SVG and PNG 3-layer architecture diagrams, mathematical formulations, security invariants, empirical claims table, and FAQ.
* **Multi-Asset Portfolio Stress Tester (`/`):** Dynamic multi-collateral asset baskets stress-tested against historical macro shocks (August 2024 Yen Carry Trade -8.5%, DeepSeek AI -14.2%, 1987 Black Monday -22.6%, 2020 COVID -12.4%) with real-time survival scores.
* **1-Click Shield Presets (`/guard`):** Instant preset buttons (Conservative Armor, Standard Defense, Degenerate Edge) that automatically calculate and configure Health Factor thresholds and USDC caps.
* **Off-Hours Spread Radar:** Real-time detection of off-hours DEX price movement while oracles are frozen, flagging Monday morning cliff risks hours before traditional markets open.
* **358 Tokenized Equities Screener:** Catalog of all Base tokenized stocks with scope filters (`Minted Onchain (72)`, `Aave V4 Collateral (8)`, `All Equities (358)`), 12-item pagination, sector chips, and instant search.

---

## 2. Validation & Verification Status

| Gate / Check | Status | Details |
| :--- | :---: | :--- |
| **Status Validator** | `PASSED` | `node scripts/verify-status.mjs` confirmed 9/9 claims point to valid evidence files on disk. |
| **Emoji Audit** | `PASSED` | `node scripts/find-emojis.mjs` returned 0 matches across all `.tsx` and `.ts` files. |
| **Web TypeScript** | `PASSED` | `npm --prefix web run typecheck` passed with 0 errors. |
| **Next.js Production Build** | `PASSED` | All routes compiled (`/`, `/architecture`, `/docs`, `/guard`, `/security`, `/spreads`). |
| **Production Server** | `ONLINE` | Next.js server running on `http://localhost:3000` (`task-2852`). |
| **Chrome DevTools MCP Audit** | `PASSED` | 12/12 token logos rendered on `/architecture`, zero emojis, clean DOM. |

---

## 3. Core Architecture Reference

* [Architecture Guide](ARCHITECTURE.md)
* [Feature Register](FEATURES.md)
* [System Status & Claim Matrix](docs/STATUS.md)
* [In-App Protocol Documentation](http://localhost:3000/docs)
* [24/7 vs. 24/5 Stock Price Terminal](http://localhost:3000/architecture)
