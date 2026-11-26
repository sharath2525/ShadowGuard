# Changelog

## 2026-11-26 — Pages 4, 5, 6 Warm Editorial UI Alignment & Documentation Refresh

### Full 6-page warm editorial fintech unification (`/guard`, `/spreads`, `/security`, `/docs`)
- Summary: aligned Page 3 (`GuardConsole.tsx`), Page 4 (`SpreadsView.tsx`), Page 5 (`SecurityAuditTerminal.tsx`), and Page 6 (`docs/page.tsx`) with Market Radar (`/`) and Stock Prices (`/architecture`) warm editorial tokens (`#FBF3E1` canvas, `#FFFAF0` cards, `2px solid #15120F` borders, resting `2px 2px 0 #15120F` offset shadows, `-2px` interactive hover lift with `#15120F` border preservation, Base Blue `#0000FF` primary CTAs/active tabs/links).
- Highlights:
  - Fixed per-row copy checkmark bug on Page 5 contract table; kept `ShadowGuard.sol` honestly badged `UNVERIFIED ON MAINNET` / `Foundry Local` when undeployed.
  - Replaced invalid Tailwind `p-4.5` / `/8` / `/12` classes in `/docs` with `p-5` and `/10`.
  - Updated root & technical documentation (`README.md`, `FEATURES.md`, `ARCHITECTURE.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`, `KNOWN_ISSUES.md`, `UI_CHANGES.md`, `docs/STATUS.md`, `docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md`).
- Verification: `tsc --noEmit` (web & worker), `node scripts/verify-status.mjs` (9/9), `node scripts/find-emojis.mjs` (0), and Chrome DevTools MCP verification across `1440x900`, `768x1024`, and mobile (`390x844` / Chrome min width).

---

## 2026-11-25 — Market Radar Warm Refinement, Regression Hotfix & Page 2 Redesign

### Warm editorial refinement & Base RPC hardening (`7caa610`, `98a6036`)
- Summary: transitioned global theme & Market Radar to `#FBF3E1` / `#FFFAF0` / `#15120F` editorial styling; purged dead/blocked RPC endpoints (`1rpc.io`, Cloudflare-challenged `llamarpc`) in favor of `base.drpc.org`, `base-rpc.publicnode.com`, `base-mainnet.public.blastapi.io`, `base.gateway.tenderly.co`, and `mainnet.base.org`; sanitized long RPC errors into readable alerts with Retry buttons.
- Aligned Page 2 (`/architecture`, `StockPriceTerminal.tsx`) to the exact warm editorial tokens (`973ee34`).

### Screener & Health Factor regression restoration (`7909879`, `9750899`, `d620fb9`)
- Summary: fixed `resolveRootDir()` in `web/src/lib/serverData.ts` so `data/coinbase-catalog-all.json` (358 assets) and `gate1-spoke-probe.json` (308 borrowers / HF histogram) load cleanly regardless of Next.js working directory; rebuilt responsive `SiteHeader.tsx` & Market Radar KPI/simulator/screener layout.

---

## 2026-11-17 to 2026-11-24 — Autonomous Worker, Base Native Primitives & Interactive Terminal Suite

### Autonomous 60m token discovery & Base native integrations (`ab4a9a8`, `1425864`, `a5954d9`)
- Summary: wired 60-minute Coinbase API + Aave V4 `MAG7_SPOKE` reserve catalog discovery in `worker/index.ts`; added Basenames ENSIP-19 resolution (`/api/resolve-basename/[name]`, `lib/basenames.ts`), Coinbase Smart Wallet ERC-5792 batch payload inspector, 200ms canonical block MEV defense visualizations, market countdown engine, opcode gas profiler, and `docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md`.

### Interactive analysis modules & emoji eradication (`050dd18`, `e9f51c5`, `a42dfa3`)
- Summary: upgraded `/spreads`, `/security`, and `/guard` with interactive Historical Crash Replayer, Empirical VaR Engine, 4-vector EVM Threat Sandbox, and Capital Efficiency Curve Optimizer; added dedicated 24/7 vs 24/5 Stock Price Terminal (`/architecture`) and 10-chapter `/docs` hub with `/architecture-3-layer.svg`; removed all consumer emojis across `web/src/` (`scripts/find-emojis.mjs`).

---

## 2026-11-16 — Product clarity and evidence review

### Product introduction and responsive shell
- Summary: added the product problem statement and inspection-first journey; rebuilt header navigation and network status; retained wallet controls; improved shared surfaces, typography, focus and touch behavior.
- Files changed: `web/src/components/ProductIntro.tsx`, `web/src/components/SiteHeader.tsx`, `web/src/app/page.tsx`, `web/src/app/layout.tsx`, `web/src/app/globals.css`.

### Radar, console, research, recovery routes & initial audit logs
- Summary: added visible refresh errors, provenance, address validation, named filter/refresh controls, `error.tsx`/`not-found.tsx` recovery routes, honest missing-data boundaries, `scripts/verify-status.mjs`, and `evidence/review-*.json`.
