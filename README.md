# ShadowGuard: Non-Custodial Liquidation Defense for Tokenized Stocks on Base

> **"Markets close. Your debt stays open."**
>
> ShadowGuard is a non-custodial risk terminal, empirical gap-risk simulator, and bounded USDC debt guardrail targeting **Aave V4's MAG7 Equities Spoke** (`0x17905Db0e4A3514467539956c084180616AE7B8D`) on **Base Mainnet (Chain ID `8453`)**.

---

## 1. Purpose & Problem Statement

On Base Mainnet, **Coinbase Tokenized Stocks** (the `B20` / `*c` ERC-8056 standard issued by **Coinbase Onchain SPV Ltd** in ADGM—tracked across `498` catalog entries, `236` minted onchain in `data/coinbase-catalog-all.json` & `.cache/b20-catalog.json`) trade continuously on decentralized exchanges like Aerodrome (`24/7/365`). Meanwhile, Aave V4's `MAG7_SPOKE` accepts eight tokenized equities (`AAPLc`, `AMZNc`, `GOOGLc`, `METAc`, `MSFTc`, `NVDAc`, `TSLAc`, `SPCXc`) as collateral against single-asset `USDC` debt (`Reserve ID 7`).

Because traditional US stock markets close nights, weekends (~`61.5` hours from Friday post-market to Monday `9:30 AM ET`), and US market holidays, Chainlink's institutional equity oracle feeds freeze during off-hours to prevent thin-pool flash-loan manipulation. This creates a structural three-layer mismatch:

| Layer | Venue / System | Active Window | Behavior |
| :--- | :--- | :--- | :--- |
| **Layer 1: Onchain Token** | Aerodrome DEX & Base ERC-20s | `24/7/365` (Base L2 blocks) | Continuous price discovery (`$467k–$1.93M` Aerodrome top-pair liquidity in `data/gate3-dex-b20.json`) |
| **Layer 2: Equity Custody** | NYSE / NASDAQ / DTCC + Regulated Broker Custody | `24/5` (Halts weekends & holidays) | Traditional price discovery and offchain share settlement pause when Wall Street closes |
| **Layer 3: Money Market** | Aave V4 `MAG7_SPOKE` + Chainlink 24/5 Feeds | Frozen off-hours, snaps at open | Collateral valuations freeze off-hours, then reprice in a single onchain oracle update when US markets reopen |

If negative news pushes Layer 1 DEX equity prices down `-8%` to `-24%` over a weekend or holiday, frozen Layer 3 positions appear healthy until the first Chainlink update at Monday open, causing immediate single-block Health Factor (`HF`) drops below `1.00` and `5.5%–6.5%` liquidation bonus penalties (`maxLiqBonusBps` `10550–10650` on `MAG7_SPOKE`).

Verified Base empirical snapshots in this repository record:
- **Borrow Exposure ([`data/gate1-spoke-probe.json`](./data/gate1-spoke-probe.json)):** At baseline block `56607509` (`2026-11-12`), `308` active accounts held `$7,070,853.93` single-USDC debt (`0` multi-debt borrowers), `62` accounts sat at `HF < 1.30`, and only `1 / 308` had authorized `GIVER`. In the latest worker indexer snapshot at block `68679135` (`2026-12-10`), Spoke `USDC` pool totals reached `$11,301,232.55` supplied and `$8,716,063.20` borrowed (see [`.cache/indexer.json`](./.cache/indexer.json)).
- **5-Year Opening Gap History ([`data/gate0-gaps.json`](./data/gate0-gaps.json)):** Across `1,575` Friday-to-Monday weekend intervals (`2021-11-12` to `2026-11-12`), `p95` drop is `2.33%`, `p99` is `4.79%`, and max weekend gap is `-14.18%` (`NVDA`, `2024-08-02` -> `2024-08-05`); `1d` overnight gaps reach `-24.53%` (`META`, `2022-10-26` -> `2022-10-27`).

ShadowGuard solves this without taking custody of user collateral: borrowers grant Aave V4's governance-approved `GIVER_POSITION_MANAGER` repay-only rights, approve a bounded finite `USDC` allowance to `ShadowGuard.sol`, and save onchain rules (`setConfig`) so anyone—including the automated keeper worker—can push bounded `USDC` repayments directly to `MAG7_SPOKE` during configured off-hours windows or emergency `HF` dips.

---

## 2. Core System Snapshot

| Sub-System | Location | Role | Documentation |
| :--- | :--- | :--- | :--- |
| **6-Page Web Terminal** | [`web/src/`](./web/src/) | Next.js 15 App Router UI (`/`, `/architecture`, `/guard`, `/spreads`, `/security`, `/docs`) + `9` API handlers + HTTP `451` geo-middleware | [FEATURES.md](./FEATURES.md) |
| **Core Smart Contract** | [`foundry/src/ShadowGuard.sol`](./foundry/src/ShadowGuard.sol) | Non-custodial, zero-fee, immutable USDC guardrail (`previewRepay`, `executeRepay`, `setConfig`, `disable`, `skipNextWindow`) | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| **Sidecar & Experimental Solidity** | [`foundry/src/`](./foundry/src/) | **QUARANTINED** (`ShadowGuardAutomationAdapter.sol`, `ShadowGuardFlashRepay.sol`, `adapters/MorphoBlueGuardAdapter.sol`) — omitted from `DeployShadowGuard.s.sol` and write paths | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| **Background Worker** | [`worker/index.ts`](./worker/index.ts) | 60m Coinbase/Spoke catalog sync (`498` tokens), 1m borrower indexer & keeper executor (`ERC-8021` suffix), 60m spread logger (`4` live snapshots) | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| **Research & Verification** | [`scripts/`](./scripts/), [`data/`](./data/), [`evidence/`](./evidence/) | Empirical RPC/Yahoo/DexScreener probes, `regression-tests.mjs` (`8/8`), `verify-status.mjs`, `find-emojis.mjs`, live QA (`evidence/hackathon-readiness.json`) | [PROJECT_STATUS.md](./PROJECT_STATUS.md) |

> **Honesty & Deployment Status (`2026-12-10`):** All frontend/API security, live DexScreener/Yahoo/Chainlink price sync, empirical VaR, holiday clock, build (`next build` + `next start`), and responsive browser QA checks pass locally (`0` console errors, `0` failed assets, `0 px` overflow across desktop/tablet/mobile). However, per `AGENTS.md` zero-keys safety, there is **no `.env` file**, **`ShadowGuard.sol` is not yet deployed on Base Mainnet** (`guardAddress === null`), `NEXT_PUBLIC_BASE_BUILDER_CODE` is unset, `foundry`/`slither` are absent from the Windows `PATH`, and secondary contracts (`FlashRepay`, `AutomationAdapter`, `MorphoBlueGuardAdapter`) remain explicitly quarantined. See [PROJECT_STATUS.md](./PROJECT_STATUS.md) for the Track 3 submission checklist, demo script, and exact **PASS / FAIL / NOT TESTED** matrix.

---

## 3. Repository Layout

```text
d:\BaseStock\
├── .env.example                    # Template for RPC, Builder Code, Guard address & keeper settings
├── .gitignore                      # Ignores .env, .cache/, .next-dev/, .next-build/, foundry/out|broadcast
├── AGENTS.md                       # Repository engineering & verification operating rules
├── README.md                       # Project overview, setup, and deployment guide (this file)
├── FEATURES.md                     # Every page, control, button, simulator, and workflow
├── ARCHITECTURE.md                 # Frontend, APIs, contracts, worker, math, and data architecture
├── PROJECT_STATUS.md               # Honest runtime status: verified vs simulated vs prototype vs broken
├── web/                            # Next.js 15 / React 19 / Viem / Wagmi frontend & APIs
│   ├── next.config.ts              # Separates .next-dev (dev) vs .next-build (build/start)
│   ├── public/                     # architecture-3-layer.{svg,png}
│   └── src/
│       ├── middleware.ts           # HTTP 451 geofence on /guard, /api/keeper/*, /api/simulate/*
│       ├── app/                    # layout.tsx, globals.css, error, loading, not-found, 6 pages, 9 APIs
│       ├── components/             # RadarView, StockPriceTerminal, GuardConsole, SpreadsView,
│       │                           # SecurityAuditTerminal, SiteHeader, Providers, LayerArchitectureView
│       └── lib/                    # contracts.ts, serverData.ts, basenames.ts, erc8021.ts
├── worker/                         # Standalone TypeScript daemon (--once / --catalog-sync)
│   ├── index.ts                    # Catalog sync, Spoke indexer, spread logger, keeper signer/executor
│   ├── cache.ts & constants.ts     # Atomic JSON cache helpers + Base contract ABIs/addresses
├── foundry/                        # Solidity 0.8.28 smart contracts, deploy script & Foundry suites
│   ├── foundry.toml                # optimizer=true (200 runs), fuzz=1000, invariant=500x100
│   ├── script/DeployShadowGuard.s.sol
│   ├── src/                        # ShadowGuard.sol + AutomationAdapter + FlashRepay + MorphoBlueAdapter
│   └── test/                       # unit/, invariant/, fork/ (7 Solidity test files)
├── scripts/                        # verify-status.mjs, find-emojis.mjs, review-check.mjs, gate0/1/3
├── data/                           # coinbase-catalog-all.json (358), gate0-gaps, gate1-spoke-probe, gate3
├── .cache/                         # Runtime worker output (b20-catalog 435, indexer, spreads, keeper-state)
├── evidence/                       # Empirical & review JSON files checked by verify-status.mjs
└── docs/                           # STATUS.md, AUDIT_PACKET.md, forge/slither logs, screenshots
```

---

## 4. Setup & Installation

### Prerequisites
- **Node.js `v20+`** and `npm`
- **Foundry (`forge`)** *(optional for Solidity compilation/tests; currently not installed in the Windows `PATH` of this host—use Linux/macOS/WSL/CI for Foundry runs)*
- **Base Mainnet RPC URL** *(recommended for log scanning/keeper ticks; defaults to public Base RPC endpoints via 5-provider failover)*

### 1. Install Dependencies

Dependencies are split across three independent `package.json` workspaces (`web/`, `worker/`, and `scripts/`):

```bash
npm --prefix web install
npm --prefix worker install
npm --prefix scripts install
```

### 2. Configure Environment (`.env`)

Copy [`.env.example`](./.env.example) to `.env` at repository root (or export environment variables):

```dotenv
# Primary Base Mainnet RPC URL (fallback array automatically backs it up)
BASE_RPC_URL=https://mainnet.base.org

# Base Builder Code (ERC-8021) registered at https://base.dev
NEXT_PUBLIC_BASE_BUILDER_CODE=

# Deployed ShadowGuard.sol contract address on Base Mainnet (8453)
NEXT_PUBLIC_SHADOW_GUARD_ADDRESS=
SHADOW_GUARD_ADDRESS=
GUARD_DEPLOY_BLOCK=

# Worker-only keeper executor key (NEVER commit or expose to client)
KEEPER_PRIVATE_KEY=
MAX_PRIORITY_FEE_GWEI=0.25
```

> **Note:** On this repository checkout, no `.env` or `web/.env.local` exists by default. Without `SHADOW_GUARD_ADDRESS` / `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS`, all read-only telemetry pages work, while write actions (`Step 2`, `Step 3`, `Run Guard`, `Skip`, `Revoke`) on `/guard` remain disabled.

---

## 5. Running Locally & Verifying

### Start Web Terminal (Development)

```bash
npm --prefix web run dev
```

Open `http://localhost:3000`. Next.js writes development bundles to `web/.next-dev` (kept separate from production builds in [`web/next.config.ts`](./web/next.config.ts#L7)).

### Start Web Terminal (Production Mode)

```bash
npm --prefix web run build
npm --prefix web run start
```

> **Windows Build Note:** Always invoke production builds via `npm run build` (inside `web/`) or `npm --prefix web run build` (or `npx next build`), because `next` is a local project binary in `web/node_modules/.bin` rather than a global `PATH` command. Running `npm start` requires a completed `web/.next-build` bundle generated by `npm run build` first.

### Run Background Worker (Read-Only & Daemon Modes)

```bash
npm --prefix worker run catalog-sync   # Sync Coinbase Tokenized Stocks API + MAG7_SPOKE reserves
npm --prefix worker run once           # Execute 1 pass: catalog, indexer, spreads, keeper preview
npm --prefix worker run dev            # Continuous daemon (1m indexer/keeper, 60m spreads & catalog)
```

*(Note: While `SHADOW_GUARD_ADDRESS` and `KEEPER_PRIVATE_KEY` are blank, `worker` runs strictly read-only telemetry/cache collection.)*

### Verification Scripts & Typechecks

```bash
npm --prefix web run typecheck         # TypeScript check in web/ (tsc --noEmit)
npm --prefix worker run typecheck      # TypeScript check in worker/ (tsc --noEmit)
node scripts/regression-tests.mjs      # 8 security, live-pricing & authenticity assertions
node scripts/verify-status.mjs         # Checks every VERIFIED claim in docs/STATUS.md exists in evidence/
node scripts/find-emojis.mjs           # Verifies 0 consumer emojis in web/src/**/*.ts*
```

*(On PowerShell with restricted script policies, invoke `npm.cmd` instead of `npm`.)*

---

## 6. Deployment Guide

### A. Smart Contract Deployment (Base Mainnet `8453`)

1. Run full Foundry tests & Slither triage on Linux/macOS/WSL (`forge test` — see caveats on experimental sidecar contracts in [PROJECT_STATUS.md](./PROJECT_STATUS.md)).
2. Deploy **only** `ShadowGuard.sol` (via [`foundry/script/DeployShadowGuard.s.sol`](./foundry/script/DeployShadowGuard.s.sol)):
   ```bash
   forge script script/DeployShadowGuard.s.sol --rpc-url "$BASE_RPC_URL" --broadcast --verify
   ```
   The constructor automatically verifies `MAG7_SPOKE.isPositionManagerActive(GIVER)` and `GIVER.isSpokeRegistered(SPOKE)`, and resolves Base `USDC` (`reserveId = 7`).
3. Set `SHADOW_GUARD_ADDRESS`, `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS`, `GUARD_DEPLOY_BLOCK`, and your registered `NEXT_PUBLIC_BASE_BUILDER_CODE` in `.env` / hosting environment variables.

### B. Web Hosting & Persistent Worker

1. **Frontend (Vercel / Linux Docker):** Build and host `web/` (`npm run build && npm run start`). Ensure your edge CDN strips/sets `x-vercel-ip-country` or `cf-ipcountry` so [`web/src/middleware.ts`](./web/src/middleware.ts) enforces `HTTP 451` jurisdiction restrictions cleanly on `/guard`, `/api/keeper/*`, and `/api/simulate/*`.
2. **Worker (`worker/`):** Run `npm --prefix worker run dev` on a persistent Node host (e.g. Railway / VPS) sharing the project root/cache volume so `.cache/indexer.json`, `.cache/spreads.json`, `.cache/b20-catalog.json`, and `.cache/keeper-state.json` stay fresh every 1m / 60m.

---

## 7. Compliance & Risk Disclaimer

ShadowGuard is experimental, non-custodial, open-source risk software built for Base (`8453`). It conveys no warranty, is not financial, legal, tax, or investment advice, and has zero affiliation with Base, Coinbase, Aave Labs, or underlying equity issuers. Coinbase Tokenized Stocks (`B20` / `*c`) are ADGM-issued certificates conferring no shareholder voting rights, and access to `/guard`, `/api/keeper/*`, and `/api/simulate/*` is geofenced (`HTTP 451`) in US and sanctioned jurisdictions via edge headers. Always verify deployed contract source code and configure conservative allowances prior to live capital exposure.
