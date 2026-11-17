# ShadowGuard Design System Guidelines: `UI_GUIDELINES.md`

**Target Aesthetic:** Base Network-Inspired Institutional Financial Dashboard  
**Official References:** [brand.base.org](https://brand.base.org/) · [bds.base.org](https://bds.base.org/) · [GetLayers Light Tone](https://www.getlayers.ai/sections?f=tone.light) · [Aceternity UI](https://ui.aceternity.com/)

---

## 1. Color System (Strict Palette)

| Role | Token / Hex | Tailwind Equivalent / Class | Purpose & Strict Usage Rules |
| :--- | :--- | :--- | :--- |
| **Primary Base Blue** | `#0000FF` | `text-[#0000FF]`, `bg-[#0000FF]`, `border-[#0000FF]` | Core brand identifier, active navigation indicators, primary CTA buttons, selected radio/tab states. **Never used for large decorative backgrounds.** |
| **Canvas Background** | `#F8FAFC` | `bg-[#F8FAFC]` | Global page background. Clean, high-contrast, professional slate-50 canvas. |
| **Card Surface** | `#FFFFFF` | `bg-white` | All primary cards, modals, table surfaces, and dropdown panels. |
| **Structural Border** | `#D9E0E8` | `border-[#D9E0E8]` | Exact 1px border around cards, tables, dividing headers, and form inputs. Crisp, clean contrast. |
| **Primary Text** | `#111827` | `text-[#111827]` | Page headers, card titles, key metric numbers, table data, active link text. |
| **Secondary Text** | `#667085` | `text-[#667085]` | Metric labels, captions, timestamps, column headers, helper text. |
| **Muted Text / Placeholder** | `#94A3B8` | `text-[#94A3B8]` | Input placeholders, inactive icons, subtle indicators. |
| **Success** | `#15803D` | `text-[#15803D]`, `bg-[#15803D]/10`, `border-[#15803D]/30` | Healthy loan status (HF &gt; 1.50), verified smart contract checks, profitable arbitrage spreads. |
| **Warning** | `#B45309` | `text-[#B45309]`, `bg-[#B45309]/10`, `border-[#B45309]/30` | Moderate risk warning (HF 1.15–1.30), off-hours market pause, Chainlink feed frozen. |
| **Danger** | `#B42318` | `text-[#B42318]`, `bg-[#B42318]/10`, `border-[#B42318]/30` | Immediate liquidation risk (HF &lt; 1.15), price crash gap, protocol revert alert. |

---

## 2. Typography Hierarchy

ShadowGuard uses clean, modern gothic sans for UI copy and monospace tabular typography for all financial and cryptographic data:

```
Display / Page Title:    text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl
Section Heading:         text-base font-semibold text-[#111827]
Card Title / Subtitle:   text-sm font-semibold text-[#111827]
Body Copy:               text-xs font-normal leading-relaxed text-[#667085]
Data Metric (Hero):      font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#111827]
Data Metric (Card):      font-mono text-lg font-bold tabular-nums text-[#111827]
Data Metric (Table):     font-mono text-xs font-medium tabular-nums text-[#111827]
Metadata / Labels:       text-[11px] font-semibold uppercase tracking-wider text-[#667085]
Code / Addresses:        font-mono text-xs text-[#111827] bg-[#F8FAFC] px-1.5 py-0.5 rounded border border-[#D9E0E8]
```

---

## 3. Elevation, Radius & Border Standards

- **Borders:** Strict solid `1px` border with `#D9E0E8` (`border border-[#D9E0E8]`). No 2px/3px harsh outlines and no washed-out hairline opacities.
- **Border Radius:**
  - Header & Top-level Cards: `rounded-xl` (`12px`)
  - Sub-panels & Table Containers: `rounded-lg` (`8px`)
  - Buttons, Inputs & Small Badges: `rounded-lg` (`8px`)
  - Status Indicators & Network Dots: `rounded-full`
- **Shadows:** Minimal, restrained micro-elevation only:
  - Base cards: `shadow-xs` or `shadow-none`
  - Dropdowns & Hover states: `shadow-sm`
  - Zero heavy dark drop shadows.

---

## 4. Component Patterns

### A. Global Navigation Header
- **Layout:** Edge-to-edge full width, fixed/sticky top navigation (`sticky top-0 z-50 w-full border-b border-[#D9E0E8] bg-white`).
- **Brand Lockup:** Base Square geometry paired with `ShadowGuard` wordmark and network badge (`Base Mainnet`).
- **Tabs:** Clean horizontal tab list with active state indicated by text `#111827`, font weight `font-semibold`, and an active bottom Base Blue border (`border-b-2 border-[#0000FF]`) or clean subtle tab indicator.
- **Telemetry:** Live Base block height with pulsing status dot and gas cost indicator.
- **Mobile Drawer:** Clean slide-down sheet on mobile with full-width link items.

### B. KPI & Bento Stat Cards
- **Container:** `rounded-xl border border-[#D9E0E8] bg-white p-5`
- **Header:** Label in `text-[11px] font-semibold uppercase tracking-wider text-[#667085]` with accompanying Lucide icon.
- **Value:** `font-mono text-2xl font-bold tabular-nums text-[#111827]`
- **Subtext / Delta:** `text-xs text-[#667085]` with contextual badge (`#15803D`, `#B45309`, `#B42318`).

### C. Financial & Risk Tables
- **Container:** `overflow-x-auto rounded-xl border border-[#D9E0E8] bg-white`
- **Header Row:** `bg-[#F8FAFC] border-b border-[#D9E0E8] text-[11px] font-semibold uppercase tracking-wider text-[#667085]`
- **Data Rows:** `border-b border-[#D9E0E8] last:border-b-0 hover:bg-[#F8FAFC]/60 transition text-xs text-[#111827]`
- **Numbers:** Monospace, right-aligned for clean scanning.

### D. Buttons & Action Triggers
- **Primary CTA:** `bg-[#0000FF] hover:bg-[#0000DD] text-white font-semibold text-xs px-4 py-2 rounded-lg transition`
- **Secondary Button:** `bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#D9E0E8] font-medium text-xs px-4 py-2 rounded-lg transition`
- **Danger Action:** `bg-[#B42318] hover:bg-[#991B1B] text-white font-semibold text-xs px-4 py-2 rounded-lg transition`
- **Input Fields:** `bg-white border border-[#D9E0E8] focus:border-[#0000FF] focus:ring-1 focus:ring-[#0000FF] text-xs text-[#111827] rounded-lg px-3 py-2 outline-none`

---

## 5. Prohibited Elements & Anti-Patterns

1. **NO Emojis:** Strictly prohibited everywhere. Only Lucide React SVG icons.
2. **NO Fluorescent / Neon Badges:** Avoid neon pinks, cyans, or random rainbow accents.
3. **NO Decorative Gradients:** Avoid CSS radial gradients or mesh overlays behind cards.
4. **NO Excessive Nested Borders:** Never put a card inside a card inside a card.
5. **NO Disconnected Floating Navbars:** The dashboard header must be grounded and full-width.
