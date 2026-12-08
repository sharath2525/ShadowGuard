# ShadowGuard — Honest Project Status, Verification & Limitations Ledger

Verified repository status as of **`2026-11-30`**, separating genuinely working, evidence-backed components from simulated math, prototype stubs, stale caches, untested code paths, and factual discrepancies.

---

## 1. Executive Reality Summary

ShadowGuard combines strong empirical Base research (`data/gate0-gaps.json`, `data/gate1-spoke-probe.json`, `data/gate3-dex-b20.json`), a clean immutable core router contract (`foundry/src/ShadowGuard.sol`), working read-only Base Spoke/Basenames/Coinbase API integrations, and a cohesive 6-page UI (`web/`). **However, as of `2026-12-07`, no `.env` file exists, `ShadowGuard.sol` is NOT deployed on Base Mainnet, ERC-8021 Builder Code attribution is inactive (`null`), and several secondary smart contracts and UI tools are stubs/prototypes (the local Windows `npm run build` / `npm start` production bundle issue is now resolved).**

---

## 2. Component Status Classification Matrix

Status labels:
- **VERIFIED / LIVE:** Directly runs against real Base Mainnet (`8453`) RPC / APIs or validated test suites / evidence on disk.
- **CLIENT SIMULATION:** Deterministic frontend math model using real or user-edited inputs (zero chain writes).
- **PROTOTYPE / PARTIAL:** Partially implemented UX or heuristic shortcut with documented fidelity gaps.
- **UNDEPLOYED / BLOCKED / UNTESTED:** Requires configuration, environment tooling, fixes, or mainnet deployment before production/contest use.

| Component / File | Classification | Actual Behavior & Current Truth (`2026-11-30`) |
| :--- | :---: | :--- |
| **`ShadowGuard.sol`** | **FOUNDRY VERIFIED (UNDEPLOYED)** | Immutable router verified in prior Linux Foundry + Slither run (`37` tests passed across 4 suites, `0` open High/Medium). **Not yet deployed on Base Mainnet**; `.env` and `foundry/broadcast/` do not exist. |
| **Read-Only APIs (`/api/block`, `/api/radar`, `/api/position/[address]`, `/api/simulate/[address]`, `/api/resolve-basename/[name]`, `/api/spreads`)** | **LIVE RPC / DISK** | Actively read Base `MAG7_SPOKE`, Chainlink feeds, Basenames `L2Resolver`, `data/`, and `.cache/` with 5-endpoint RPC failover and CWD-safe `ROOT_DIR` (`cwd` / `..`). |
| **`/api/status` & `/api/keeper/status`** | **PARTIAL** | Real RPC/file readers, currently returning `"guardAddress": null`, `"builderCode": null`, `"subscribers": []`, `"recentExecutions": []` until `.env` is configured. `auditSummary` in `serverData.ts:846-852` is static metadata. |
| **`middleware.ts` (`HTTP 451`)** | **LIVE MECHANISM** | Real Next.js edge check returning HTTP `451` for `US`/OFAC country headers on `/guard`, `/api/keeper/*`, `/api/simulate/*`. Trusts CDN-injected headers (`x-vercel-ip-country`/`cf-ipcountry`), plus `x-country-code`. |
| **`SiteHeader.tsx` & `Providers.tsx`** | **LIVE (INJECTED ONLY)** | Real 15s `/api/block` polling + injected wallet connect + Base `8453` switch. Only `injected()` is mounted (`coinbaseWallet` SDK connector & smart-wallet capabilities are absent). |
| **Worker Catalog Sync (`worker/index.ts`)** | **LIVE READ / ON-DEMAND** | Verified live Coinbase API + Spoke scan on `2026-11-26` expanding `.cache/b20-catalog.json` to **`435` tokens / `138` minted**. Not currently running as a background daemon (`lastRun: 2026-11-26T12:15Z`). |
| **Market Radar (`/`, `RadarView.tsx`)** | **LIVE + CLIENT SIM + STUB SPREADS** | Real KPIs/Screener/HF chart/Basenames work. **Gaps:** L2 gas bar (`0.0050 Gwei / 85k`) is hardcoded JSX (`line 492`); Spread Radar (`line 365`) fabricates `$150 / $147.75` (`-1.50%`) for unpriced tickers; `60m Auto-Sync` spins unconditionally even when worker is stopped. |
| **Stock Prices (`/architecture`, `StockPriceTerminal.tsx`)** | **LIVE + MASKING BUG** | Real catalog, filters, ET clock, and jump links work. **Gaps:** `dexP = stock.dexPriceUsd ?? oracleP` (`lines 540, 743`) hides missing DEX pools by copying Chainlink prices; ET session clock ignores US equity holidays. |
| **Guard Console (`/guard`, `GuardConsole.tsx`)** | **READ LIVE / WRITES BLOCKED / SEQUENTIAL FAKE BATCH** | Read-only Spoke inspector + `previewRepay()` + Dry-Run copy + Preset/Optimizer math work. **Gaps:** Only Step 1 (`GIVER`) is enabled when wallet connects; Steps 2/3/`Run`/`Skip`/`Revoke` are disabled (`!guardAddress`); `handleAtomicSmartWalletOnboarding()` executes 3 sequential `writeContractAsync` TXs despite showing a fake `wallet_sendCalls` paymaster JSON (`lines 888-920`); Flash-Unwind (`UNVERIFIED`, fixed `$356.40`) and Alerts (`Map` prototype, no delivery, public `GET /api/alerts` exposes `targetContact`) are non-production; no `chainId === 8453` or wallet-vs-inspected mismatch guard before signing. |
| **Gap Log (`/spreads`, `SpreadsView.tsx`)** | **PHASE-1 TIMELINE FIXED / VAR HEURISTIC** | Section F Recharts timeline cleanly enforces 2+ snapshot threshold, UTC labels, stale notice, and manual Refresh (`/api/spreads`), holding **2 snapshots** (`Nov 12` & `Nov 26`). **Gaps:** Replayer hardcodes `cf = 0.70` and `8%` penalty (`line 186`); VaR engine ignores `spreadsData.gate0` completely and uses 5 fixed step buckets (`4.6%` at `HF 1.15` vs `1/1575 = 0.06%` empirical rate). |
| **Security (`/security`, `SecurityAuditTerminal.tsx`)** | **UI THEATER PROBER** | Starts preset `'VERIFIED'` at hardcoded block `58241080` and Anvil `0x5FbDB231...`. Clicking `Run Live Onchain Audit` only fetches `/api/block` and re-stamps `'VERIFIED'` on all 4 cards without checking `/api/status` or `guardAddress` bytecode, cites non-existent Solidity getters (`userAuthorizedCap()`, `lastExecution()`), and uses a `450ms` `setTimeout` for Threat Sandbox text. |
| **Docs (`/docs`, `app/docs/page.tsx`)** | **STALE / FACTUAL ERRORS** | Theme matches Pages 1–5 and `/architecture-3-layer.svg` loads, **but JSX copy still contains errors:** labels Coinbase ADGM B20 stocks as Backed Finance Swiss bTokens (`L108/323`), calls borrower `0x9fb5...AFc5` the Spoke pool (`L139`), swaps USDC to Reserve 8 (`L495`), claims `5 Invariants Formally Verified` (`L692`), asserts `T+40ms` (`L575`), and mixes `~85,000` vs `~48.5k` gas. |
| **`ShadowGuardFlashRepay.sol`** | **BROKEN VS BASE / UNTESTED IN REPORT** | Unused `collateralReserveId`; attempts `safeTransferFrom` on unlocked wallet stock tokens instead of Spoke withdrawal; uses Uniswap V2 `address[]` router ABI incompatible with Aerodrome/Slipstream; permissionless `executeAutoUnwind` lacks borrower config/slippage guard. Only tested with mock router in `ShadowGuardFlashRepay.t.sol` (absent from `docs/forge-test-report.txt`). |
| **`ShadowGuardAutomationAdapter.sol`** | **GRIEFING BUG / UNTESTED IN REPORT** | Anyone can call `unregisterBorrower(borrower)` (`line 41`) without auth; `checkUpkeep` loops linearly; absent from `docs/forge-test-report.txt`. |
| **`MorphoBlueGuardAdapter.sol`** | **STUB / UNTESTED IN REPORT** | `getAccountHealth()` returns hardcoded `(1.25e18, 1000e6)` (`line 72`); `MorphoBlueGuardAdapter.t.sol` never invokes `getAccountHealth` and was absent from `docs/forge-test-report.txt`. |
| **Legacy `LayerArchitectureView.tsx`** | **DEAD / UNUSED** | Old styling & hardcoded fallback prices; not imported by any page route. |

---

## 3. Verification, Evidence & Test Results Log

### A. Fresh Checks Executed This Session (`2026-11-30`)

| Check Command | Result | Scope & Exact Observations |
| :--- | :---: | :--- |
| `npm.cmd --prefix d:\BaseStock\web run typecheck` | **PASSED** (`exit 0`) | `tsc --noEmit` completed with zero TypeScript errors across `web/`. |
| `npm.cmd --prefix d:\BaseStock\worker run typecheck` | **PASSED** (`exit 0`) | `tsc --noEmit` completed with zero TypeScript errors across `worker/`. |
| `node d:\BaseStock\scripts\verify-status.mjs` | **PASSED** (`exit 0`) | `9` `VERIFIED` claims (`C-01`..`C-08`, `C-12`) matched existing files in `evidence/`. *(Existence check only; does not validate freshness.)* |
| `.env` / `web/.env.local` / `foundry/broadcast` check | **ABSENT** | Verified zero `.env`, zero `web/.env.local`, and zero deployment broadcast folders exist on disk. |

### B. Prior Session & Archived Evidence

| Check / Artifact | Date | Result | Notes & Caveats |
| :--- | :---: | :---: | :--- |
| **Foundry Suite ([`docs/forge-test-report.txt`](file:///d:/BaseStock/docs/forge-test-report.txt))** | Archived pre-Win | **`37 / 37 PASS`** | Covers `ShadowGuardInvariant.t.sol` (`3` invariants × `50,000` calls), `ShadowGuard.t.sol` (`32` unit), `ShadowGuardCobaltFork.t.sol` (`1` fork), `Gate2GiverSmoke.t.sol` (`1` fork). **Not runnable natively on current Windows `PATH`** (`forge` not installed). **Did NOT cover `ShadowGuardFlashRepay.t.sol`, `ShadowGuardAutomation.t.sol`, or `MorphoBlueGuardAdapter.t.sol`.** |
| **Slither `0.11.6` ([`docs/slither-report.txt`](file:///d:/BaseStock/docs/slither-report.txt))** | Archived pre-Win | **`0` Open High/Med** | Analyzed `ShadowGuard.sol` + OZ deps (suppressed triage documented in `docs/AUDIT_PACKET.md`). External human Solidity review remains `Pending`. |
| **Evidence Claims ([`docs/STATUS.md`](file:///d:/BaseStock/docs/STATUS.md))** | `2026-11-12`–`14` | `9 VERIFIED` | Backs `C-01..C-08`, `C-12` (`evidence/gate1-summary.json`, `gate0-gaps.json`, `gate3-dex-liquidity.json`). `C-09` `IN PROGRESS`; `C-10`/`C-11` (`evidence/mcp/`) `UNVERIFIED` with empty `evidence/mcp/` dir. |
| **Browser Visual QA & Emoji Scan** | `2026-11-25`–`26` | **PASSED (Dev)** | Verified Pages 1–6 via Chrome DevTools MCP (`1440x900`, `768x1024`, `390x844`) & `find-emojis.mjs` (`0` emojis). Known low issue: hard `/docs` reload logs `/favicon.ico` 404. |
| **Next.js Production Build & Start (`npm run build` / `npm start`)** | `2026-12-07` | **PASSED (`exit 0`)** | Resolved `@vercel/nft` trace hang in `web/src/lib/serverData.ts`. Fresh `npm --prefix web run build` compiled in `58s` (`BUILD_ID: XqyqPOCcX5ROZ3Jsb_bbJ`) and `npm start` served HTTP `200` across all 6 pages and 5 probed API routes (`evidence/fix-next-build.json`). |

### C. Current Runtime Cache Snapshot (`.cache/`)
- [`.cache/b20-catalog.json`](file:///d:/BaseStock/.cache/b20-catalog.json): `435` tokens, `138` minted (`fetchedAt: 2026-11-26T12:15:09.986Z`).
- [`.cache/indexer.json`](file:///d:/BaseStock/.cache/indexer.json): Block `62524653` (`2026-11-26T12:15:31.696Z`), Spoke USDC `$10,857,378.08` supplied / `$8,289,738.63` borrowed; anonymized borrower stats (`308`, `$7,070,853.93`) seeded from `gate1-spoke-probe.json`.
- [`.cache/spreads.json`](file:///d:/BaseStock/.cache/spreads.json): `2` snapshots (`2026-11-12T20:00:16.209Z` `REGULAR_NYSE`, `2026-11-26T12:15:31.701Z` `US_HOLIDAY_CLOSED`).
- [`.cache/keeper-state.json`](file:///d:/BaseStock/.cache/keeper-state.json): Updated `2026-11-26T12:15:32.767Z`, `guardAddress: null`, `subscribers: []`, `recentExecutions: []`.

---

## 4. Open Engineering Limitations & Backlog

1. **Zero Onchain Deployment & Attribution:** Deploy verified `ShadowGuard.sol` to Base `8453`, configure `SHADOW_GUARD_ADDRESS`, register ERC-8021 Builder Code (`NEXT_PUBLIC_BASE_BUILDER_CODE`), and run continuous worker keeper ticks.
2. **UI Authenticity Alignment:** Replace synthetic `-1.50%` spreads (`RadarView.tsx`), DEX=Oracle price cloning (`StockPriceTerminal.tsx`), fixed VaR buckets (`SpreadsView.tsx`), blind `/api/block` prober (`SecurityAuditTerminal.tsx`), hardcoded gas HUD, sequential fake ERC-5792 batching (`GuardConsole.tsx` + `coinbaseWallet` SDK connector), and all factual copy errors in `docs/page.tsx`.
3. **Safety Hardening Before Production:** Add `chainId === 8453` + connected-vs-inspected wallet check before `GuardConsole` writes, delete/fix `/api/alerts` webhook leak, and quarantine or rewrite `ShadowGuardFlashRepay.sol`, `ShadowGuardAutomationAdapter.sol`, and `MorphoBlueGuardAdapter.sol`.
4. **Solidity CI Verification:** Run complete `forge test` across all remaining Solidity suites in Linux/CI.
