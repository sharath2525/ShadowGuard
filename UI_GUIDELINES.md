# ShadowGuard Design System Guidelines: `UI_GUIDELINES.md`

**Target Aesthetic:** Warm Editorial Fintech Dashboard (Inspired by WIF League tactile lift, Base Network ink contrast, and BDS institutional precision)  
**Design References:** [WIF League](https://wifleague.nerom.site/) · [Base Design System (bds.base.org)](https://bds.base.org/) · [Base Brand (brand.base.org)](https://brand.base.org/) · [Vernier Odds](https://vernier-odds.vercel.app/)

---

## 1. Color System (Warm Editorial Fintech Palette)

| Role | Token / Hex | Tailwind Equivalent / Class | Purpose & Strict Usage Rules |
| :--- | :--- | :--- | :--- |
| **Canvas Background** | `#FBF3E1` or `#F8F1E3` | `bg-[#FBF3E1]` | Warm off-white / parchment background giving depth and tactile editorial feel. |
| **Card / Surface** | `#FFFAF0` | `bg-[#FFFAF0]` | Floral warm white surfaces for all cards, panels, widgets, tables, and sections. |
| **Primary Ink / Border** | `#15120F` | `text-[#15120F]`, `border-2 border-[#15120F]` | Deep ink black for all primary text, 2px borders on major cards, panels, widgets, and offset shadows. |
| **Secondary Text** | `#6D6558` | `text-[#6D6558]` | Subtitles, labels, metadata, secondary stats, timestamps. |
| **Inner Divider / Subtle** | `#E6DAC4` | `border-[#E6DAC4]` | 1px subtle divider lines inside cards to prevent heavy nested clutter. |
| **Base Blue (Strict CTA/State)** | `#0000FF` | `bg-[#0000FF]`, `text-[#0000FF]`, `ring-[#0000FF]` | Strictly for primary CTA buttons, active tabs, selected states, links, and input focus rings. **NEVER use blue hover borders on cards.** |
| **Success** | `#0E9A52` | `text-[#0E9A52]`, `bg-[#0E9A52]/10`, `border-[#0E9A52]` | Safe loan status (HF > 1.50), verified checks, positive off-hours spreads. |
| **Danger** | `#E0353A` | `text-[#E0353A]`, `bg-[#E0353A]/10`, `border-[#E0353A]` | Critical liquidation risk (HF < 1.15), emergency alerts, stop conditions. |
| **Warning / Highlight** | `#FFC83D` | `text-[#9E6A00]`, `bg-[#FFC83D]/15`, `border-[#FFC83D]` | Moderate risk warning (HF 1.15–1.30), pre-weekend market pause warnings. |

---

## 2. Card & Component Hierarchy (Ink Borders & Tactile Shadows)

1. **Major Functional Sections & Cards (`2px` border, 12–14px radius):**
   - 2px solid border using `#15120F` (`border-2 border-[#15120F]`).
   - Background `#FFFAF0` (`bg-[#FFFAF0]`).
   - Border radius 12–14px (`rounded-xl` / `rounded-2xl`).
   - Default shadow: `2px 2px 0 #15120F` (`shadow-[2px_2px_0_#15120F]` or `.shadow-ink-sm`).
2. **Inner Dividers & Wells (`1px` border):**
   - Subtle inner dividers use `#E6DAC4` (`border-[#E6DAC4]`).
   - Sub-wells use `#FBF3E1` background with 1px `#15120F` border.
   - Avoid nesting 2px borders inside 2px borders for passive data blocks.

---

## 3. Interactive State Matrix (Hover, Active, Selected, Focus)

| Element Type | Default | Hover | Active / Pressed | Selected | Focus Visible | Disabled |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Interactive Cards** (Spread & Stock Cards) | `border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]` | `hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)] transition-all duration-200 ease-out` **(Border stays `#15120F`; DO NOT turn blue)** | `active:translate-y-0 active:shadow-[2px_2px_0_#15120F]` | — | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `opacity-50 pointer-events-none` |
| **Informational Panels** (KPIs, Telemetry) | `border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]` | Stable default; no lift animation, no blue hover border | — | — | — | — |
| **Primary CTA Button** | `bg-[#0000FF] border-2 border-[#15120F] text-white shadow-[2px_2px_0_#15120F]` | `hover:bg-[#0000DD] hover:shadow-[4px_4px_0_#15120F] hover:-translate-y-[1px]` | `active:translate-y-0 active:shadow-[1px_1px_0_#15120F]` | — | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `disabled:opacity-50 disabled:pointer-events-none` |
| **Secondary Button** | `bg-[#FFFAF0] border-2 border-[#15120F] text-[#15120F] shadow-[1px_1px_0_#15120F]` | `hover:bg-[#0000FF] hover:text-white hover:shadow-[2px_2px_0_#15120F]` | `active:translate-y-0` | — | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `disabled:opacity-40 disabled:pointer-events-none` |
| **Filter / Preset Chip** | `border border-[#15120F] bg-[#FFFAF0] text-[#6D6558]` | `hover:text-[#15120F] hover:bg-[#F5EEDB]` | `active:scale-[0.98]` | `border-2 border-[#15120F] bg-[#0000FF] text-white font-semibold shadow-[2px_2px_0_#15120F]` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | `disabled:opacity-40` |
| **Segmented Tab Control** | Track: `border-2 border-[#15120F] bg-[#FBF3E1] p-1` Tab: `text-[#6D6558]` | `hover:text-[#15120F]` | — | `bg-[#0000FF] text-white font-semibold border border-[#15120F] shadow-[1px_1px_0_#15120F]` | `focus-visible:ring-2 focus-visible:ring-[#0000FF]` | — |
| **Form Inputs & Selects** | `border-2 border-[#15120F] bg-[#FFFAF0] text-[#15120F] shadow-[2px_2px_0_#15120F]` | `hover:border-[#15120F]` | — | — | `focus:border-[#0000FF] focus:ring-2 focus:ring-[#0000FF]/20 focus:outline-none` | `disabled:bg-[#FBF3E1] disabled:opacity-60` |

---

## 4. High-Reliability Base Mainnet RPC Architecture

ShadowGuard connects exclusively to public Base Mainnet (8453) read-only nodes with automated fallback failover:
1. `https://base.drpc.org` (primary fast endpoint, ~135ms latency)
2. `https://base-rpc.publicnode.com` (secondary public node, ~214ms)
3. `https://base-mainnet.public.blastapi.io` (fallback node, ~356ms)
4. `https://base.gateway.tenderly.co` (Tenderly public gateway)
5. `https://mainnet.base.org` (Base official node)

*Note: Discontinued endpoints (`1rpc.io/base`) and Cloudflare-blocked endpoints (`base.llamarpc.com`) are strictly purged from all client/server transports.*

---

## 5. Comparison Tables & Telemetry Strips (Page 2 Standard)

1. **Telemetry Status Grid (Non-Interactive):**
   - Outer panel: `rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-5 shadow-[2px_2px_0_#15120F]`.
   - Sub-blocks: 4-column responsive grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-[#E6DAC4] pt-4`), each well styled with `rounded-lg border border-[#15120F]/20 bg-[#FBF3E1] px-3.5 py-2.5`.
   - No hover lift or clickable affordance on static telemetry panels.
2. **Data Comparison Tables:**
   - Frame: `overflow-hidden rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]` with `overflow-x-auto` wrapper.
   - Header (`thead`): `border-b-2 border-[#15120F] bg-[#FBF3E1] text-[10px] font-bold uppercase tracking-wider text-[#15120F]`.
   - Rows (`tbody`): `divide-y divide-[#E6DAC4] bg-[#FFFAF0]`, row hover `hover:bg-[#FBF3E1]/75 transition-colors duration-150`.
   - Tabular figures (`font-mono tabular-nums`), `whitespace-nowrap` on contract hashes, prices, status pills, and primary Base Blue action CTAs.
   - Honest missing-price indicators (`—` and `NO PRICE DATA` / `No oracle feed`) when upstream feed data is unavailable.

---

## 6. Guard Workstation Patterns (Page 3 Standard)

1. **Interactive Risk Profile Cards:**
   - Implemented as native `<button type="button">` cards with `aria-pressed` states (`Conservative Armor`, `Standard Defense`, `Degen Parachute`).
   - Unselected: `border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]` with `-translate-y-[2px]` and `6px 6px 0 #15120F` shadow on hover (border stays black `#15120F`).
   - Selected: `bg-[#FBF3E1] shadow-[4px_4px_0_#15120F] ring-2 ring-[#0000FF]` + `ACTIVE` badge in `#0000FF`.
2. **Explicit Onboarding Step Badges & Disabled Explanations:**
   - Step counters distinguish completed (`#0E9A52` + Check), active (`#0000FF`), and pending (`#FBF3E1` + `#15120F` border) states alongside status pills (`COMPLETED`, `STEP 1`, `CONFIGURED`).
   - Wallet-gated / contract-gated panels display inline context banners (`Connect your Base wallet in the header to sign or revoke permissions.` / `Guard contract is not yet deployed...`) so disabled states remain immediately understandable.

---

## 7. Research Comparisons & Security Trace Patterns (Pages 4 & 5 Standards)

1. **Dual Outcome & Sequence Panels (Page 4):**
   - Side-by-side outcome cards (`WITHOUT DEFENSE` vs `WITH SHADOWGUARD`) use `rounded-xl border-2 border-[#15120F] shadow-[2px_2px_0_#15120F]` with semantic backgrounds (`bg-[#E0353A]/12` vs `bg-[#0E9A52]/12`) and crisp header badges.
   - Execution timeline stages and chart series toggles use `border-2 border-[#15120F]` with `aria-pressed`, active Base Blue `#0000FF` or raised `#FBF3E1` states.
2. **Audit Workstation & Trace Sandbox (Page 5):**
   - Informational Invariant cards remain static (`rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] shadow-[2px_2px_0_#15120F]`) with honest status badges (`VERIFIED`, `CHECKING`, `FAILED`, `UNAVAILABLE`).
   - Interactive Threat Vector cards lift `-2px` with `6px 6px 0 #15120F` shadow on hover while keeping `#15120F` ink borders, paired with a `#0A0D14` terminal trace clearly labeled `Illustrative Trace · Not a Live Tx`.
