# ShadowGuard UI Design Guidelines & Standards

**Version:** 2.0.0-institutional  
**Design Reference Foundations:** [GetLayers.ai (Tone: Light)](https://www.getlayers.ai/sections?f=tone.light) & [Aceternity UI](https://ui.aceternity.com/)  
**Target Visual Language:** Institutional, Minimal, Clean, Precision-Crafted DeFi Interface  

---

## 1. Core Design Philosophy

ShadowGuard is an institutional financial risk and liquidation defense protocol on Base. Its visual identity must reflect the mathematical rigor and reliability of modern high-end developer and financial software (such as Stripe, Linear, Raycast, and Vercel), rather than the loud, generic, or AI-generated look typical of crypto templates.

### The 5 Guiding Laws
1. **Hairline Precision over Heavy Borders:** 1px borders with delicate neutral tones (`border-neutral-200/80` or `rgba(0,0,0,0.08)`) instead of heavy 2px/3px borders or loud colored top strips.
2. **Tonal Layering over Flat Solids:** An off-white canvas (`#FBFBFA` or `#F9FAFB`) provides subtle contrast against elevated pure white cards (`#FFFFFF`).
3. **Monospace Tabular Numbers for Financial Integrity:** Every monetary figure, health factor, percentage, address, and timestamp must use `font-mono tabular-nums tracking-tight` to ensure decimal alignment and eliminate layout jitter during live updates.
4. **Subtle Tinted Badges over Saturated Noise:** Status pills use 8–10% opacity tinted backgrounds paired with deep, saturated typography (`bg-emerald-50 text-emerald-700 border border-emerald-200/60`).
5. **Restrained, Professional Interaction:** Subtle micro-elevations on hover (`hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)]`), smooth 150ms transitions, and zero consumer emojis.

---

## 2. Color System & Semantic Tokens

### 2.1 Canvas & Surface Tokens

| Semantic Token | Hex Code | Tailwind Equivalent | Purpose |
| :--- | :--- | :--- | :--- |
| **Canvas Background** | `#FBFBFA` | `bg-[#FBFBFA]` / `bg-neutral-50` | Full page canvas. Slightly warm off-white that makes white cards pop. |
| **Primary Card Surface** | `#FFFFFF` | `bg-white` | Primary content panels, metric cards, and dialogs. |
| **Secondary Well / Track** | `#F4F4F5` | `bg-neutral-100/80` | Input wells, segmented control tracks, code backgrounds. |
| **Subtle Inset** | `#F9FAFB` | `bg-neutral-50` | Table headers, secondary stat cards, sub-panels. |

### 2.2 Border Tokens

| Semantic Token | Hex / RGBA | Tailwind Equivalent | Purpose |
| :--- | :--- | :--- | :--- |
| **Hairline Resting** | `rgba(0, 0, 0, 0.08)` / `#E5E7EB` | `border-neutral-200/80` | Card perimeters, table dividers, panel borders. |
| **Hairline Hover** | `rgba(0, 0, 0, 0.16)` / `#D1D5DB` | `border-neutral-300` | Hover states for interactive cards and rows. |
| **Focus / Active** | `#0052FF` (40% alpha) | `focus:border-[#0052FF] focus:ring-2 focus:ring-[#0052FF]/20` | Input fields, active toggles, selected items. |

### 2.3 Typography & Text Contrast

| Semantic Token | Hex Code | Tailwind Equivalent | Purpose |
| :--- | :--- | :--- | :--- |
| **Text: Primary** | `#09090B` | `text-neutral-900` | Headings, primary metrics, active tab labels. |
| **Text: Secondary** | `#52525B` | `text-zinc-600` / `text-neutral-600` | Body copy, descriptions, card subheadings. |
| **Text: Muted** | `#71717A` | `text-zinc-500` / `text-neutral-400` | Column headers, timestamps, secondary labels. |
| **Text: Disabled** | `#A1A1AA` | `text-zinc-400` / `text-neutral-300` | Disabled buttons, inactive indicators. |

### 2.4 Semantic Status & Accent Tints

| State | Background Tint | Border Tint | Text Color | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Base Royal Accent** | `bg-blue-50` (`#EFF6FF`) | `border-blue-200/60` | `text-blue-700` (`#1D4ED8`) | Base network badges, primary actions, links. |
| **Success / Safe** | `bg-emerald-50` (`#ECFDF5`) | `border-emerald-200/60` | `text-emerald-700` (`#047857`) | HF $\ge 1.30$, verified claims, positive yield. |
| **Warning / Caution** | `bg-amber-50` (`#FFFBEB`) | `border-amber-200/60` | `text-amber-700` (`#B45309`) | $1.15 \le \text{HF} < 1.30$, weekend freeze notice. |
| **Danger / High Risk**| `bg-rose-50` (`#FFF1F2`) | `border-rose-200/60` | `text-rose-700` (`#BE123C`) | $\text{HF} < 1.15$, liquidation threat, gap breach. |
| **Neutral / Inactive**| `bg-neutral-100` (`#F4F4F5`) | `border-neutral-200/60` | `text-neutral-600` (`#52525B`) | Off-market tags, inactive indicators, counts. |

---

## 3. Typography Hierarchy

### 3.1 Font Family Pairings
- **User Interface Sans:** `Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Financial Monospace:** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace`

### 3.2 Type Scale & Treatment Specs

| Level | Size / Leading | Weight / Tracking | Font Family | Example Classes |
| :--- | :--- | :--- | :--- | :--- |
| **Page Title** | 24px–28px / 1.2 | font-bold / tracking-tight | UI Sans | `text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900` |
| **Section Heading** | 18px–20px / 1.3 | font-semibold / tracking-tight | UI Sans | `text-lg sm:text-xl font-semibold tracking-tight text-neutral-900` |
| **Card Heading** | 14px–16px / 1.4 | font-semibold / tracking-normal | UI Sans | `text-sm sm:text-base font-semibold text-neutral-900` |
| **Hero Metric Figure** | 28px–36px / 1.1 | font-semibold / tracking-tight | **Monospace** | `text-2xl sm:text-3xl font-semibold font-mono tabular-nums tracking-tight text-neutral-900` |
| **Metric Figure (Card)** | 20px–24px / 1.2 | font-semibold / tracking-tight | **Monospace** | `text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight text-neutral-900` |
| **Kicker / Category Label**| 11px / 1.0 | font-semibold / tracking-wider | UI Sans | `text-[11px] font-semibold uppercase tracking-wider text-neutral-400` |
| **Body Copy** | 13px–14px / 1.6 | font-normal / tracking-normal | UI Sans | `text-xs sm:text-sm text-neutral-600 leading-relaxed` |
| **Table Header** | 11px / 1.0 | font-medium / tracking-wider | UI Sans | `text-[11px] font-medium uppercase tracking-wider text-neutral-400` |
| **Table Cell (Numbers)**| 12px–13px / 1.4 | font-medium / tracking-tight | **Monospace** | `text-xs sm:text-sm font-medium font-mono tabular-nums text-neutral-800` |
| **Code / Hash / Address**| 11px–12px / 1.4 | font-normal | **Monospace** | `text-xs font-mono text-neutral-600 bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-200/60 select-all` |

---

## 4. Spacing, Elevation & Shadows

### 4.1 Grid & Layout Standards
- **Maximum Width:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`
- **Section Vertical Rhythm:** `space-y-6 sm:space-y-8`
- **Card Internal Padding:**
  - Standard Surface: `p-5 sm:p-6`
  - Compact Metric Tile: `p-3.5 sm:p-4`
  - Table Cell Padding: `px-4 py-3`

### 4.2 Elevation System (Calibrated for Light Mode)
- **Resting Card:** `shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]`
- **Hover Card:** `shadow-[0_4px_12px_rgba(0,0,0,0.05)]`
- **Floating Header / Navigation:** `shadow-[0_2px_8px_rgba(0,0,0,0.04)]`
- **Modal / Popover / Drawer:** `shadow-[0_12px_32px_rgba(0,0,0,0.08)]`

---

## 5. Component Standards & Code Patterns

### 5.1 Floating Institutional Header
```tsx
<header className="sticky top-3 z-40 mx-auto max-w-7xl px-4 sm:px-6">
  <div className="flex h-14 items-center justify-between rounded-2xl border border-neutral-200/80 bg-white/85 px-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)] backdrop-blur-md">
    {/* Brand + Network Pill */}
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-[#0052FF]" />
        <span className="text-sm font-semibold tracking-tight text-neutral-900">ShadowGuard</span>
      </div>
      <span className="h-4 w-px bg-neutral-200" />
      <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200/70 bg-neutral-50 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
        Base 8453
      </span>
    </div>

    {/* Navigation Links */}
    <nav className="hidden md:flex items-center gap-1">
      {/* Segmented link items */}
    </nav>

    {/* Connect Wallet */}
    <div className="flex items-center gap-2">
      {/* Wallet Button */}
    </div>
  </div>
</header>
```

### 5.2 Bento Metric Tile
```tsx
<div className="group relative rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] transition-all duration-200 hover:border-neutral-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)]">
  <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
      Active Single-USDC Debt
    </span>
    <span className="inline-flex items-center gap-1 rounded-full border border-blue-200/60 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
      Live RPC
    </span>
  </div>
  <div className="mt-3">
    <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums tracking-tight text-neutral-900">
      $7,070,866.47
    </div>
    <p className="mt-1 text-xs text-neutral-500">308 borrower accounts on Aave V4 Spoke</p>
  </div>
</div>
```

### 5.3 Production-Grade Buttons
1. **Primary Button (Base Blue Accent):**
   `inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0052FF] text-white text-xs font-semibold shadow-[0_4px_14px_0_rgba(0,82,255,0.25)] hover:bg-[#0045D8] hover:shadow-[0_6px_20px_rgba(0,82,255,0.20)] transition-all duration-150 active:scale-[0.98]`
2. **Secondary Button (Neutral White):**
   `inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-neutral-200/80 text-neutral-700 text-xs font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-neutral-300 hover:bg-neutral-50 transition-all duration-150 active:scale-[0.98]`
3. **Subtle Ghost / Action Button:**
   `inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 text-xs font-medium transition-colors`

### 5.4 Data Tables
- **Dividers:** Clean hairline borders (`border-b border-neutral-100`).
- **Row Hover:** `hover:bg-neutral-50/70 transition-colors duration-150`.
- **Alignments:** Left-align names/symbols; right-align all numeric quantities, percentages, and prices (`text-right font-mono tabular-nums`).

---

## 6. Anti-Patterns to Strictly Avoid

| Anti-Pattern | Institutional Standard Replacement |
| :--- | :--- |
| Colored 4px top borders on cards (`borderTop: 4px solid #0052FF`) | Uniform 1px hairline border with clean internal badge hierarchy. |
| High-saturation solid color badge fills (`bg-[#FEF3C7] text-[#92400E]`) | 10% opacity tinted background with 80% saturated text (`bg-amber-50 text-amber-700 border-amber-200/60`). |
| Proportional fonts for financial amounts (causing layout jump) | `font-mono tabular-nums tracking-tight` for solid, aligned numbers. |
| Large, blurry drop shadows (`shadow-xl` / `shadow-2xl`) | Subtle micro-elevation (`shadow-[0_1px_3px_0_rgba(0,0,0,0.02)]`). |
| Consumer emojis in UI elements | Professional Lucide SVG icons (`Shield`, `Activity`, `Layers`, `Lock`, etc.). |
| Bloated, unaligned table rows | Tight 44px–48px rows with clear vertical column dividers and monospace data. |

---

*These guidelines are frozen and govern all subsequent section-by-section improvements.*
