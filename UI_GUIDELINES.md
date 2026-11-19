# ShadowGuard Design System Guidelines: `UI_GUIDELINES.md`

**Target Aesthetic:** Base Network-Inspired Premium Institutional Financial Dashboard  
**Design References:** [Base Design System (bds.base.org)](https://bds.base.org/) · [Base Brand (brand.base.org)](https://brand.base.org/) · [Vernier Odds](https://vernier-odds.vercel.app/) · [WIF League](https://wifleague.nerom.site/) · [GetLayers Light Tone](https://www.getlayers.ai/sections?f=tone.light)

---

## 1. Color System (Strict Palette)

| Role | Token / Hex | Tailwind Equivalent / Class | Purpose & Strict Usage Rules |
| :--- | :--- | :--- | :--- |
| **Primary Base Blue** | `#0000FF` | `text-[#0000FF]`, `bg-[#0000FF]`, `border-[#0000FF]` | Core brand identifier, active/selected states, primary CTA buttons, and interactive hover borders/highlights. |
| **Base Blue Hover** | `#0000DD` | `hover:bg-[#0000DD]`, `hover:border-[#0000DD]` | Darker hover state for primary solid Base Blue buttons. |
| **Canvas Background** | `#F5F7FB` | `bg-[#F5F7FB]` | Global page background. Refined, light slate-tinted canvas giving white cards natural depth. |
| **Card Surface** | `#FFFFFF` | `bg-white` | All major cards, functional sections, tables, and interactive tiles. |
| **Major Card Border (2px)** | `#BCC7D6` | `border-2 border-[#BCC7D6]` | Clearly visible **2px** borders around all major cards, panels, and functional sections. Crisp and high-contrast. |
| **Inner Divider / Subtle Border (1px)** | `#E2E8F0` | `border border-[#E2E8F0]`, `divide-[#E2E8F0]` | Clean **1px** borders for inner dividers, table row rules, non-interactive inner wells, and form inputs. Avoids cluttered nested heavy borders. |
| **Primary Text** | `#111827` | `text-[#111827]` | Page headers, card titles, key metric numbers, table data, active link text. |
| **Secondary Text** | `#667085` | `text-[#667085]` | Metric labels, captions, timestamps, column headers, helper text. |
| **Muted Text / Placeholder** | `#94A3B8` | `text-[#94A3B8]` | Input placeholders, inactive icons, subtle indicators. |
| **Success** | `#15803D` | `text-[#15803D]`, `bg-[#15803D]/10`, `border-[#15803D]/30` | Healthy loan status (HF &gt; 1.50), verified smart contract checks, positive spreads. |
| **Warning** | `#B45309` | `text-[#B45309]`, `bg-[#B45309]/10`, `border-[#B45309]/30` | Moderate risk warning (HF 1.15–1.30), off-hours market pause, Chainlink feed frozen. |
| **Danger** | `#B42318` | `text-[#B42318]`, `bg-[#B42318]/10`, `border-[#B42318]/30` | Immediate liquidation risk (HF &lt; 1.15), price crash gap, protocol revert alert. |

---

## 2. Border & Shadow Hierarchy

1. **Major Functional Sections & Cards (`2px` border, 12–14px radius):**
   - Every top-level section, KPI card, interactive stock/spread card, and main panel uses `border-2 border-[#BCC7D6] bg-white rounded-xl shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]`.
2. **Inner Dividers & Non-Interactive Sub-Blocks (`1px` border):**
   - Horizontal dividers (`border-t border-[#E2E8F0]`, `border-b border-[#E2E8F0]`), table row separators (`divide-y divide-[#E2E8F0]`), and static metric sub-boxes inside a section use `1px` borders (`border border-[#E2E8F0]`) with subtle `#F5F7FB` fills.
   - Never stack 2px borders inside 2px borders for non-interactive layout wrappers.

---

## 3. Interactive State Matrix (Hover, Active, Selected, Focus)

All interactive elements respond smoothly (180–240ms ease-out) using Base Blue (`#0000FF`), elevation, or background changes:

| Element Type | Default | Hover | Active / Pressed | Selected | Focus Visible | Disabled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Clickable Cards** (Spread & Stock Cards) | `border-2 border-[#BCC7D6] bg-white shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]` | `hover:border-[#0000FF] hover:shadow-[0_10px_25px_-5px_rgba(0,0,255,0.08),0_8px_10px_-6px_rgba(0,0,0,0.04)] hover:-translate-y-1 cursor-pointer` | `active:translate-y-0 active:scale-[0.99]` | `border-2 border-[#0000FF] bg-[#0000FF]/[0.04]` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `opacity-50 pointer-events-none` |
| **Non-Clickable Cards** (KPI Metrics) | `border-2 border-[#BCC7D6] bg-white shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] cursor-default` | `hover:border-[#0000FF] hover:shadow-[0_8px_20px_-4px_rgba(0,0,255,0.08)]` (no vertical lift) | — | — | — | — |
| **Primary Button** | `bg-[#0000FF] border-2 border-[#0000FF] text-white` | `hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_16px_rgba(0,0,255,0.24)]` | `active:scale-[0.98]` | — | `focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-2` | `disabled:opacity-50 disabled:pointer-events-none` |
| **Secondary Button** | `bg-white border-2 border-[#BCC7D6] text-[#111827]` | `hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] hover:shadow-[0_2px_8px_rgba(0,0,255,0.08)]` | `active:scale-[0.98]` | — | `focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-1` | `disabled:opacity-40 disabled:pointer-events-none` |
| **Filter / Preset Chip** | `border border-[#BCC7D6] bg-white text-[#667085]` | `hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04]` | `active:scale-[0.98]` | `border-2 border-[#0000FF] bg-[#0000FF] text-white font-semibold shadow-[0_2px_8px_rgba(0,0,255,0.18)]` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `disabled:opacity-40` |
| **Segmented Tab Control** | Track: `border border-[#BCC7D6] bg-[#F5F7FB] p-1` Tab: `text-[#667085]` | `hover:text-[#0000FF] hover:bg-white` | — | `bg-[#0000FF] text-white font-semibold shadow-xs` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | — |
| **Form Inputs & Selects** | `border border-[#BCC7D6] bg-white text-[#111827]` | `hover:border-[#667085]` | — | — | `focus:border-[#0000FF] focus:ring-2 focus:ring-[#0000FF]/20 focus:outline-none` | `disabled:bg-[#F5F7FB] disabled:opacity-60` |
| **Table Row** | `bg-white border-b border-[#E2E8F0]` | `hover:bg-[#F5F7FB]/80 transition-colors duration-150` | — | — | — | — |

---

## 4. Typography & Radius Standards

```
Display / Page Title:    text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl
Section Heading:         text-base font-bold text-[#111827]
Card Title / Subtitle:   text-sm font-semibold text-[#111827]
Body Copy:               text-xs font-normal leading-relaxed text-[#667085]
Data Metric (Hero):      font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#111827]
Data Metric (Card):      font-mono text-lg font-bold tabular-nums text-[#111827]
Data Metric (Table):     font-mono text-xs font-medium tabular-nums text-[#111827]
Metadata / Labels:       text-[11px] font-semibold uppercase tracking-wider text-[#667085]
```

- **Border Radius:**
  - Major Sections & Cards: `rounded-xl` (`12px` to `14px`)
  - Inner Sub-panels, Inputs, Buttons, Table Containers: `rounded-lg` (`8px`)
  - Status Badges & Filter Chips: `rounded-md` (`6px`)
  - Pulsing Status Dots: `rounded-full`

---

## 5. Prohibited Elements & Anti-Patterns

1. **NO Emojis:** Strictly Lucide React SVG icons.
2. **NO Washed-Out Hairline Borders on Major Cards:** Major cards and panels must use crisp `2px` `#BCC7D6` borders.
3. **NO Dead/Static Interactive Elements:** Every clickable card, button, chip, tab, and row must exhibit a noticeable Base Blue `#0000FF` hover/active response.
4. **NO Vertical Lift on Non-Clickable Elements:** Informational KPI cards stay anchored while elevating soft shadow and highlighting borders.
5. **NO Decorative Gradients or Neon Accents:** Clean Base network light theme only.
