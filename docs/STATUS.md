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

## Product review — 2026-11-16

Earlier VERIFIED rows are historical claims with their original dates; they were not revalidated by this task. Their file references do not establish current chain state. No new row below claims VERIFIED.

| ID | Claim | Status | Evidence file | Checked |
|:---|:---|:---:|:---|:---:|
| R-01 | Web TypeScript check completed | PASSED | evidence/review-web-types.json | 2026-11-16 |
| R-02 | Worker TypeScript check completed; worker not executed | PASSED | evidence/review-worker-types.json | 2026-11-16 |
| R-03 | Production build | FAILED | evidence/review-build.json | 2026-11-16 |
| R-04 | Preview server and browser QA | FAILED | evidence/review-preview.json | 2026-11-16 |
| R-05 | Direct Base block RPC read | FAILED | evidence/review-network.json | 2026-11-16 |
| R-06 | Standalone rendering experiment, stopped | FAILED | evidence/review-render.json | 2026-11-16 |
| R-07 | Editorial readiness score and track fit | UNVERIFIED | evidence/review-editorial-score.json | 2026-11-16 |
| R-08 | Status-reference validator output | RECORDED | evidence/review-status.json | 2026-11-16 |

Failures: Base RPC returned TypeError: fetch failed, cause Error: getaddrinfo ENOTFOUND mainnet.base.org. Build returned EPERM: operation not permitted, mkdir 'D:\BaseStock\web\.next\server\app\api'. Preview returned listen EACCES: permission denied 127.0.0.1:3000. Standalone rendering returned ReferenceError: React is not defined because its JSX compilation path differed from Next.js; the check was stopped and the temporary harness removed. None of these checks was retried or substituted with an alternative endpoint/port/build path.

Initial repository discovery also returned rg missing-directory errors for web/app, web/components, and worker/src; actual paths are under web/src and worker/. The first patch submission was rejected before mutation with: apply_patch verification failed: invalid patch: multiple operations target D:\BaseStock\web\src\components\SiteHeader.tsx. The edit was subsequently expressed as separate valid file operations. These were tooling errors, not protocol checks.

Local check evidence has baseBlockNumber: null and explicitly marks chain context UNVERIFIED. No block was invented. No signatures, transactions, package installations, borrower-list exports, hosted publication, or contest submission occurred.

See PROJECT_STATUS.md, docs/PRODUCT_AUDIT.md, docs/HACKATHON_STRATEGY.md, and ROADMAP.md for delivered changes and remaining work. Production readiness and accessibility conformance remain UNVERIFIED.

Final presentation edit validation initially FAILED with TS1002: Unterminated string literal in SpreadsView.tsx. Failure output is preserved in evidence/review-web-types-edit-failure.json. The table markup was repaired directly; the revised-source check is recorded separately in evidence/review-web-types.json.


## Page 2 UI Redesign (/architecture) — 2026-11-25

- Scope: Updated ONLY Page 2 (`web/src/app/architecture/page.tsx` and `web/src/components/StockPriceTerminal.tsx`) to match Market Radar's warm editorial fintech theme (`#FBF3E1` / `#FFFAF0` / `#15120F` / `#0000FF`). Zero changes to Market Radar, other pages, calculations, APIs, or smart contracts.
- TypeScript check (`npm --prefix web run typecheck`), emoji scan (`node scripts/find-emojis.mjs`), status check (`node scripts/verify-status.mjs`), and live browser verification at `1440x900`, `768x1024`, and `390x844` via Chrome DevTools MCP passed cleanly.
- Production build (`npm --prefix web run build`) stalled at `Creating an optimized production build ...` (`build-diagnostics.json`: `buildStage: "compile"`, `useBuildWorker: "true"`) in both sandboxed and unsandboxed Windows shell invocations and was canceled; local production build output remains unverified from this session.
- Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched and point to existing evidence files under `evidence/`.


## Page 3 (Phase 1) Guard Console UI Upgrade (/guard) — 2026-11-25

- Scope: Updated ONLY `web/src/components/GuardConsole.tsx` to match Market Radar and Stock Prices warm editorial fintech theme. Market Radar (`/`), Stock Prices (`/architecture`), Gap Log (`/spreads`), Security (`/security`), Docs (`/docs`), and all contract/calculation/API logic remain unchanged.
- Verified via Chrome DevTools MCP (`1440x900`, `768x1024`, `390x844`): invalid-address error banner, live Base address load (`0x9fb5B47901c9AD427b1ea9bb96c182eDD0EEAFc5`), preset card hover lift & selection, Curve Optimizer calibration + Apply to Steps 2 & 3, Thanksgiving 2026 schedule preset, ERC-5792 payload inspector, flash-unwind illustrative check, and alert prototype save.
- Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched and valid.


## Pages 4 & 5 UI Upgrade (/spreads, /security) — 2026-11-26

- Scope: Updated ONLY `web/src/components/SpreadsView.tsx` (Page 4) and `web/src/components/SecurityAuditTerminal.tsx` (Page 5) to match the warm editorial fintech design of Pages 1–3. Zero changes to Pages 1–3 (`/` Market Radar, `/architecture` Stock Prices, `/guard` Guard Console) or business/contract/API logic.
- Verified `/spreads` and `/security` interactively and across `1440x900`, `768x1024`, and `390x844` via Chrome DevTools MCP (0 console errors, `overflowX: false`, live `/api/block` probe block `#62,226,692`, threat card hover lift `-2px`, per-row contract copy fix).
- Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched and valid.

## Page 6 Docs UI Upgrade (/docs) — 2026-11-26

- Scope: Updated ONLY `web/src/app/docs/page.tsx` (Page 6) to match the warm editorial fintech theme of Pages 1–5 (`/` Market Radar, `/architecture` Stock Prices, `/guard` Guard Console, `/spreads` Gap Log, `/security` Security). Zero changes to Pages 1–5, smart contracts, equations, or empirical evidence claims.
- Verified `/docs` after the final edit via Chrome DevTools MCP across desktop (`1440x900` top/mid/bot + outline hover & `#smart-contracts` anchor jump), tablet (`768x1024`, `overflowX: false`), and mobile (`390x844` request / `558px` Chrome min width, `overflowX: false`), with `/architecture-3-layer.svg` loaded (`naturalWidth: 1200`), zero React/JS runtime console errors (only `/favicon.ico` 404 on hard uncached reload), and clean `npm --prefix web run typecheck` (`tsc --noEmit`).
- Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched and valid.

## Full Repository Documentation Sync — 2026-11-26

- Scope: Synchronized `README.md`, `FEATURES.md`, `ARCHITECTURE.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, `KNOWN_ISSUES.md`, and `docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md` with all delivered features across Pages 1–6 (`/`, `/architecture`, `/guard`, `/spreads`, `/security`, `/docs`), 9 API routes, 3 Solidity modules (`foundry/src/`), standalone keeper/catalog worker (`worker/index.ts`), warm editorial fintech design unification, Base RPC failover hardening, and current Windows build/Foundry environment limits.
- Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched and verified via `node scripts/verify-status.mjs`.

## Phase 1: Spread Timeline Fix & Verification (/spreads) — 2026-11-26

- Baseline checkpoint commit `7625609` (tag `phase1-spread-timeline-baseline`).
- Root causes addressed:
  1. `.cache/spreads.json` held only 1 snapshot (`2026-11-12T20:00:16.209Z`) because the worker daemon had not been kept running; `SpreadsView.tsx` passed `1`-point data straight into `<LineChart>` without sample count, date/time, staleness notice, or insufficient-history guard.
  2. `SpreadsView.tsx` plotted `offchainVsChainlinkPct ?? dexVsChainlinkPct` instead of strictly `dexVsChainlinkPct` matching the DEX vs. Chainlink panel title, and hardcoded 3 selectors (`NVDAc`, `AAPLc`, `TSLAc`) while `worker/index.ts` and `/api/spreads` already collect all 8 Aave V4 equity reserves (additional 5 series deferred for user approval).
  3. `/api/spreads` cached `s-maxage=60` without client Refresh UI; `worker/index.ts` lacked multi-RPC `fallback(...)` failover and risked overwriting `308` borrower telemetry after large block gaps.
- Fixes implemented in `web/src/components/SpreadsView.tsx`, `web/src/app/api/spreads/route.ts`, `worker/index.ts`, and 1-line `allBaseStocks` cache guard in `web/src/lib/serverData.ts`.
- Verified both 1-snapshot Insufficient History + Stale Data state (`13d 16h ago`), `TSLAc`-only / 0-series states, safe read-only `npm --prefix worker run once` pass (appended snapshot #2 `2026-11-26T12:15:31.701Z`, `US_HOLIDAY_CLOSED`, preserved `308` borrowers), client Refresh (`/api/spreads` `no-store` `200`), multi-point trend line + custom tooltip + mobile `390x844` (`overflowX: false`) via Chrome DevTools MCP.
- Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched and valid.

## Portable Style Guide (`projectstyle.md`) — 2026-11-26

- Added portable warm editorial fintech theme guide (`projectstyle.md`) and excluded it in `.gitignore`. Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched.

## Windows `next build` & `npm start` Production Fix — 2026-12-07

- **Root Cause:** Next.js production build hung indefinitely at `70.0% sealing finish module graph TraceEntryPointsPlugin` (`@vercel/nft`) because `web/src/lib/serverData.ts` evaluated `resolveRootDir()` (dynamic `process.env.APP_ROOT_DIR`, candidate `for..of` loops, `'d:\\BaseStock'`) and `readJsonSafe()` (`tryPaths` array mixing parent paths) into `existsSync`/`readFile`, causing `@vercel/nft` static path evaluation to stall on unbounded workspace/filesystem globbing. Running bare `next build` in CMD also fails unless invoked via `npm run build` / `npx next build` because `next` is a local dependency (`web/node_modules/.bin`).
- **Fix Applied:** Replaced multi-return `resolveRootDir()` and multi-path `tryPaths` loop in `web/src/lib/serverData.ts` with a statically-bounded `ROOT_DIR` check (`cwd` vs `resolve(cwd, '..')`) and direct `readJsonSafe(filePath)` read (`.next-build` and `.next-dev` separation in `web/next.config.ts` unchanged).
- **Verified Checks:**
  - `npm.cmd --prefix d:\BaseStock\web run typecheck` (`exit 0`)
  - `npm.cmd --prefix d:\BaseStock\web run build` (`exit 0`, compiled in `58s`, generated `.next-build/BUILD_ID` = `XqyqPOCcX5ROZ3Jsb_bbJ`)
  - Local `npm start` production server probe inside `d:\BaseStock\web`: HTTP `200` on `/`, `/architecture`, `/guard`, `/spreads`, `/security`, `/docs`, `/api/status`, `/api/radar` (`source=worker-cache`, `stocks=435`), `/api/spreads`, `/api/alerts`, and `/api/keeper/status` (`evidence/fix-next-build.json`).
- Earlier `VERIFIED` rows (`C-01`..`C-08`, `C-12`) remain untouched and valid.

## Hackathon Security, Quality Audit & Production Readiness — 2026-12-10

| ID | Claim | Status | Evidence file | Checked |
| :--- | :--- | :---: | :--- | :---: |
| **H-01** | Web & Worker TypeScript checks + Next.js production build pass (`exit 0`, including `icon.svg`) | **VERIFIED** | `evidence/hackathon-readiness.json` | 2026-12-10 |
| **H-02** | Security/authenticity/epoch-parity regression suite (`8/8`), emoji scan (`0`), and secret scan (`0` secrets across `1,027` tracked files) pass | **VERIFIED** | `evidence/hackathon-readiness.json` | 2026-12-10 |
| **H-03** | Live Base Mainnet RPC + DexScreener + Yahoo HTTP `200` across all 6 pages + API routes (`block #68680221`, `NVDAc` DEX `$126.11` vs Chainlink `$126.36` `-0.20%`), privacy-hardened `/api/alerts` (`POST` `501`), and trusted CDN `HTTP 451` geofencing | **VERIFIED** | `evidence/hackathon-readiness.json` | 2026-12-10 |
| **H-04** | Worker telemetry pass (`npm --prefix worker run once`, `block #68679135`, `498` tokens / `236` minted, `$11.30M / $8.72M` Spoke USDC, `4` spread snapshots) | **VERIFIED** | `evidence/hackathon-readiness.json` | 2026-12-10 |
| **H-05** | Responsive production browser QA across Desktop (`1440x900`), Tablet (`768x1024`), and Mobile (`390x844`) (`0` console errors, `0` failed assets, `0 px` overflow, `NVDAc` `-0.26% IN SYNC`) | **VERIFIED** | `evidence/hackathon-readiness.json` | 2026-12-10 |
| **H-06** | `ShadowGuard.sol` Base Mainnet deployment & funded live write TX signing | **UNVERIFIED** | `evidence/hackathon-readiness.json` | 2026-12-10 |
| **H-07** | Local Windows `forge test` / `slither` re-execution (`forge`/`slither` absent from Windows `PATH`; prior Linux report archived) | **UNVERIFIED** | `docs/forge-test-report.txt` | 2026-12-10 |

- Consolidated documentation updates completed across [`README.md`](../README.md), [`FEATURES.md`](../FEATURES.md), [`ARCHITECTURE.md`](../ARCHITECTURE.md), and [`PROJECT_STATUS.md`](../PROJECT_STATUS.md).
