# ShadowGuard UI/UX Transformation Plan: `UI_CHANGES.md`

**Status:** Plan Authored — Awaiting User Review & Approval  
**Operating Standard:** Base Network-Inspired Institutional Dashboard  
**Color Tokens:** Base Blue (`#0000FF`), Canvas (`#F8FAFC`), Cards (`#FFFFFF`), Borders (`#D9E0E8`), Text (`#111827` / `#667085`)  
**Strict Rule:** 100% of existing functionality, smart contract interactions, wagmi hooks, and risk formulas preserved.

---

## 1. Master Page-by-Page Transformation Roadmap

| Phase | View & Component | Core Planned Improvements | Strict Functional Invariants Maintained | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | **Global Layout & Header** (`layout.tsx`, `SiteHeader.tsx`, `globals.css`) | - Grounded, full-width edge-to-edge navbar (`border-b border-[#D9E0E8] bg-white`).<br>- Official Base Square brand lockup & `Base Mainnet` pill.<br>- High-contrast tab items with active Base Blue indicator (`#0000FF`).<br>- Real-time Base block height & gas telemetry pill.<br>- Responsive slide-down mobile drawer with auto-close on navigation. | Zero routing changes. All 6 view tabs (`/`, `/architecture`, `/guard`, `/spreads`, `/security`, `/docs`) and wallet connect/disconnect flows preserved. | **Completed & Verified** |
| **Phase 2** | **Market Radar** (`RadarView.tsx`) | - Clearly visible 2px `#C4CDD8` borders around all major cards, panels, and functional sections; clean 1px `#D9E0E8` inner dividers.<br>- Noticeable `#0000FF` Base Blue hover borders, soft blue elevation shadows, and lift transitions on all interactive cards (KPI cards, Spread Radar cards, Stock Screener cards).<br>- Explicit default, hover, active, selected (`#0000FF` fill), focus-visible, and disabled states across all buttons, segmented tabs, filter chips, gap presets, inputs, and table rows.<br>- Verified default and hovered computed styles and screenshots via Chrome DevTools MCP (`hover` + `take_screenshot`). | Zero calculation changes. Exact Aave V4 HF formula, simulated repayment, and Basename ENSIP-19 resolution preserved. | **Completed & Refined** |
| **Phase 3** | **24/7 vs. 24/5 Stocks** (`StockPriceTerminal.tsx`) | - Live market status clock with pulsing green indicator.<br>- Clean segmented track for Table vs. Card views.<br>- 3-Layer price comparison cards with solid 1px borders `#D9E0E8`.<br>- Tabular monospace prices for Aerodrome DEX, Wall St Close, and Aave Chainlink.<br>- Spread divergence chips styled with high-contrast semantic borders. | All 8 MAG7 contract addresses, live DexScreener/Aerodrome math, and Chainlink freeze states preserved. | Planned |
| **Phase 4** | **Guard Console** (`GuardConsole.tsx`) | - Institutional borrower honesty card with verified onchain data.<br>- Copyable markdown decision explainer & historical crash backtest badge.<br>- Collapsible EIP-5792 dark monospace terminal (`#0A0D14`) for Coinbase Smart Wallet atomic batching.<br>- 1-Click risk defense preset cards with micro-elevation and hover lift.<br>- Interactive safety curve range slider with real-time HF restoration.<br>- 3-Step Guided Setup (GIVER, USDC, Config) with clean step numbers.<br>- 1-Click Full Revoke button with clear warning modal. | Wagmi `useWriteContract`, Base Paymaster gas sponsorship, GIVER Router calls (`repayDebt`), and approval flows 100% untouched. | Planned |
| **Phase 5** | **Gap Lab / Gap Log** (`SpreadsView.tsx`) | - Interactive Historical Crash Replayer with clean dual comparison cards (`WITHOUT DEFENSE` vs `WITH SHADOWGUARD`).<br>- Base 200ms Canonical Fast-Block MEV Protection Architecture timeline (T+0ms, T+40ms, T+120ms).<br>- Statistical Value-at-Risk (VaR) Engine with health factor slider and bento metrics.<br>- Clean filterable historical event matrix. | All 5 historical crisis datasets, 200ms canonical block latency benchmarks, and VaR models preserved. | Planned |
| **Phase 6** | **Security & Invariants** (`SecurityAuditTerminal.tsx`) | - Live Onchain Audit Workstation header with 100% Invariants Verified score banner.<br>- 4 Formally Verified Invariant cards (Zero Custody, Bounded Allowance, Single-USDC Scope, Rate Limiting) with clean code boxes.<br>- Interactive Threat Sandbox with 4 exploit vector triggers and dark EVM execution trace terminal.<br>- Base Op-Stack Gas Profiler tiles and verified contracts directory table. | All 4 formal invariant definitions, EVM opcode gas measurements (~48.5k gas), and contract addresses preserved. | Planned |
| **Phase 7** | **Documentation** (`web/src/app/docs/page.tsx`) | - Clean whitepaper header with Base Blue badge.<br>- Bento chapter outline with smooth navigation anchors.<br>- Math formula boxes in crisp white containers with `#0000FF` accents.<br>- 7-Dimension 3-Layer Comparison Matrix table.<br>- Empirical Onchain Evidence table with verified monospace claim IDs.<br>- Autonomous 60-Minute Token Discovery engine chapter. | All 10 documentation chapters, mathematical proofs, and 9 verified onchain evidence claims preserved. | Planned |

---

## 2. Review & Execution Protocol

1. **Step 1 Review:** User reviews `UI_BASELINE.md`, `UI_GUIDELINES.md`, and this transformation plan in `UI_CHANGES.md`.
2. **Approval Gate:** Implementation begins ONLY after user approves the plan.
3. **Execution Order:** One phase at a time.
   - For each phase: inspect, implement the exact Base Design System standards, test desktop and mobile, run typecheck, and present the before/after screenshots and results to the user before advancing to the next phase.
4. **Verification Gate:** `node scripts/find-emojis.mjs` (0 emojis) and `node scripts/verify-status.mjs` (9/9 verified) must pass at every step.
