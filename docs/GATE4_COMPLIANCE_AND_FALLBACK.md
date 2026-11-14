# Gate 4: Regulatory Geo-Fence, Morpho Fallback Audit & Mentor Track Ask

> **Date:** Nov 13, 2026 (Final day of Nov 6–13 Base StocksMaxxing brainstorm window)  
> **Status:** Gate 0 `[VERIFIED]`, Gate 3 `[VERIFIED]`, Gate 1 `[IN PROGRESS / ONCHAIN RESERVES & GIVER VERIFIED]`

---

## 1. Restricted Jurisdictions Set (`web/src/middleware.ts`)

Per `base.org/stocksmaxxing/rules` (`§6.6`), Coinbase Onchain SPV Ltd (ADGM Regulation S tokenized stock terms), and Aave Equities Hub compliance boundaries:

- **Primary Exclusion:** `US` (United States — strict Reg S & §6.6 disqualification prevention).
- **OFAC Comprehensively Sanctioned ISO-3166-1 Alpha-2 Codes:**
  - `CU` (Cuba)
  - `IR` (Iran)
  - `KP` (North Korea)
  - `SY` (Syria)
- **Additional High-Risk / Sanctioned Jurisdictions & Region Headers:**
  - `RU` (Russia), `BY` (Belarus)
  - Occupied Ukraine region checks when CDN provides `x-vercel-ip-country-region` / region codes (`UA-43` Crimea, `UA-14` Donetsk, `UA-09` Luhansk).
- **Enforcement Behavior:**
  - Applied strictly to `/guard`, `/api/keeper/*`, and `/api/simulate/*` returning **HTTP `451 Unavailable For Legal Reasons`** with a clear non-US / OFAC notice.
  - Read-only telemetry routes (`/`, `/spreads`, `/security`) remain globally viewable with non-solicitation, non-endorsement (`§6.7`), and no-shareholder-rights disclaimers.

---

## 2. Morpho Blue B20 Fallback Audit

- **Verified Fallback Markets on Base (`8453`):**
  - Morpho Blue hosts isolated **B20 / USDC** markets (curated by Steakhouse Financial) for `AAPLc`, `NVDAc`, and `TSLAc` at **`62.5%` LLTV** using Chainlink equity feeds.
- **Decision:** **KEEP AAVE V4 `MAG7_SPOKE` AS PRIMARY.**
  - Gate 1 already verified on Base Mainnet (`8453`):
    - `MAG7_SPOKE.isPositionManagerActive(GIVER_POSITION_MANAGER) == true`
    - `9` active reserves (`AAPLc`, `AMZNc`, `GOOGLc`, `METAc`, `MSFTc`, `NVDAc`, `TSLAc`, `USDC`, `SPCXc`)
    - **`$9,121,152` USDC supplied**, **`$7,070,851` USDC borrowed** (`debt == 0` on all 8 stock reserves -> 100% of protocol debt is single-asset USDC!)
    - **`$0` paused / `$0` frozen** reserves.
  - Morpho Blue fallback parity is therefore NOT triggered unless Gate 2 Cobalt fork reveals an unexpected revert in `GIVER_POSITION_MANAGER.repayOnBehalfOf`.

---

## 3. Gate 0 Empirical Positioning Alignment (Section 3.2 Pivot Check)

Gate 0 (`data/gate0-gaps.json`, 5 years across all 7 MAG7 tickers, `n = 1,575` weekend observations, `n = 350` holiday observations, `n = 6,853` overnight observations):

- **Weekend `Fri -> Mon` drops:** `p95 = 2.33%`, `p99 = 4.79%`, **`max = 14.18%`** (`NVDA 2024-08-02 -> 2024-08-05`); `>5%`: `15`, `>9.09% (HF 1.10)`: `4`, `>13.04% (HF 1.15)`: `1`, `>16.67% (HF 1.20)`: `0`. Notably, `NVDA` gapped **`-7.27%`** on **`2026-11-06 -> 2026-11-09`** (inside this hackathon).
- **Holiday Closures (`3d+`):** `p95 = 2.58%`, `p99 = 4.20%`, **`max = 7.60%`** (`TSLA 2025-07-03 -> 2025-07-07`).
- **Overnight / Earnings 1-Day Gaps:** **`max = 24.53%`** (`>16.67%`: `2`, `>23.08%`: `2`), proving `emergencyTriggerHf` active-hour/earnings protection is essential alongside off-hours/holiday windows.

- **Gate 1 Onchain Borrower Telemetry (`data/gate1-spoke-probe.json`, block `56607509`):**
  - **`308` active borrowers** (`100%` single-asset USDC debt: `single-USDC = 308`, `multi-debt = 0`), **`$7,070,853.93`** USDC borrowed (`$9.12M` supplied).
  - **Live HF Distribution:** `<1.05: 1` (`min = 1.017`), `1.05–1.15: 17`, `1.15–1.30: 44`, `1.30–1.50: 44`, `>1.50: 202` (`median = 1.684`).
  - **`62` borrowers (`20.1%`) sit below `HF 1.30`** (`18` borrowers below `HF 1.15`, liquidating on a `4.8%–13.0%` opening drop), while only **`1` of `308`** has authorized `GIVER_POSITION_MANAGER`.

---

## 4. Urgent Mentor Track Ask (Post Before Nov 13 Ends)

> **Copy-paste to Base StocksMaxxing brainstorm channel:**
> *"We verified Aave V4 `MAG7_SPOKE` + `GIVER_POSITION_MANAGER` on Base (`$9.12M` USDC supplied, `$7.07M` USDC debt across `308` single-USDC borrowers, `62` under `HF 1.30`) for ShadowGuard — a non-custodial, zero-fee USDC debt guardrail with immutable onchain bounds, live HF telemetry, Thanksgiving spread logging, and an automated keeper + deterministic `previewRepay` Decision Explainer. Quick rubric check before we freeze our architecture: does this score highest under **Track 2 (Agentic Stock Finance)** or **Track 3 (Programmable Stock Markets)**?"*

---

## 5. Build-in-Public (BiP) Post #1 Draft (Nov 13)

> **Draft X / Farcaster Post:**
> Building **ShadowGuard** for Base StocksMaxxing — a non-custodial debt guardrail for Aave V4's tokenized equities market (`MAG7_SPOKE`) on @base.
>
> Before writing a single line of Solidity, we audited 5 years of MAG7 opening gaps + live onchain Base state:
> - **`$9.12M` USDC supplied / `$7.07M` USDC borrowed** across **`308` active borrowers** (`100%` single-USDC debt)
> - **`62` borrowers (`20.1%`) sit below `HF 1.30`** (`18` below `HF 1.15`, `min HF 1.017`), yet only **`1 / 308`** has authorized `GIVER`
> - `NVDA` gapped **`-7.27%`** just last weekend (`Nov 6 -> Nov 9`), and 5Y overnight/earnings drops hit **`-24.53%`** (`-14.18%` weekend max)
> - `GIVER_POSITION_MANAGER` is active onchain, enabling zero-custody bounded USDC repays without touching B20 stock tokens.
>
> Next up: Base Cobalt fork replay + `ShadowGuard.sol` formal invariants. #BuildOnBase #StocksMaxxing
