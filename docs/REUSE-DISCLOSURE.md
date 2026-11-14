# Base StocksMaxxing §6.2 Prior-Work & Code Reuse Disclosure

In strict compliance with **Base StocksMaxxing Official Rules §6.2 (Prior-Work Boundary Disclosure)**, this document delineates pre-existing conceptual inspiration from 100% net-new work authored during the official contest window (November 5 to December 5, 2026).

---

## 1. Pre-Contest Artifact Disclosure (Prior to Nov 5, 2026)

| Artifact / Project | Author | First Commit Date | Language / Chain | Nature of Pre-Contest Work |
|:---|:---|:---:|:---:|:---|
| **sharath2525/PositionLayer** | Sharath | Pre-Nov 5, 2026 | Rust / TypeScript (Solana) | High-level conceptual inspiration for cross-protocol collateral risk visibility. |

### Boundary Clarification
- **Zero Solana code** is included in or reused by ShadowGuard.
- No Solana SDKs, Anchor IDLs, or Rust programs are bundled into this codebase.
- The concept of "borrower health factor awareness" was conceived prior to Nov 5, but its EVM implementation, smart contracts, off-hours gap models, and Aave V4 integrations are net-new.

---

## 2. 100% Net-New Base StocksMaxxing Work (Nov 5 – Dec 5, 2026)

All lines of code in this repository were authored exclusively for Base Mainnet (`8453`) during the official contest window:

| Module / Path | Language | Status | Exact Novel Functionality |
|:---|:---|:---:|:---|
| `foundry/src/ShadowGuard.sol` | Solidity 0.8.28 | **NEW** | Immutable non-custodial debt guardrail enforcing invariants `INV-1..INV-4` on Base Aave V4 `MAG7_SPOKE`. |
| `foundry/src/ShadowGuardAutomationAdapter.sol` | Solidity 0.8.28 | **NEW** | Chainlink Automation (`checkUpkeep` & `performUpkeep`) decentralized keeper target. |
| `foundry/src/ShadowGuardFlashRepay.sol` | Solidity 0.8.28 | **NEW** | Zero-USDC self-deleveraging module using ERC-3156 flash loans and Aerodrome DEX pool unwinding. |
| `foundry/src/adapters/MorphoBlueGuardAdapter.sol` | Solidity 0.8.28 | **NEW** | Multi-market modular adapter for Morpho Blue 62.5% LLTV tokenized equity vaults. |
| `foundry/test/unit/`, `foundry/test/invariant/` | Solidity 0.8.28 | **NEW** | 42 unit, invariant fuzzing (150,000 calls), and Base Cobalt fork replay tests. |
| `scripts/gate0-gaps.mjs` | Node.js / ESM | **NEW** | 5-Year empirical distribution ($n=1,575$ weekends, $350$ holidays, $6,853$ overnight). |
| `scripts/gate1-spoke-probe.mjs` | Node.js / viem | **NEW** | Base Mainnet `MAG7_SPOKE` ($0\text{x}1790\dots7\text{B}8\text{D}$) and GIVER live onchain telemetry probe. |
| `scripts/gate3-dex-b20.mjs` | Node.js / viem | **NEW** | Coinbase 338-item stock catalog filter and Aerodrome B20 pool liquidity analyzer. |
| `web/` (Next.js 15 App Router) | TypeScript / React 19 | **NEW** | Market Radar, Guard Console, Spread Log, Security Proofs, ERC-8021 attribution, and HTTP 451 geo-gating. |
| `worker/` | TypeScript / viem | **NEW** | Autonomous keeper service and live spread logging engine. |
