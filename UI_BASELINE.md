# UI Baseline & Visual Flaw Audit: ShadowGuard

**Audit Date:** 2026-11-17  
**Network Context:** Base Mainnet (Chain ID 8453)  
**Target Identity:** Base Network-Inspired Institutional Dashboard ([brand.base.org](https://brand.base.org/) & [bds.base.org](https://bds.base.org/))  
**Visual Baseline Screenshots Directory:** `docs/ui-baseline/`  
**Guiding Rule:** 100% functionality preservation; zero business logic, API, route, or formula alterations.

---

## 1. Visual Inventory & Baseline Screenshots

Every application view was captured across **Desktop (1440x900)** and **Mobile (390x844)** viewports to establish the baseline before any code is modified:

| Page / Route | Viewport | Baseline Screenshot | Key Components Audited |
| :--- | :--- | :--- | :--- |
| **Market Radar** (`/`) | Desktop | [01-radar-desktop.png](file:///d:/BaseStock/docs/ui-baseline/01-radar-desktop.png) | Base Gas Bar, 4 Top KPI Cards, Monday Gap Simulator, Basename Self-Check, 358-Stock Screener |
| **Market Radar** (`/`) | Mobile | [01-radar-mobile.png](file:///d:/BaseStock/docs/ui-baseline/01-radar-mobile.png) | Gas Banner, Stacked Cards, Touch Slider Controls, Screener Table/Grid |
| **24/7 vs. 24/5 Terminal** (`/architecture`) | Desktop | [02-terminal-desktop.png](file:///d:/BaseStock/docs/ui-baseline/02-terminal-desktop.png) | Market Status Banner, Countdown Clock, 8 MAG7 Asset Cards (3-tier prices), Protocol Specs |
| **24/7 vs. 24/5 Terminal** (`/architecture`) | Mobile | [02-terminal-mobile.png](file:///d:/BaseStock/docs/ui-baseline/02-terminal-mobile.png) | Countdown Pill, Stacked Asset Cards, Spread Divergence Chips |
| **Guard Console** (`/guard`) | Desktop | [03-guard-desktop.png](file:///d:/BaseStock/docs/ui-baseline/03-guard-desktop.png) | Honesty Card, Decision Explainer, ERC-5792 Drawer, 1-Click Risk Presets, 3-Step Wizard |
| **Guard Console** (`/guard`) | Mobile | [03-guard-mobile.png](file:///d:/BaseStock/docs/ui-baseline/03-guard-mobile.png) | Stacked Form Controls, Mobile Step Badges, Action Buttons |
| **Gap Log & Radar** (`/spreads`) | Desktop | [04-spreads-desktop.png](file:///d:/BaseStock/docs/ui-baseline/04-spreads-desktop.png) | Crash Replayer, 200ms Canonical MEV Timeline, Statistical VaR Engine, Event Matrix |
| **Gap Log & Radar** (`/spreads`) | Mobile | [04-spreads-mobile.png](file:///d:/BaseStock/docs/ui-baseline/04-spreads-mobile.png) | Timeline Steps, VaR Slider, Historical Table |
| **Security Audit** (`/security`) | Desktop | [05-security-desktop.png](file:///d:/BaseStock/docs/ui-baseline/05-security-desktop.png) | Health Score Banner, 4 Invariant Cards, Threat Sandbox, Gas Profiler, Verified Contracts |
| **Security Audit** (`/security`) | Mobile | [05-security-mobile.png](file:///d:/BaseStock/docs/ui-baseline/05-security-mobile.png) | Invariant Badges, Terminal Well, Opcode Table |
| **Documentation** (`/docs`) | Desktop | [06-docs-desktop.png](file:///d:/BaseStock/docs/ui-baseline/06-docs-desktop.png) | Document Outline, Math Formula Boxes, 3-Layer Diagram Embed, Claims Table, FAQ |
| **Documentation** (`/docs`) | Mobile | [06-docs-mobile.png](file:///d:/BaseStock/docs/ui-baseline/06-docs-mobile.png) | Chapter Jump Links, Formula Wells, FAQ Collapsibles |

---

## 2. In-Depth Flaw Identification & Root Cause Analysis

### A. Global Layout & Header Flaws
1. **Disconnected "Floating Island" Navbar:**
   - *Current Flaw:* The header uses a detached floating pill container (`sticky top-2.5 mx-auto max-w-7xl rounded-2xl bg-white/90 backdrop-blur-md`). This creates unnecessary top margin gap, cuts off content abruptly when scrolling, and feels like a marketing landing page widget rather than a professional institutional dashboard.
   - *Fix:* Replace with a grounded, full-width, edge-to-edge Base dashboard header (`sticky top-0 z-50 w-full border-b border-[#D9E0E8] bg-white`).
2. **Weak Brand Identity:**
   - *Current Flaw:* Lacks the official Base geometric lockup and clean cryptographic styling. The logo is generic and uses inconsistent blue shades (`#0052FF`, `#1E40AF`, `#0045D8`).
   - *Fix:* Standardize strictly on official Base Blue (`#0000FF`), Base high-contrast typography, and official Base lockup geometry.

### B. Color Palette & Contrast Flaws
1. **Muddled Canvas vs. Crisp Surface:**
   - *Current Flaw:* The canvas background currently drifts between off-white `#FBFBFA` and washed-out gray `#F8FAFC`. Cards blend into the background because borders are low-contrast hairlines (`border-neutral-200/80` or `border-neutral-200/70`).
   - *Fix:* Strict color system: Canvas `#F8FAFC`, Card surfaces pure `#FFFFFF`, borders crisp solid 1px `#D9E0E8`.
2. **Excessive Pastel Badge Clutter:**
   - *Current Flaw:* Every card contains decorative pastel chips (`bg-emerald-50`, `bg-amber-50`, `bg-purple-50`, `bg-rose-50`, `bg-blue-50`). This makes the UI feel like an AI-generated template with random colors.
   - *Fix:* Use Base Blue (`#0000FF`) selectively for primary active states. Use semantic colors (`#15803D`, `#B45309`, `#B42318`) only when conveying actual financial risk or onchain status.

### C. Structure & Information Density Flaws
1. **"Russian Doll" Nested Borders:**
   - *Current Flaw:* A main card has an outer border, inside it is another bordered box, and inside that is another bordered well. This wastes screen real estate and makes reading metrics exhausting.
   - *Fix:* Eliminate gratuitous nesting. Use clean 1px dividing lines (`border-t border-[#D9E0E8]` or `divide-y divide-[#D9E0E8]`) or subtle structural spacing.
2. **Inconsistent Typography & Metric Scaling:**
   - *Current Flaw:* Financial numbers vary wildly in size, weight, and font family. Some use proportional sans fonts, causing numbers to shift and jitter when updating.
   - *Fix:* Enforce `font-mono tabular-nums font-bold text-[#111827]` across all financial metrics, prices, and health factors. Pair with small, crisp uppercase labels in `text-[#667085]`.

### D. Component & Responsiveness Flaws
1. **Buttons & Form Inputs:**
   - *Current Flaw:* Inconsistent button radii (`rounded-lg`, `rounded-xl`, `rounded-full`), inconsistent active states, and non-standard range sliders.
   - *Fix:* Standardize all buttons and inputs to `rounded-lg` with 1px border `#D9E0E8`, sharp focus rings (`focus:ring-2 focus:ring-[#0000FF]`), and authoritative Base Blue primary actions.
2. **Mobile Overflow & Scrolling:**
   - *Current Flaw:* Tables on mobile have awkward wrapping and clipping. Full-page screenshots revealed massive DOM heights that struggle to render smoothly.
   - *Fix:* Ensure all tabular datasets have clean horizontal scrolling with sticky indicator, compact mobile cards, and touch-optimized touch targets.

---

## 3. Review Gate & Readiness
No production code will be modified until this baseline and the accompanying Design Plan (`UI_GUIDELINES.md` & `UI_CHANGES.md`) are reviewed and approved.
