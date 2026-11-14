# ShadowGuard Claims & Verification Status Matrix

All claims marked `VERIFIED` MUST have a machine-readable evidence file under `evidence/`. Automated verification is enforced by `node scripts/verify-status.mjs`.

| ID | Claim | Status | Evidence file | Checked |
|:---|:---|:---:|:---|:---:|
| **C-01** | All 5 Core Base Mainnet addresses have verified contract bytecode | **VERIFIED** | `evidence/gate1-summary.json` | 2026-11-12 |
| **C-02** | GIVER Position Manager is active on MAG7_SPOKE | **VERIFIED** | `evidence/gate1-summary.json` | 2026-11-12 |
| **C-03** | MAG7_SPOKE is registered on GIVER Position Manager | **VERIFIED** | `evidence/gate1-summary.json` | 2026-11-12 |
| **C-04** | Oracle freshness schedule and 9 Chainlink 24/5 feeds observed | **VERIFIED** | `evidence/gate1-summary.json` | 2026-11-12 |
| **C-05** | Live borrower count = 308, 100% single-USDC debt profile | **VERIFIED** | `evidence/gate1-summary.json` | 2026-11-12 |
| **C-06** | Borrower Health Factor distribution aggregated across 5 buckets | **VERIFIED** | `evidence/gate1-summary.json` | 2026-11-12 |
| **C-07** | 5-Year MAG7 weekend & holiday gap sizes (n=1,575 weekends, 350 holidays) | **VERIFIED** | `evidence/gate0-gaps.json` | 2026-11-12 |
| **C-08** | Aerodrome DEX depth for B20 tokens ($465k to $1.92M pool liquidity) | **VERIFIED** | `evidence/gate3-dex-liquidity.json` | 2026-11-12 |
| **C-09** | Base hub liquidation count since launch | **IN PROGRESS** | `evidence/gate1-summary.json` | 2026-11-14 |
| **C-10** | Aave MCP covers Base hub | **UNVERIFIED** | `evidence/mcp/aave-mcp-status.json` | 2026-11-14 |
| **C-11** | Stock reserves quotable for repay-with-supply | **UNVERIFIED** | `evidence/mcp/repay-supply-quote.json` | 2026-11-14 |
| **C-12** | MCP vs chain agreement (chain takes precedence) | **VERIFIED** | `evidence/gate1-summary.json` | 2026-11-14 |
