# ShadowGuard Design System Guidelines: `UI_GUIDELINES.md`

**Target Aesthetic:** Base Network-Inspired Institutional Financial Dashboard  
**Official References:** [brand.base.org](https://brand.base.org/) · [bds.base.org](https://bds.base.org/) · [GetLayers Light Tone](https://www.getlayers.ai/sections?f=tone.light) · [Aceternity UI](https://ui.aceternity.com/)

---

## 1. Color System (Strict Palette)

| Role | Token / Hex | Tailwind Equivalent / Class | Purpose & Strict Usage Rules |
| :--- | :--- | :--- | :--- |
| **Primary Base Blue** | `#0000FF` | `text-[#0000FF]`, `bg-[#0000FF]`, `border-[#0000FF]` | Core brand identifier, active/selected states, primary CTA buttons, and interactive hover borders/highlights. |
| **Base Blue Hover** | `#0000DD` | `hover:bg-[#0000DD]`, `hover:border-[#0000DD]` | Darker hover state for primary solid Base Blue buttons. |
| **Canvas Background** | `#F8FAFC` | `bg-[#F8FAFC]` | Global page background. Clean, high-contrast slate-50 canvas. |
| **Card Surface** | `#FFFFFF` | `bg-white` | All major cards, functional sections, tables, and interactive tiles. |
| **Major Card Border (2px)** | `#C4CDD8` | `border-2 border-[#C4CDD8]` | Clearly visible **2px** borders around all major cards, panels, and functional sections. |
| **Inner Divider / Subtle Border (1px)** | `#D9E0E8` | `border border-[#D9E0E8]`, `divide-[#D9E0E8]` | Clean **1px** borders for inner dividers, table row rules, non-interactive inner wells, and form inputs. Avoids cluttered nested heavy borders. |
| **Primary Text** | `#111827` | `text-[#111827]` | Page headers, card titles, key metric numbers, table data, active link text. |
| **Secondary Text** | `#667085` | `text-[#667085]` | Metric labels, captions, timestamps, column headers, helper text. |
| **Muted Text / Placeholder** | `#94A3B8` | `text-[#94A3B8]` | Input placeholders, inactive icons, subtle indicators. |
| **Success** | `#15803D` | `text-[#15803D]`, `bg-[#15803D]/10`, `border-[#15803D]/30` | Healthy loan status (HF &gt; 1.50), verified smart contract checks, positive spreads. |
| **Warning** | `#B45309` | `text-[#B45309]`, `bg-[#B45309]/10`, `border-[#B45309]/30` | Moderate risk warning (HF 1.15–1.30), off-hours market pause, Chainlink feed frozen. |
| **Danger** | `#B42318` | `text-[#B42318]`, `bg-[#B42318]/10`, `border-[#B42318]/30` | Immediate liquidation risk (HF &lt; 1.15), price crash gap, protocol revert alert. |

---

## 2. Border Hierarchy & Anti-Clutter Rules

1. **Major Functional Sections & Cards (`2px`):**
   - Every top-level section, KPI card, interactive stock/spread card, and main panel MUST use `border-2 border-[#C4CDD8] bg-white rounded-xl`.
2. **Inner Dividers & Non-Interactive Sub-Blocks (`1px`):**
   - Horizontal dividers (`border-t border-[#D9E0E8]`, `border-b border-[#D9E0E8]`), table row separators (`divide-y divide-[#D9E0E8]`), and static metric sub-boxes inside a section MUST use `1px` borders (`border border-[#D9E0E8]`) with subtle `#F8FAFC` fills.
   - Never stack 2px borders inside 2px borders for non-interactive layout wrappers.

---

## 3. Interactive State Matrix (Default, Hover, Active, Selected, Focus, Disabled)

All interactive elements MUST visibly respond to user interaction using Base Blue (`#0000FF`), subtle elevation, or background changes:

| Element Type | Default | Hover | Active / Pressed | Selected | Focus Visible | Disabled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Interactive Card** (KPI, Spread, Stock Card) | `border-2 border-[#C4CDD8] bg-white shadow-xs` | `hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)] hover:-translate-y-0.5` | `active:translate-y-0` | `border-2 border-[#0000FF] bg-[#0000FF]/[0.04]` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `opacity-50 pointer-events-none` |
| **Primary Button** | `bg-[#0000FF] border-2 border-[#0000FF] text-white` | `hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.25)]` | `active:scale-[0.98]` | — | `focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-2` | `disabled:opacity-50 disabled:pointer-events-none` |
| **Secondary Button** | `bg-white border-2 border-[#C4CDD8] text-[#111827]` | `hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] hover:shadow-xs` | `active:scale-[0.98]` | — | `focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-1` | `disabled:opacity-40 disabled:pointer-events-none` |
| **Filter / Preset Chip** | `border border-[#C4CDD8] bg-white text-[#667085]` | `hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04]` | `active:scale-[0.98]` | `border-2 border-[#0000FF] bg-[#0000FF] text-white font-semibold shadow-xs` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `disabled:opacity-40` |
| **Segmented Tab Control** | Track: `border border-[#C4CDD8] bg-[#F8FAFC] p-1` Tab: `text-[#667085]` | `hover:text-[#0000FF] hover:bg-white` | — | `bg-[#0000FF] text-white font-semibold shadow-xs` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | — |
| **Form Inputs & Selects** | `border border-[#C4CDD8] bg-white text-[#111827]` | `hover:border-[#667085]` | — | — | `focus:border-[#0000FF] focus:ring-2 focus:ring-[#0000FF]/20 focus:outline-none` | `disabled:bg-[#F8FAFC] disabled:opacity-60` |
| **Table Row** | `bg-white border-b border-[#D9E0E8]` | `hover:bg-[#0000FF]/[0.03]` | — | — | — | — |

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
  - Major Sections & Cards: `rounded-xl` (`12px`)
  - Inner Sub-panels, Inputs, Buttons, Table Containers: `rounded-lg` (`8px`)
  - Status Badges & Filter Chips: `rounded-md` (`6px`)
  - Pulsing Status Dots: `rounded-full`

---

## 5. Prohibited Elements & Anti-Patterns

1. **NO Emojis:** Strictly Lucide React SVG icons.
2. **NO Washed-Out Hairline Borders on Major Cards:** Major cards and panels must use crisp `2px` `#C4CDD8` borders.
3. **NO Dead/Static Interactive Elements:** Every clickable card, button, chip, tab, and row must exhibit a noticeable Base Blue `#0000FF` hover/active response.
4. **NO Decorative Gradients or Neon Accents.**
5. **NO Unnecessary Nested Heavy Borders.**
