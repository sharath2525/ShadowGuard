# Repository Technical Audit: ShadowGuard (Base StocksMaxxing)

## 1. System Architecture & Stack

| Layer | Technologies & Dependencies | Purpose |
|:---|:---|:---|
| **Smart Contracts** | Solidity 0.8.28, Foundry, OpenZeppelin v5, Aave V4 interfaces | Immutable, non-custodial debt guardrail (`ShadowGuard.sol`), Automation Adapter, Flash Repay, and Morpho Blue standby adapter |
| **Frontend Web** | Next.js 15.5 App Router, React 19, Tailwind CSS, Wagmi v2, Viem, Recharts | Market Radar, Guard Console, Gap & Spread Log, and Security Proofs |
| **Worker / Keeper** | Node.js, TypeScript, Viem | Offchain telemetry monitoring, DEX vs Chainlink spread logger, dry-run simulator |
| **Verification & Data**| Node.js scripts, Stooq/Yahoo daily OHLC, Base RPC logs | Empirical Gate 0–3 gap research, Spoke probe, and status assertions |

## 2. Directory Structure

```
d:\BaseStock/
├── .agents/
│   └── rules/20-verification.md   # Verification & evidence requirements
├── AGENTS.md                      # Hard rules & operating guidelines (<400 words)
├── data/                          # Cached empirical datasets (Gate 0, Gate 1, Gate 3)
├── docs/                          # Formal documentation, audits, disclosures, and STATUS.md
├── evidence/                      # Machine-readable evidence JSONs backing claims
│   ├── gate0-gaps.json
│   ├── gate1-summary.json
│   ├── gate3-dex-liquidity.json
│   ├── mcp/                       # Third-party MCP cross-check outputs (unverified until onchain read)
│   └── private/                   # Git-ignored borrower telemetry
├── foundry/                       # Smart contracts and tests
│   ├── src/                       # ShadowGuard.sol & adapters
│   └── test/                      # 42 unit, invariant fuzzing, and fork tests
├── scripts/                       # Read-only probe and validation scripts
│   ├── gate0-gaps.mjs
│   ├── gate1-spoke-probe.mjs
│   ├── gate3-dex-b20.mjs
│   └── verify-status.mjs          # Status matrix validator
└── web/                           # Next.js 15 frontend application
```

## 3. Test Commands & Pass/Fail Status

| Suite | Execution Command | Result | Pass/Total |
|:---|:---|:---:|:---:|
| **Foundry Unit & Fuzz** | `wsl -e bash -c "cd /mnt/d/BaseStock/foundry && ~/.foundry/bin/forge test"` | **PASS** | 42 / 42 passed (100%) |
| **Foundry Invariants** | `forge test --match-contract ShadowGuardInvariantTest` | **PASS** | 3 / 3 passed (150,000 fuzz calls) |
| **Web TypeScript** | `npm.cmd run typecheck` (in `web/`) | **PASS** | `tsc --noEmit` code 0 |
| **Web Production Build** | `npm.cmd run build` (in `web/`) | **PASS** | Compiled 10 routes cleanly |
| **Claims Verification** | `node scripts/verify-status.mjs` | **PASS** | 9 verified claims confirmed |

## 4. Chain-Agnostic vs. Chain-Specific Separation

- **Chain-Agnostic Modules:**
  - Gate 0 Mathematical Gap Model: Drop formula $g \ge 1 - 1/\text{HF}$ and percentile distributions.
  - Deficit Calculation: $\Delta D = (D \cdot \text{HF}_{\text{target}} - C \cdot \overline{\text{CF}}) / \text{HF}_{\text{target}}$.
  - Status verification script (`scripts/verify-status.mjs`).
- **Base (EVM) Specific Modules (100% Net-New):**
  - All Solidity smart contracts (`foundry/src/*`).
  - Base Mainnet Aave V4 `MAG7_SPOKE` ($0\text{x}1790\dots7\text{B}8\text{D}$) and `GIVER_POSITION_MANAGER` ($0\text{x}9E81\dots5\text{F}08$) integration.
  - ERC-8021 per-call Builder Code attribution (`ox/erc8021`).
  - ERC-8056 Corporate Action multiplier polling.
- **Legacy Pre-Contest Modules (Solana):**
  - `sharath2525/PositionLayer`: High-level multi-protocol risk dashboard concept. Zero code lines reused in Base ShadowGuard.
