# ShadowGuard UI/UX Transformation Log: `UI_CHANGES.md`

**Status:** Market Radar Premium Polish Completed & Verified  
**Operating Standard:** Base Network-Inspired Institutional Dashboard ([`UI_GUIDELINES.md`](file:///d:/BaseStock/UI_GUIDELINES.md))  
**Design References Studied:**
- **WIF League** (`wifleague.nerom.site`): High-contrast tactile panels, bold 2px+ borders, distinct tape headers, crisp typography.
- **Vernier Odds** (`vernier-odds.vercel.app`): Layered soft shadows (`0 1px 0 rgba(11,26,20,0.04), 0 12px 32px rgba(11,26,20,0.07)`), smooth pill navigation, rounded cards (12–16px), clean financial typography.
- **Base Design System** (`bds.base.org`, `brand.base.org`): Base Blue (`#0000FF`), high-contrast hierarchy, functional feedback states, sans typography with tabular nums.

**Visual Tokens:** Primary Base Blue (`#0000FF`), Canvas (`#F5F7FB`), Cards (`#FFFFFF`), Major Card Borders (`2px #BCC7D6`), Inner Dividers (`1px #E2E8F0`), Text (`#111827` / `#667085`), Semantic Status (`#15803D`, `#B45309`, `#B42318`)  
**Strict Rule:** 100% of existing functionality, smart contract write hooks, calculations, routes, and API integrations preserved untouched.

---

## 1. Market Radar Premium Section-by-Section Polish

| Section | Component / Area | Implemented Base Design System Improvements | Desktop, Tablet, Mobile & Hover Proofs | Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. Header & Telemetry** | `RadarView.tsx` (top) | High-contrast title hierarchy, official `BASE 8453` badge, pulsing Chainlink 24/5 indicator, refreshed `Refresh Telemetry` button (active scale `0.98`), solid Base Blue `Open Guard Console` CTA. Gas Telemetry bar styled as institutional HUD with floor fee, calldata footprint, and keeper cost. | [Desktop View](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-desktop.png) | **Verified** |
| **2. Four KPI Cards** | `RadarView.tsx` (KPIs) | `2px #BCC7D6` borders, soft layered shadows (`shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]`), uppercase labels with 1px dividers, smooth progress track in Card 1, 100% scope green badge in Card 2, off-hours risk badge in Card 3, 60m spinning sync badge in Card 4. Anchored resting state with subtle border/shadow highlight on hover (no vertical lift). | [Desktop View](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-desktop.png) | **Verified** |
| **3. Monday Gap Simulator** | `RadarView.tsx` (Simulator) | Segmented control with smooth 200ms transition for Single vs Multi-Asset Portfolio views. Custom gap slider with `-12.0%` danger badge, 5 quick preset pills with solid `#0000FF` active states. Health Factor visual gauge with multi-zone color bar, 4 diagnostic cards with 1px borders, and Base Blue highlighted deficit card. | [Desktop View](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-desktop.png) | **Verified** |
| **4. DEX vs Oracle Spread Radar** | `RadarView.tsx` (Spreads) | 10 clickable asset cards with `2px #BCC7D6` borders, 2–4px hover lift (`hover:-translate-y-1`), soft Base Blue shadow (`shadow-[0_10px_25px_-5px_rgba(0,0,255,0.08)]`), live price comparisons, and "Test in Simulator" button with solid Base Blue hover transition. Direct Fast-Path Terminal banner with live badge. | [Spread Card Hover](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-spread-hover.png) | **Verified** |
| **5. 358-Stock Screener** | `RadarView.tsx` (Screener) | Auto-discovery 60m sync indicator, view mode switcher (Collateral / Minted / Catalog), Grid vs Table view toggle. Sector filter chips with active solid `#0000FF` states, search input with focus ring. Interactive stock cards lift 2–4px on hover with Base Blue border; table mode with row hover highlights. Responsive pagination bar. | [Stock Card Hover](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-stock-hover.png) | **Verified** |
| **6. Health Factor Distribution** | `RadarView.tsx` (Chart) | Aggregated histogram in `2px #BCC7D6` panel, clean `#E2E8F0` gridlines, rounded bar corners, and custom tooltip with 2px `#BCC7D6` border and soft shadow. | [Desktop View](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-desktop.png) | **Verified** |
| **7. Private Position Self-Check** | `RadarView.tsx` (Lookup) | Read-only RPC badge, high-contrast address input with Base Blue focus ring, "Inspect" button with active scaling. Live result card with Basename badge, Health Factor readout, dual USDC metric cards, and 1-click rescue CTA. | [Desktop View](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-desktop.png) | **Verified** |
| **8. Footer & Canvas** | `layout.tsx`, `globals.css` | Canvas updated to `#F5F7FB`, sticky footer with `2px #BCC7D6` top border, contract link cluster with hover underlines, and verified zero-custody disclosure. | [Tablet](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-tablet.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-mobile.png) | **Verified** |

---

## 2. Complete Page-by-Page Transformation Matrix (Global)

| Phase | View & Component | Implemented Base Design System Improvements | Desktop & Mobile Verification | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | **Global Layout & Header** (`SiteHeader.tsx`, `layout.tsx`, `globals.css`) | Edge-to-edge sticky header (`border-b-2 border-[#C4CDD8] bg-white`), official Base Square `#0000FF` mark, active solid `#0000FF` route pill, Base Blue hover states, live block height telemetry, responsive mobile drawer, `border-t-2 border-[#BCC7D6]` footer. | [Desktop](file:///d:/BaseStock/docs/ui-upgraded/step1-header-desktop.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/step1-header-mobile.png) · [Drawer](file:///d:/BaseStock/docs/ui-upgraded/step1-header-mobile-drawer.png) | **Completed & Verified** |
| **Phase 2** | **Market Radar** (`RadarView.tsx`) | Premium Base Network redesign with `2px #BCC7D6` borders, `#F5F7FB` canvas, layered soft shadows, interactive card hover lift (`-translate-y-1`), Base Blue `#0000FF` active states, and 100% preserved calculations & live RPC. | [Desktop](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-desktop.png) · [Spread Hover](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-spread-hover.png) · [Stock Hover](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-stock-hover.png) · [Tablet](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-tablet.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/01-radar-premium-mobile.png) | **Completed & Verified** |
| **Phase 3** | **24/7 vs. 24/5 Stocks Terminal** (`architecture/page.tsx`, `StockPriceTerminal.tsx`) | Market Clock Bar, Oracle Mechanics Banner, Filter Controls, Table Container, Grid Cards, and Pagination Bar. Base Blue `#0000FF` active filter tabs, sector chips, hover row highlights, and interactive card lift. | [Desktop](file:///d:/BaseStock/docs/ui-upgraded/02-terminal-desktop.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/02-terminal-mobile.png) | **Completed & Verified** |
| **Phase 4** | **Guard Console** (`GuardConsole.tsx`) | Address Inspection, Decision Explainer, 3-Step Setup, 1-Click Defense Preset cards (active `#0000FF` border + glow), Capital Efficiency Optimizer, Manual Actions, Flash-Unwind Prototype, and Alerts section. Wrapped RPC error alert cards. | [Desktop](file:///d:/BaseStock/docs/ui-upgraded/03-guard-desktop.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/03-guard-mobile.png) | **Completed & Verified** |
| **Phase 5** | **Gap Log & VaR** (`SpreadsView.tsx`) | Historical Crash Replayer, Base 200ms Canonical MEV Architecture, Empirical VaR Engine, Crash Catalog, and Live Spread Timeline. Base Blue `#0000FF` active timeline stages, HF presets, category tabs, and Replay button hover states. | [Desktop](file:///d:/BaseStock/docs/ui-upgraded/04-spreads-desktop.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/04-spreads-mobile.png) | **Completed & Verified** |
| **Phase 6** | **Security & Invariants** (`SecurityAuditTerminal.tsx`) | Invariant Prober + all 4 interactive invariant cards (`hover:border-[#0000FF]` lift), Interactive Threat Sandbox + dark EVM trace terminal, Gas Profiler, and Verified Contracts table. Active attack vector triggers styled in Base Blue `#0000FF`. | [Desktop](file:///d:/BaseStock/docs/ui-upgraded/05-security-desktop.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/05-security-mobile.png) | **Completed & Verified** |
| **Phase 7** | **Protocol Documentation** (`docs/page.tsx`) | Document Outline, all 10 documentation chapters, and Tooling Suite cards (`hover:border-[#0000FF]`). Math formula wells, 3-layer comparison table, empirical evidence table, and solid `#0000FF` CTA footer. | [Desktop](file:///d:/BaseStock/docs/ui-upgraded/06-docs-desktop.png) · [Mobile](file:///d:/BaseStock/docs/ui-upgraded/06-docs-mobile.png) | **Completed & Verified** |

---

## 3. Final Verification Results

- **Zero Consumer Emojis:** `node scripts/find-emojis.mjs` → **0 emojis found** across all files.
- **Onchain Verification Proofs:** `node scripts/verify-status.mjs` → **9/9 `VERIFIED` claims passed**.
- **TypeScript Typecheck:** `npm --prefix web run typecheck` (`tsc --noEmit`) → **0 errors**.
- **Next.js Production Build:** `npm --prefix web run build` → **Compiled & generated cleanly (exit code 0)**.
- **Visual & Interactive Audit:** Every section verified on Desktop (1440×900), Tablet (768×1024), and Mobile (390×844) via Chrome DevTools MCP (`hover`, `click`, `evaluate_script`, `take_screenshot`). Interactive hover elevation, button scaling, and live Base RPC self-checks verified live.

---

## Urgent Regression Hotfix: Tokenized Stock Screener & Aave V4 Borrower Health Factor Distribution

### 1. Root Cause Identification
- **Defect 1: Stock Screener showing "0 Assets" / Empty Catalog**
  - **Root Cause:** In `web/src/lib/serverData.ts`, root resolution was hardcoded to `const ROOT_DIR = resolve(process.cwd(), '..');`. When the Next.js production/dev process was started with the workspace root (`d:\BaseStock`) as working directory, `ROOT_DIR` resolved to `d:\` instead of `d:\BaseStock`. Consequently, `DATA_DIR` (`d:\data`) and `CACHE_DIR` (`d:\.cache`) could not find `coinbase-catalog-all.json` (358 tokens) or `indexer.json`. As a result, `catalogAll` returned `null`, rendering `0 Assets` in the screener.
- **Defect 2: Health Factor Distribution showing 0 Borrowers and Inconsistent Chart**
  - **Root Cause:** Due to the path resolution failure described above, `gate1-spoke-probe.json` was also inaccessible, causing borrower telemetry to fall back to an all-zero object (`activeBorrowers: 0`, all histogram buckets 0). Additionally, the chart component previously had no distinguishing empty/loading state when borrower telemetry was syncing, rendering a blank axis.
- **Defect 3: Single-RPC Vulnerability on Outbound Calls**
  - **Root Cause:** Server and client relied on a single public RPC endpoint (`https://mainnet.base.org`). Outbound network timeouts or sandboxed environments caused `fetch failed` errors during `eth_call`.

### 2. Changes Applied
- **Robust Multi-Candidate Root Directory Resolution (`serverData.ts`):**
  - Implemented `resolveRootDir()` checking `process.env.APP_ROOT_DIR`, `process.cwd()`, `resolve(cwd, '..')`, and fallback candidates for the presence of `data/coinbase-catalog-all.json`.
  - Upgraded `readJsonSafe()` to search across candidate directories (`DATA_DIR`, `CACHE_DIR`, `ROOT_DIR`, `process.cwd()`), eliminating brittle relative path assumptions.
- **Resilient Borrower Telemetry Prioritization (`serverData.ts`):**
  - Updated telemetry fallback to ensure verified non-zero onchain borrower metrics (`308` active borrowers, `100%` single-USDC debt, `62` at-risk positions) from `gate1-spoke-probe.json` or `indexer.json` take precedence over empty zero-value fallbacks.
- **Multi-Endpoint Fallback Transport (`serverData.ts`, `Providers.tsx`, `basenames.ts`):**
  - Integrated Viem/Wagmi `fallback([http('https://mainnet.base.org'), http('https://base-rpc.publicnode.com'), http('https://1rpc.io/base'), http('https://base.llamarpc.com')])` with `10s` timeouts and automatic failover.
- **Screener & Health Factor UI Resilience (`RadarView.tsx`):**
  - Added dedicated metric pill row to Health Factor Distribution: `308 Active Borrowers`, `$7.07M USDC Debt`, `Median HF: 1.68`, `62 At-Risk (HF < 1.30)`.
  - Added honest, informative fallback state distinguishing genuine 0 borrowers from pending telemetry sync.
  - Enhanced Stock Screener empty state to provide clear guidance if search queries or sector filters return zero matches.
  - Added accessibility attributes (`id`, `name`, `aria-label`) to search and input fields.

### 3. Verification & Functional Evidence
- **Stock Screener Restored:**
  - `All Catalog`: 358 tokenized stocks fully loaded and paginated (12/page in Grid, 15/page in Table).
  - `Minted Onchain`: 72 stocks with verified onchain total supply.
  - `Aave V4 Collateral`: 8 equity collateral assets mapped directly to MAG7 Spoke reserves.
  - Live search (e.g., `"NVDA"`) filters instantaneously to `NVDAc`.
- **Health Factor Distribution Restored:**
  - Displays real aggregate data from Base Mainnet: `308 Active Borrowers`, `$7.07M USDC Debt`, `Median HF: 1.68`.
  - All 5 colored histogram bars rendered: `< 1.05` (1), `1.05–1.15` (17), `1.15–1.30` (44), `1.30–1.50` (44), `> 1.50` (202).
- **Screenshots:**
  - `docs/ui-upgraded/restored-stock-screener.png` (Desktop 1440px screener with 358 assets)
  - `docs/ui-upgraded/restored-health-factor-chart.png` (Desktop 1440px distribution with 308 borrowers)
  - `docs/ui-upgraded/restored-screener-mobile.png` (Mobile 390px responsive screener)
  - `docs/ui-upgraded/restored-health-factor-mobile.png` (Mobile 390px responsive chart)
- **Automated Validation:**
  - `node scripts/find-emojis.mjs` → 0 emojis detected across repository.
  - `node scripts/verify-status.mjs` → 9/9 `VERIFIED` status claims confirmed against evidence.
  - `npm --prefix web run typecheck` (`tsc --noEmit`) → 0 errors.



---

## 5. Warm Editorial Fintech Theme Refinement & RPC Reliability Hardening

### 1. Visual Theme Update (Market Radar & Global Shell)
- **Design Tokens Applied:**
  - Canvas / Background: `#FBF3E1` (warm off-white/parchment).
  - Surface: `#FFFAF0` (floral warm white).
  - Text & Borders: `#15120F` (deep ink black).
  - Secondary Text: `#6D6558`.
  - Accent Blue: `#0000FF` (strictly reserved for primary CTAs, active states, links, and focus rings).
  - Status Colors: `#0E9A52` (success), `#E0353A` (danger), `#FFC83D` (warning).
- **Tactile Card Hover Mechanics:**
  - Interactive cards (Spread Radar cards and Stock Screener cards in grid mode) keep their **black/ink border** on hover (`border-2 border-[#15120F]`).
  - Cards smoothly lift `-2px` (`hover:-translate-y-[2px]`).
  - Offset shadow expands from `2px 2px 0 #15120F` to `6px 6px 0 #15120F` with soft `0 10px 20px rgba(21,18,15,0.10)`.
  - Non-interactive informational panels (KPIs, Telemetry, Histogram) remain stable with no lift.

### 2. Base Mainnet RPC Hardening & Error Sanitization
- **Issue Investigated:** User reported `fetch failed` error on `/guard` when clicking "Load" on connected wallet address (`getUserAccountData` on spoke `0x17905Db0e4A3514467539956c084180616AE7B8D`).
- **Root Cause:**
  1. The fallback transport contained discontinued endpoint `https://1rpc.io/base` (HTTP 410 Discontinued) and Cloudflare-blocked endpoint `https://base.llamarpc.com` (HTML 502/Cloudflare challenge).
  2. When the primary `mainnet.base.org` experienced transient rate-limiting spikes, Viem failed through to the broken endpoints, causing the entire client call to reject with `fetch failed`.
  3. `GuardConsole.tsx` previously dumped the raw JSON-RPC body and contract bytecode into the error alert.
- **Resolution:**
  1. Purged deprecated endpoints and replaced with verified healthy, low-latency Base Mainnet nodes:
     - `https://base.drpc.org` (~135ms)
     - `https://base-rpc.publicnode.com` (~214ms)
     - `https://base-mainnet.public.blastapi.io` (~356ms)
     - `https://base.gateway.tenderly.co` (~455ms)
     - `https://mainnet.base.org` (~359ms)
  2. Applied this resilient multi-transport to `serverData.ts`, `Providers.tsx`, and `basenames.ts`.
  3. Sanitized error presentation in `GuardConsole.tsx` to display human-readable guidance with an integrated one-click "Retry" button.
  4. Verified live: Address querying on both `/guard` and Market Radar (`/`) resolves cleanly in <250ms with 0 errors.


---

## 6. Page 2: 24/7 vs. 24/5 Tokenized Stock Prices (`/architecture`) Redesign

### 1. Summary of Changes
- **Files Modified:**
  - `web/src/app/architecture/page.tsx`
  - `web/src/components/StockPriceTerminal.tsx`
- **Design Alignment with Market Radar:**
  - Unified page header (`BASE 8453` badge, `24/7 DEX vs 24/5 Wall St Pricing` live badge, bold `#15120F` typography, ink-bordered `Read Architecture Docs →` button).
  - Non-interactive **Live 24/7 vs 24/5 Telemetry** panel with `2px #15120F` border, `2px 2px 0 #15120F` shadow, live ET clock + Monday countdown pill, and 4 separated `#FBF3E1` status wells (Wall Street Session, Layer 1 · 24/7 DEX, Layer 2 · TradFi Market, Layer 3 · Aave V4 Oracle).
  - **Oracle Mechanics** strip matching Market Radar's gas telemetry HUD (`ORACLE MECHANICS` pill, `24 Hours` heartbeat, `0.50%` deviation, Monday opening bell note).
  - **Stock Category Tabs & Filters:** Dynamic asset counts (`Minted on Base (72)`, `Aave V4 Collateral (8)`, `All Equities (358)`), Market Radar segmented tab bar, Grid/Table toggle, ink-bordered search input, and sector chips (`All Sectors`, `AI & Chips`, `Tech Giants`, `Crypto & Disruptive`, `Consumer & EV`, `Healthcare`).
  - **Stock Comparison Table:** Outer `2px #15120F` border + `2px 2px 0 #15120F` shadow, `#FBF3E1` header row, `1px #E6DAC4` row dividers, `#FBF3E1/75` row hover, crisp single-line badges, aligned tabular figures across all 3 pricing layers, missing-feed honesty (`—` / `NO PRICE DATA`), contract copy action, Base Blue `Simulate Gap` CTA, and responsive horizontal scroll on small viewports while fitting 100% cleanly within 1440px desktop (`1151px` container).
  - **Stock Grid View:** Warm `#FFFAF0` cards with `2px #15120F` ink borders, `2px 2px 0 #15120F` resting shadow, `-2px` upward hover lift with `6px 6px 0 #15120F` shadow (border remains black `#15120F`), 3-layer price wells, contract copy button, `Simulate Gap` button, and reduced-motion support.
  - **Empty/Missing States & Pagination:** Dashed `#15120F` empty states for both Table and Grid views plus Market Radar-matching numbered pagination bar.


---

## 7. Page 3 (Phase 1): Guard Console (`/guard`) UI Upgrade

### 1. Summary of Changes
- **File Modified:** `web/src/components/GuardConsole.tsx` (Pages 1 & 2 and all smart contract/Wagmi write hooks left untouched).
- **Theme Alignment with Pages 1 & 2:**
  - **Header & Configuration Alert:** Added Market Radar header badges (`BASE 8453`, `YOUR POSITION · YOUR LIMITS`, dynamic Guard status pill) and `2px #15120F` ink-bordered configuration notice (`bg-[#FFC83D]/20`).
  - **Borrower Inspection & Decision Explainer:** Upgraded to `#FFFAF0` panels with `2px #15120F` borders, `2px 2px 0 #15120F` offset shadows, `#FBF3E1` Coverage Capacity wells, `#E0353A` alert banners with integrated **Retry** button, tabular stats cards (`Current HF`, `Needed USDC`, `Executable Now`), and dashed `#15120F` empty states.
  - **3-Step Onboarding & ERC-5792 Acceleration:** Added inline disabled-state explanations, `#FBF3E1` atomic acceleration banner with dark terminal JSON payload inspector, and explicit step status badges (`COMPLETED` in `#0E9A52`, `STEP 1/2/3`, `CONFIGURED`).
  - **1-Click Risk Presets & Curve Optimizer:** Converted preset cards into keyboard-accessible buttons matching Market Radar card lift (`-2px`, `6px 6px 0 #15120F` hover shadow, border stays `#15120F`) with Base Blue `ACTIVE` states; upgraded optimizer inputs, range slider, debt presets, 3 dynamic outcome cards (`Survivable Flash Crash`, `Required Pre-Authorized Buffer`, `Active Capital Efficiency`), and `Apply to Configuration` CTA.
  - **Manual Actions, Flash-Unwind & Alert Prototype:** Updated buttons with `2px #15120F` borders, offset shadows, clear unavailable tooltips/pills, preserved all `UNVERIFIED` prototype disclaimers, and styled Chainlink Automation adapter telemetry in `#FBF3E1`.


---

## 8. Page 4 (Gap Log) & Page 5 (Security) UI Upgrades

### Page 4: Gap Log (`/spreads` — `SpreadsView.tsx`)
- **Header & Replayer:** Aligned header badges (`BASE 8453`, `RESEARCH ENGINE · n=1,575 WEEKENDS`), Base Blue `Configure Defense` CTA, `#FFFAF0` / `#FBF3E1` replayer container, `2px #15120F` inputs, stage timeline buttons, strongly separated `WITHOUT DEFENSE` (`#E0353A`) vs `WITH SHADOWGUARD` (`#0E9A52`) outcome cards, and stage-aware mechanism trace.
- **200ms Block 1 Sequence & VaR Engine:** Styled 3-step `T+0ms / T+40ms / T+120ms` cards, `99.9% Net Capital Saved` payoff bar, VaR slider & presets, 3 metric cards, and `Pre-Authorize` CTA.
- **Crash Catalog & Spread Timeline:** Upgraded table to `2px #15120F` outer border + `#FBF3E1` header + row hover + selected-event highlighting; styled Recharts `LineChart` with `#FBF3E1` well, `#E6DAC4` gridlines, `#FFFAF0` ink-shadowed tooltip, and series toggles.

### Page 5: Security (`/security` — `SecurityAuditTerminal.tsx`)
- **Header & Prober Banner:** Added Market Radar badge cluster (`BASE 8453`, `AUDIT WORKSTATION · INVARIANT PROBER`, live RPC probe indicator), Base Blue `Run Live Onchain Audit` CTA, and honest RPC/block status summary with `CHECKING` / `UNAVAILABLE` states on `/api/block` failure.
- **Invariant Prober & Threat Sandbox:** Styled INV-1 to INV-4 cards as non-interactive `#FBF3E1` ink-bordered panels with `2px 2px 0 #15120F` shadows; converted Threat Vector cards into interactive lifted buttons (`-2px` hover lift, `#15120F` border) paired with `#0A0D14` `ILLUSTRATIVE EVM EXECUTION TRACE (SANDBOX)` terminal (`Illustrative Trace · Not a Live Tx`).
- **Gas Profiler & Contracts Directory:** Styled 4 gas metric cards (`2,100–2,600 gas`), `~48,500 gas` summary bar, and verified contract table (`ShadowGuard.sol` honestly marked `UNVERIFIED ON MAINNET` / `Foundry Local` when undeployed, fixed per-row copy checkmark bug, `VERIFIED` + Basescan links for `MAG7_SPOKE`, `GIVER_POSITION_MANAGER`, and `USDC`).

---

## 9. Page 6: Protocol Documentation (`/docs`) UI Upgrade

### File Modified
- `web/src/app/docs/page.tsx` (Pages 1–5 left untouched; existing chapters, equations, architecture SVGs, and empirical claims preserved).

### Visual & Layout Upgrades
- **Header & Navigation Badges:** Added editorial badge row (`BASE 8453`, `PROTOCOL WHITEPAPER · SPECIFICATIONS · EVIDENCE`, `9 Onchain Claims Verified` with `#0E9A52` indicator) and interactive `Security Workstation ->` button matching Pages 1–5 (`2px #15120F` border, `2px 2px 0 #15120F` shadow, `-2px` hover lift).
- **Interactive Document Outline (`#FFFAF0` panel, `2px #15120F` border):** Converted chapter jump cards (`data-testid="docs-nav-*"`) into tactile `#FBF3E1` cards with `2px #15120F` borders, resting `2px 2px 0 #15120F` shadow, and `-2px` lift + `6px 6px 0 #15120F` hover shadow while keeping borders strictly `#15120F`.
- **Chapters 1–10 Warm Surfaces & Spacing:** Updated chapter shells to `#FFFAF0` with numbered `#15120F` chapter badges, subtle `#E6DAC4` dividers, `#FBF3E1` inner callouts and monospace formula blocks, valid Tailwind `p-5` padding across all chapter cards, and `bg-[#0E9A52]/10` / `bg-[#E0353A]/10` tinted callouts.
- **Diagrams, Tables & Tooling Cards:** Preserved `/architecture-3-layer.svg` diagram with `SVG` and `PNG` download actions inside a crisp `#FBF3E1` frame; upgraded Section 4 comparison matrix and Section 6 Empirical Onchain Evidence table (`2px #15120F` frame, `#FBF3E1` sticky/bordered headers, `#0E9A52` highlight column, verified block/hash provenance); styled Section 5 tooling suite cards as lifted links to `/architecture`, `/`, `/spreads`, and `/guard`.
- **CTA Footer:** Applied Base Blue (`#0000FF`) action band with `2px #15120F` border, `4px 4px 0 #15120F` offset shadow, and high-contrast `#FFFAF0` navigation buttons back to Market Radar and 3-Layer Architecture.

---

## 10. Phase 1: Spread Timeline Audit & Repair (`/spreads`)

### Root Causes Identified
- `.cache/spreads.json` persisted only 1 historical snapshot (`2026-11-12T20:00:16.209Z`), causing `<LineChart>` to render isolated floating dots with 0 connecting trend lines and no explanation.
- `SpreadsView.tsx` plotted `offchainVsChainlinkPct ?? dexVsChainlinkPct` (silently preferring Yahoo Finance offchain quotes ahead of Aerodrome DEX spread), lacked sample/freshness provenance, and formatted X-axis labels (`HH:MM`) without calendar dates.
- Three chart selectors (`NVDAc`, `AAPLc`, `TSLAc`) were hardcoded UI toggles in `SpreadsView.tsx` despite `worker/index.ts` and `/api/spreads` logging all 8 Aave V4 equity reserves (expansion deferred for user approval).
- `worker/index.ts` used a single RPC transport without failover and risked clobbering the 308-borrower baseline during >40k-block catch-up gaps; `/api/spreads` cached responses for `s-maxage=60` without a UI Refresh control.

### Corrections & UI Enhancements Applied
- **True DEX Metric & Provenance (`SpreadsView.tsx`, `/api/spreads/route.ts`):** Switched series mapping to `dexVsChainlinkPct`, switched `/api/spreads` to `no-store`, added client `Refresh` button with loading + retained-data error handling, added Snapshot Count / UTC Date-Time / Market Session / `Oracle Frozen Window` / `STALE SNAPSHOT` badges.
- **Honest Timeline States (`SpreadsView.tsx`):** Single observations (`< 2` non-null snapshots) no longer masquerade as a historical trend line; they render explicit `Insufficient History` cards with exact single-snapshot DEX/Chainlink readouts. Zero-snapshot and all-series-hidden states display clear contextual notices.
- **Readable Multi-Point Chart (`SpreadsView.tsx`):** Added `0%` `<ReferenceLine />`, signed 2-decimal Y-axis labels, unambiguous `MMM D HH:mmZ` X-axis ticks, custom warm-editorial `<Tooltip />` with DEX vs Oracle prices, and accessible snapshot table across Desktop and Mobile (`390x844`).
- **Worker & Screener Guards (`worker/index.ts`, `serverData.ts`):** Added 5-endpoint Base RPC `fallback([...])` + isolated startup steps + non-empty snapshot guard + `skippedHistoryGap` borrower guard in `worker/index.ts`, and `allBaseStocks` cache guard in `serverData.ts`.
