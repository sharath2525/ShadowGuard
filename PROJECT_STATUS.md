# ShadowGuard — Honest Project Status, Verification & Submission Ledger

Verified repository status as of **`2026-12-10`**, separating genuinely verified live components, client simulations, quarantined prototypes, exact **PASS / FAIL / NOT TESTED** checks, open deployment blockers, and **Track 3: Programmable Stock Markets** hackathon submission materials.

---

## 1. Executive Reality Summary

All security, API-privacy, live DexScreener / Yahoo / Chainlink price sync (`fetchLiveMarketQuotes`), holiday clock, empirical VaR, reserve-parameter, build, and responsive browser QA fixes are **implemented and verified locally (`2026-12-10`)**:
- `npm --prefix web run typecheck`, `npm --prefix worker run typecheck`, `npm --prefix web run build`, `node scripts/regression-tests.mjs` (`8/8 PASS`), `node scripts/find-emojis.mjs` (`0` emojis), `npm --prefix worker run once` (`block 68679135`, `498` tokens / `236` minted, `4` spread snapshots), live Base Mainnet HTTP/API probes (`block 68680221`, `NVDAc` `-0.20%` `IN SYNC`), and full Desktop (`1440x900`) / Tablet (`768x1024`) / Mobile (`390x844`) UI QA (`0` console errors, `0` failed assets including `icon.svg`, `0 px` horizontal overflow) all passed.
- **Explicit Pre-Submission Blockers Remaining (`UNDEPLOYED ON MAINNET`):**
  1. Per `AGENTS.md` zero-keys rule, no `.env` or deployer/keeper key exists on disk.
  2. `ShadowGuard.sol` is **not deployed on Base Mainnet (`8453`)** (`SHADOW_GUARD_ADDRESS === null`), keeping write onboarding Steps 2–3, `Run Guard Now`, `Skip`, and `Revoke` safely gated/disabled on `/guard`.
  3. `NEXT_PUBLIC_BASE_BUILDER_CODE` is unset (`builderCode === null`).
  4. Foundry (`forge`/`cast`/`anvil`) and `slither` are not installed on this Windows host `PATH` (only archived prior Linux Foundry/Slither reports exist in `docs/`).
  5. Secondary contracts (`ShadowGuardFlashRepay.sol`, `ShadowGuardAutomationAdapter.sol`, `MorphoBlueGuardAdapter.sol`) remain explicitly **`QUARANTINED`** and excluded from deployment.

---

## 2. Component Status Classification Matrix (`2026-12-10`)

| Component / File | Classification | Verified Runtime Behavior |
| :--- | :---: | :--- |
| **`ShadowGuard.sol`** | **ARCHIVE TESTED / UNDEPLOYED** | Non-custodial immutable router (`DeployShadowGuard.s.sol`). Archived Linux Foundry (`37/37 PASS`) + Slither (`0` High/Med). **Undeployed on Base `8453` (`guardAddress === null`).** |
| **Core APIs (`/api/block`, `/api/radar`, `/api/position/[address]`, `/api/simulate/[address]`, `/api/resolve-basename/[name]`, `/api/spreads`)** | **LIVE RPC / MARKET / DISK** | Verified HTTP `200` against live Base Mainnet block `68680221`: `/api/block` returns `gasPriceGwei` (`0.006`); `/api/radar` merges `9` live Spoke reserves (`$11.30M / $8.72M` USDC at `68679135`), `498` catalog tokens, and live DexScreener + Yahoo Finance equity quotes (`NVDAc` DEX `$126.11` vs Chainlink `$126.36` = `-0.20%`); `/api/spreads` includes `gate1Reserves` & empirical `gate0` intervals. |
| **`/api/status` & `/api/keeper/status`** | **LIVE RPC + HONEST GATES** | Runs live `verifyGuardDeployment()` bytecode/immutable checks & `MAG7_SPOKE.isPositionManagerActive(GIVER)` (`spokeGiverActive: true`). Returns `contractVerification: null` & `guardAddress: null` while undeployed. |
| **`/api/alerts`** | **PRIVACY-HARDENED READ-ONLY** | Unauthenticated `Map` / `targetContact` leak removed. `GET /api/alerts?address=0x...` returns read-only HF threshold preview (`prototypeOnly: true, subscription: null`); `POST /api/alerts` returns `HTTP 501` (`deliveryConnected: false`). |
| **`middleware.ts` (`HTTP 451`)** | **VERIFIED LIVE** | Enforces `HTTP 451` strictly on CDN-verified headers (`x-vercel-ip-country` / `cf-ipcountry`) for `/guard`, `/api/keeper/*`, `/api/simulate/*`. Verified `x-country-code: US` & `?country=US` are ignored unless `ALLOW_TEST_COUNTRY_HEADER=true`. |
| **`Providers.tsx` & `SiteHeader.tsx`** | **VERIFIED LIVE** | Mounts both **`coinbaseWallet`** (Coinbase Wallet SDK) and **`injected()`** connectors cleanly in `next build` (`web/next.config.ts` aliases unused optional connectors); polls `/api/block` every `15s`. |
| **Worker (`worker/index.ts`)** | **VERIFIED ON-DEMAND** | `npm --prefix worker run once` exited `0` at block `68679135`, discovering `+20` new B20 tokens (`478 -> 498`, `236` minted), filtering strict `baseToken.address` matches with DST-aware ET holiday/session logic, and appending spread snapshot `#4` (`Nov 12`, `Nov 26`, `Dec 8`, `Dec 10`). |
| **Market Radar (`/`, `RadarView.tsx`)** | **LIVE + CLIENT SIM** | Live Base RPC gas telemetry (`0.006 Gwei`), real catalog freshness badge, honest `Unavailable` / `No DEX Pool` badges on unpriced stocks (`MSTRc`, `AMDc`), live Aerodrome DEX spreads (`NVDAc` `-0.21%`), and portfolio simulator initialized from live reserve oracle prices. |
| **Stock Prices (`/architecture`, `StockPriceTerminal.tsx`)** | **VERIFIED LIVE** | Fixed `fetchLiveMarketQuotes` so Layer 1 (`$126.03` live Aerodrome DEX), Layer 2 (`$125.97` NYSE Live Quote / Last Market Close), and Layer 3 (`$126.36` live Chainlink Oracle) track within `-0.26% IN SYNC`, never cloning Chainlink to DEX or mixing Nov 12 snapshots; full `2026–2027` NYSE holiday calendar and `Non-Collateral` LTV labels. |
| **Guard Console (`/guard`, `GuardConsole.tsx`)** | **SAFETY-GATED (WRITES BLOCKED)** | Enforces Chain ID `8453`, connected-vs-inspected match, bytecode verification (`guardVerification.verified`), **Pre-Signing Approval Safety Receipt**, cumulative vs `maxPerTx` + emergency overshoot warnings, `safetyConfirmed` checkbox, capability-aware `useCapabilities` EIP-5792 vs `3-Step EOA Onboarding`, independent 1-step revokes, `QUARANTINED` FlashRepay/Automation badges, and read-only Alerts preview. Write execution stays cleanly disabled while `guardAddress === null`. |
| **Gap Log (`/spreads`, `SpreadsView.tsx`)** | **EMPIRICAL SIM + TIMELINE** | Empirical VaR interpolates real `gate0-gaps.json` `exceedanceCounts` (`n=1,575`, e.g., `4/1,575 = 0.25%` at `HF 1.10`, `0/1,575` at `HF 1.18`); Crash Replayer uses per-reserve CF & `5.5%` / `6.5%` liquidation bonuses; Section F timeline plots `4` real snapshots (`Nov 12`, `Nov 26`, `Dec 8`, `Dec 10`). |
| **Security (`/security`, `SecurityAuditTerminal.tsx`)** | **LIVE STATUS + ILLUSTRATIVE SANDBOX** | Removed hardcoded `58241080` / `0x5FbDB231` / pre-stamped `VERIFIED`. Probes `/api/block` + `/api/status`, reporting `UNDEPLOYED GUARD (1/4 Verified)` honestly on mainnet; Threat Sandbox clearly badged `RULE SIMULATION (NOT LIVE TX)`. |
| **Docs (`/docs`, `docs/page.tsx`)** | **VERIFIED UPDATED** | Reconciled Coinbase ADGM B20 framing, `MAG7_SPOKE` `Reserve 7` USDC, `3 Fuzz + 4 Checks`, illustrative Block-1 copy, and Smart Wallet EIP-5792 details. `/architecture-3-layer.svg` loads `200 OK`. |
| **Quarantined Solidity (`FlashRepay`, `AutomationAdapter`, `MorphoBlueAdapter`)** | **QUARANTINED** | Marked `@custom:security QUARANTINED`; excluded from `DeployShadowGuard.s.sol` and all runtime transaction flows. |

---

## 3. Verification Matrix: PASS / FAIL / NOT TESTED (`2026-12-10`)

Evidence artifact: [`evidence/hackathon-readiness.json`](./evidence/hackathon-readiness.json)

| Verification Item | Result | Exact Evidence & Notes |
| :--- | :---: | :--- |
| `npm.cmd --prefix d:\BaseStock\web run typecheck` | **PASS** | `tsc --noEmit` exited `0` (0 TypeScript errors). |
| `npm.cmd --prefix d:\BaseStock\worker run typecheck` | **PASS** | `tsc --noEmit` exited `0` (0 TypeScript errors). |
| `npm.cmd --prefix d:\BaseStock\web run build` | **PASS** | `next build` exited `0` after `next.config.ts` optional-connector aliases & clean retry after transient Windows `EPERM mkdir`; all 6 pages + 9 APIs + `icon.svg` + Middleware built into `web/.next-build`. |
| `node d:\BaseStock\scripts\regression-tests.mjs` | **PASS** | `8 / 8` tests passed (`SecurityAuditTerminal`, `/api/alerts`, `GuardConsole`, `RadarView`/`StockPriceTerminal`, empirical `gate0` VaR, `/docs`, `DeployShadowGuard` / quarantine, live DEX/oracle epoch parity). |
| `node d:\BaseStock\scripts\find-emojis.mjs` | **PASS** | Exited `0` (`0` consumer emojis in `web/src/**/*.ts*`). |
| `node d:\BaseStock\scripts\verify-status.mjs` | **PASS** | Exited `0`; all `VERIFIED` rows in [`docs/STATUS.md`](./docs/STATUS.md) backed on disk. |
| Tracked file secret scan (`git ls-files`, `1,027` files) | **PASS** | `0` real private keys, API keys, or webhook tokens in tracked files. `.env` & `web/.env` absent. |
| Live Next.js Production Server & Base RPC API Probe (`npm start`) | **PASS** | All 6 SSR pages (`/`..`/docs`) + all APIs (`/api/block`, `/api/status`, `/api/radar`, `/api/spreads`, `/api/keeper/status`, `/api/resolve-basename/jesse.base.eth`, `/api/simulate/...`) returned HTTP `200` at live Base block `68680221` (`NVDAc` `-0.20%`, `gasPriceGwei: 0.006`). |
| Privacy & Geofencing Security Probes (`/api/alerts` + `middleware.ts`) | **PASS** | `GET /api/alerts` returned read-only preview (`subscription: null`); `POST /api/alerts` returned `501`; forged `x-country-code: US` & `?country=US` ignored (`200`); trusted `x-vercel-ip-country: US` & `cf-ipcountry: RU` blocked (`451`). |
| `npm.cmd --prefix d:\BaseStock\worker run once` (Live Base RPC) | **PASS** | Exited `0` at block `68679135`; catalog updated `478 -> 498` tokens (`236` minted); appended spread snapshot `#4` (`REGULAR_NYSE`). |
| Browser QA across Desktop (`1440x900`), Tablet (`768x1024`), Mobile (`390x844`) | **PASS** | Verified via `browser` subagent on `http://127.0.0.1:3011`: `0` console/pageerrors, `0` failed assets (including `icon.svg`), `0 px` horizontal overflow on all routes, `NVDAc` `-0.26%` `IN SYNC`, and `Samples: 4` on `/spreads`. |
| Live `forge test` / `slither` re-execution on Windows host | **NOT TESTED** | `forge`, `cast`, `anvil`, and `slither` are not installed on local Windows `PATH` (`where.exe` confirmed missing); prior Linux test suite output (`37/37` core tests) is archived in `docs/forge-test-report.txt`. |
| Mainnet `ShadowGuard.sol` deploy & funded wallet write TX | **NOT TESTED** | Blocked intentionally by `AGENTS.md` Rule 1 (`Zero Keys & No Signing`) and pending deployer key / gas approval from repository owner. |
| Continuous hosted worker daemon & public deployment URL | **NOT TESTED** | Verified locally (`next start` + `worker run once`); cloud deploy (Vercel + persistent worker + Base Builder Code) pending user setup. |

---

## 4. Track 3 (`Programmable Stock Markets`) Submission Checklist

Target Track: **Track 3 — Programmable Stock Markets** (`https://www.base.org/stocksmaxxing`, deadline **Dec 12, 2026, 23:59 UTC**):

- [x] Real Base Mainnet (`8453`) read integrations (`MAG7_SPOKE`, Chainlink 24/5 feeds, B20 ERC-8056 catalog, Basenames `L2Resolver`, Base gas telemetry).
- [x] Non-custodial, bounded Solidity guardrail design (`ShadowGuard.sol`) with strict CEI, zero collateral withdrawal capability (`GIVER` repay-only), and explicit allowance safety receipts.
- [x] Empirical 5-year MAG7 gap dataset (`n=1,575` weekends, `350` holidays) powering non-fabricated VaR & reserve-exact crash replay simulations.
- [x] Full privacy & security hardening (`/api/alerts` webhook exposure eliminated, trusted CDN HTTP `451` geofencing, unsafe secondary adapters quarantined, zero fake `VERIFIED` mocks).
- [ ] **Owner Action Needed 1:** Deploy `ShadowGuard.sol` (`foundry/script/DeployShadowGuard.s.sol`) to Base Mainnet on a Linux/WSL/CI runner with Foundry, record Basescan verified address in `SHADOW_GUARD_ADDRESS` + `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS`.
- [ ] **Owner Action Needed 2:** Register Base Builder Code on `https://base.dev` -> set `NEXT_PUBLIC_BASE_BUILDER_CODE`.
- [ ] **Owner Action Needed 3:** Deploy `web/` to Vercel (with edge CDN geo headers enabled) + run `worker` continuously (`npm --prefix worker run dev`), update README/submission links with live URL.
- [ ] **Owner Action Needed 4:** Record ~2–3 minute Loom walkthrough using the script below, post demo clip on X tagging `@buildonbase`, and submit the Base Stocks Maxxing Google Form (`https://docs.google.com/forms/d/e/1FAIpQLSeS8uKavZzuH9-vB6bq3oaOsnxTDsrcLtekLBipzW-9x2A3HQ/viewform`).

---

## 5. Ready-to-Record Loom Demo Walkthrough Script (~2.5 min)

1. **0:00–0:25 | The Hook (`/`, Market Radar):**
   - *"Markets close. Your debt stays open."* Explain how Coinbase ADGM B20 stocks trade `24/7` on Aerodrome while Wall Street and Chainlink `24/5` equity feeds freeze over nights, weekends (`~61.5h`), and US holidays. Point out live Base block & gas telemetry, `498` tokenized stocks (`236` minted), and `$11.30M / $8.72M` Spoke USDC exposure.
2. **0:25–0:55 | Empirical Risk Proof (`/spreads` & `/architecture`):**
   - Switch to `/architecture`: show real ET session clock + `No DEX pool` / `Non-Collateral` honesty labels (no fabricated prices).
   - Switch to `/spreads`: show "Alex's" `-16.8%` `NVDAc` gap replay (`$12k` collateral @ `70%` CF / `$7.5k` debt) hitting `0.932 HF` and incurring a `$412.50` (`5.5%`) liquidation bonus without defense, vs saving capital via bounded `GIVER` repay. Slide Empirical VaR to `1.10` (`4 / 1,575` historical weekends breached -> `0.25%`).
3. **0:55–1:45 | Non-Custodial Guardrail & Wallet Safety (`/guard`):**
   - Show `/guard` inspection mode & **Pre-Signing Approval Safety Receipt**: point out Chain ID `8453`, connected-vs-inspected check, verified contract gating, finite USDC cap (never unlimited `uint256`), cumulative vs `maxPerTx` & emergency overshoot disclosures, EIP-5792 Smart Wallet batch vs `3-Step EOA` transparency, and independent 1-step revocation buttons. Point out honestly whether `ShadowGuard.sol` is pending mainnet deployment or live-deployed at capture time.
4. **1:45–2:20 | Onchain Verification Honesty & Audit Trail (`/security` & `/docs`):**
   - Open `/security`: show real `/api/status` & `/api/block` verification (distinguishing verified Base `MAG7_SPOKE` `INV-3` from pending contract deployment, never faking green badges), plus deterministic Threat Sandbox simulation rules. Close on `/docs` 3-layer diagram.

---

## 6. X (Twitter) Launch Draft

> Markets close for `61.5` hours every weekend. Your onchain USDC debt on Base stays open.
>
> Built **ShadowGuard** for the @buildonbase **Stocks Maxxing** hackathon (Track 3: Programmable Stock Markets):
> - Non-custodial USDC repayment guardrail for **Aave V4 MAG7_SPOKE** (`AAPLc`–`SPCXc` B20 collateral, repay-only `GIVER`, finite USDC cap, 1-click independent revokes)
> - Live `478`-token Coinbase B20 radar + honest DEX/Chainlink spread tracker
> - `5`-year empirical weekend/holiday VaR & gap crash simulator (`n=1,575` weekends)
> - Pre-signing safety receipts, EIP-5792 capability detection & ERC-8021 Base attribution
>
> Demo walkthrough + open architecture breakdown below 👇 #Base #StocksMaxxing #DeFi
