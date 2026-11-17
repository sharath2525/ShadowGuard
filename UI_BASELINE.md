# UI Baseline & Visual Audit: ShadowGuard

**Date of Audit:** 2026-11-17  
**Operating Environment:** Base Mainnet (Chain ID 8453)  
**Reference Benchmarks:** [GetLayers.ai (Tone: Light)](https://www.getlayers.ai/sections?f=tone.light) & [Aceternity UI](https://ui.aceternity.com/)  
**Baseline Screenshots Directory:** `docs/ui-baseline/`  
**Guiding Constraint:** 100% Preservation of existing functionality, data flows, routes, and business logic. Zero code modifications before baseline sign-off.

---

## 1. Visual Inventory: Current Pages & Screenshot Mapping

Every application view was rendered and captured in both **Desktop (1440x900)** and **Mobile (390x844)** viewports prior to any code modifications.

| Page / Route | Viewport | Baseline Screenshot | Key Components Audited |
| :--- | :--- | :--- | :--- |
| **Market Radar** (`/`) | Desktop | [01-radar-desktop.png](file:///d:/BaseStock/docs/ui-baseline/01-radar-desktop.png) | Base Gas Bar, 4 Macro Stat Cards, Monday Gap Simulator, Basename Self-Check, 358-Stock Screener |
| **Market Radar** (`/`) | Mobile | [01-radar-mobile.png](file:///d:/BaseStock/docs/ui-baseline/01-radar-mobile.png) | Mobile Gas Banner, Stacked Stat Cards, Touch Slider Controls, Screener Card Grid |
| **24/7 vs. 24/5 Terminal** (`/architecture`) | Desktop | [02-terminal-desktop.png](file:///d:/BaseStock/docs/ui-baseline/02-terminal-desktop.png) | Market Session Banner, Monday Countdown Clock, 8 MAG7 Asset Cards (3-tier prices), Protocol Specs |
| **24/7 vs. 24/5 Terminal** (`/architecture`) | Mobile | [02-terminal-mobile.png](file:///d:/BaseStock/docs/ui-baseline/02-terminal-mobile.png) | Mobile Countdown Pill, Stacked Asset Cards, Spread Divergence Chips |
| **Guard Console** (`/guard`) | Desktop | [03-guard-desktop.png](file:///d:/BaseStock/docs/ui-baseline/03-guard-desktop.png) | 3-Step Wizard, ERC-5792 Atomic Batch Drawer, 1-Click Risk Presets, Position Manager |
| **Guard Console** (`/guard`) | Mobile | [03-guard-mobile.png](file:///d:/BaseStock/docs/ui-baseline/03-guard-mobile.png) | Vertically Stacked Steps, Compact Inputs, Mobile Action Triggers |
| **Gap Log & Radar** (`/spreads`) | Desktop | [04-spreads-desktop.png](file:///d:/BaseStock/docs/ui-baseline/04-spreads-desktop.png) | 5-Year Gap Table, Monte Carlo VaR Simulator, 200ms Fast Block MEV Timeline, Crash Replayer |
| **Gap Log & Radar** (`/spreads`) | Mobile | [04-spreads-mobile.png](file:///d:/BaseStock/docs/ui-baseline/04-spreads-mobile.png) | Horizontal Scroll Tables, Touch Crash Timeline, Mobile VaR Sliders |
| **Security & Invariants** (`/security`) | Desktop | [05-security-desktop.png](file:///d:/BaseStock/docs/ui-baseline/05-security-desktop.png) | 5 Formally Verified Invariants, Interactive EVM Threat Sandbox (4 Vectors), Opcode Gas Profiler |
| **Security & Invariants** (`/security`) | Mobile | [05-security-mobile.png](file:///d:/BaseStock/docs/ui-baseline/05-security-mobile.png) | Sandbox Trigger Radios, Gas Profiler Bar Chart, Mobile Audit Metrics |
| **Documentation & Specs** (`/docs`) | Desktop | [06-docs-desktop.png](file:///d:/BaseStock/docs/ui-baseline/06-docs-desktop.png) | Document Outline Grid, 10 Numbered Chapters, Claims Verification Matrix, Master Guide Card |
| **Documentation & Specs** (`/docs`) | Mobile | [06-docs-mobile.png](file:///d:/BaseStock/docs/ui-baseline/06-docs-mobile.png) | Chapter Accordions, Mobile Formulas, Responsive Tables |

---

## 2. Current Design System Audit

### 2.1 Colors & Tonal Contrast
- **Canvas / Background:** `#F8FAFC` (Slate 50) and `#FFFFFF`.
- **Borders:** Heavy use of `#CBD5E1` (Slate 300) and `#E2E8F0` (Slate 200). Borders are frequently rigid (2px borders, top color strips like `borderTop: '4px solid #0052FF'`).
- **Primary Accent:** Base Royal Blue `#0052FF` with `#EBF5FF` tints.
- **Status Colors:** High-saturation badges: Green `#059669` / `#DCFCE7`, Amber `#D97706` / `#FEF3C7`, Red `#DC2626` / `#FEE2E2`.
- **Text:** Dark slate `#0A0B0D` for headings, `#475569` for body copy, `#64748B` for secondary labels.

### 2.2 Typography
- **Font Stack:** Standard Next.js system sans with Tailwind font classes.
- **Numbers & Metrics:** Mixed standard sans and monospace; financial balances in some tables lack `tabular-nums`, leading to decimal alignment jitter.
- **Section Kickers:** Uppercase tracking is used inconsistently (`text-[11px] font-bold uppercase tracking-widest` vs plain small bold).

### 2.3 Spacing & Layout
- **Containers:** Max width `max-w-7xl` with `px-4 sm:px-6`.
- **Card Padding:** Inconsistent across sections (`p-4`, `p-5`, and `p-6` without unified rhythm).
- **Grid Gaps:** Ranging from `gap-2` to `gap-6` without strict proportional scaling.

---

## 3. UI Inconsistencies & Deficiencies Identified

1. **"Generic AI Template" Aesthetic Artifacts:**
   - **Thick Top Border Strips:** Cards like the Monday Open Gap Simulator use `borderTop: '4px solid #0052FF'`, a common hallmark of generic starter dashboards.
   - **Loud Colored Badges:** Badges use saturated background fills rather than subtle translucent tints (`bg-blue-500/10 text-blue-700 border border-blue-500/20`).
   - **Repetitive Bento Layouts:** Multiple cards share identical blocky dimensions without asymmetric visual weight to guide the user's eye.

2. **Mobile Viewport Deficiencies:**
   - **Table Overflow:** On `/spreads` and `/docs`, multi-column tables cause horizontal layout breakages or require unguided horizontal scrolling.
   - **Header Wrapping:** Site header navigation tabs (`Market Radar`, `24/7 vs 24/5 Prices`, etc.) wrap onto multiple cramped rows on screens narrower than 420px.
   - **Dense Form Controls:** Gap Simulator sliders and number inputs on mobile are tight and difficult to tap accurately.

3. **Information Density vs. Breathing Room:**
   - The Market Radar KPI card grid features 4 large cards with varying heights that look misaligned when telemetry strings wrap.
   - The screener filter bar has multiple competing pill buttons, mode toggles, and search inputs stacked without a clear primary focal point.

---

## 4. Synthesis of Design References (GetLayers.ai & Aceternity UI)

Inspection of [GetLayers.ai (Light Tone)](https://www.getlayers.ai/sections?f=tone.light) and [Aceternity UI](https://ui.aceternity.com/) revealed specific professional design patterns:

### 4.1 Hairline Precision over Heavy Borders
- **GetLayers Pattern:** Modern light dashboards avoid thick 2px solid borders. Instead, they use 1px hairline borders with delicate neutral tones (`border-neutral-200/80` or `rgba(0, 0, 0, 0.07)`).
- **Surface Contrast:** Background is an off-white canvas (`#FBFBFA` or `#F9FAFB`), allowing pure white cards (`#FFFFFF`) to stand out organically through micro-elevation (`shadow-[0_1px_3px_rgba(0,0,0,0.02)]`).

### 4.2 Restrained Monospace Financial Typography
- **Aceternity Pattern:** Tabular financial data (prices, balances, APYs, gas fees, block numbers) is strictly rendered in `font-mono tabular-nums tracking-tight`. This keeps numbers steady during live updates and aligns decimal points vertically.
- **Metadata Hierarchy:** Labels use refined `text-[11px] font-medium uppercase tracking-wider text-neutral-400`.

### 4.3 Refined Segmented Controls & Floating Navigation
- **GetLayers Header Pattern:** Floating, backdrop-blurred navigation bars (`bg-white/85 backdrop-blur-md border border-neutral-200/80 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)]`).
- **Segmented Control Tracks:** Neutral track (`bg-neutral-100 rounded-full p-1 border border-neutral-200/70`) with sliding active pill (`bg-white text-neutral-900 shadow-xs rounded-full px-3.5 py-1 text-xs font-medium`).

### 4.4 Soft-Tinted Status Badges
- Instead of high-saturation solid fills, status badges use a 10% opacity background with an 80% saturated text color and a matching delicate border:
  - *Active / Success:* `bg-emerald-50 text-emerald-700 border border-emerald-200/60`
  - *Risk / Danger:* `bg-rose-50 text-rose-700 border border-rose-200/60`
  - *Warning / Paused:* `bg-amber-50 text-amber-700 border border-amber-200/60`
  - *Base Network / Informational:* `bg-blue-50 text-blue-700 border border-blue-200/60`

---

## 5. Proposed Visual Direction & Implementation Standards

```
+-----------------------------------------------------------------------------------------+
|                                SHADOWGUARD DESIGN SYSTEM                                |
+-----------------------------------------------------------------------------------------+
|  CANVAS: #FAF9F6 / #F9FAFB  |  SURFACE: #FFFFFF  |  HAIRLINE: #E5E7EB (neutral-200/80)  |
|  ACCENT: #0052FF (Base)     |  TEXT: #09090B (Primary), #52525B (Body), #71717A (Muted) |
|  NUMBERS: font-mono tabular-nums tracking-tight | RADII: 8px (controls), 14px (cards)   |
+-----------------------------------------------------------------------------------------+
```

### 5.1 Design Tokens
- **Backgrounds:** Canvas `#FBFBFA`, Card `#FFFFFF`, Inset Wells `#F4F4F5`.
- **Borders:** `border-neutral-200/80` (Resting), `border-neutral-300` (Hover), `border-blue-500/50` (Focus).
- **Elevation:**
  - Resting Card: `shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]`
  - Hover Card: `shadow-[0_4px_12px_rgba(0,0,0,0.05)]`
  - Floating Nav / Modal: `shadow-[0_8px_30px_rgba(0,0,0,0.06)]`
- **Typography:**
  - UI Sans: `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  - Numeric / Financial: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` with `tabular-nums`
- **Border Radii:**
  - Badges / Tabs: `rounded-full` (Pills)
  - Buttons / Inputs: `rounded-lg` (8px)
  - Surface Cards: `rounded-2xl` (14px)

### 5.2 Section-by-Section Improvement Roadmap
1. **Global Shell & Header:** Convert top bar into a floating, backdrop-blurred institutional header with Base network indicator and compact mobile hamburger/tab drawer.
2. **Market Radar (`/`):** Streamline Gas Telemetry bar, unify 4 KPI cards into aligned bento tiles, eliminate harsh top border stripes on the Simulator, and refine the 358-stock screener cards.
3. **24/7 vs. 24/5 Terminal (`/architecture`):** Upgrade Monday countdown clock to modern flip/pill layout, refine 3-layer price cards with clean hairline dividers and monospace tabular prices.
4. **Guard Console (`/guard`):** Modernize 3-step wizard with connected timeline nodes, upgrade the ERC-5792 drawer into a sleek code inspection panel, and refine 1-click risk preset cards.
5. **Gap Log (`/spreads`):** Upgrade Monte Carlo VaR simulator into an interactive risk surface, refine the 200ms canonical block MEV visual timeline, and streamline data tables.
6. **Security & Invariants (`/security`):** Polish EVM threat sandbox into an interactive security terminal with refined radio selectors and clean opcode gas profiler cards.
7. **Documentation (`/docs`):** Convert chapter outline into responsive bento directory, polish formulas into clean math callout wells, and streamline the claims verification matrix.

---

## 6. Baseline Verification Check

- **Functionality Verification:** 100% of contracts, APIs, calculations, and routes verified functional.
- **Status Matrix:** 9/9 claims pass `node scripts/verify-status.mjs`.
- **Build Status:** Next.js production build compiles with 0 errors.
- **Emoji Audit:** 0 consumer emojis detected across all files.

*This baseline serves as the official frozen state against which all UI/UX improvements will be measured.*
