# ShadowGuard — Master Architecture, Security & 4-Part Execution Plan

> **Document Version:** `v4.0` (Final Post-Review Baseline — All Spec Defects & Strategic Gaps Resolved)  
> **Event:** Base Builder Quest — Stocks Maxxing Season ([base.org/stocksmaxxing](https://www.base.org/stocksmaxxing))  
> **Season Timeline:** Nov 5 – Dec 5, 2026 (`23:59 UTC` hard deadline)  
> **Current Date Baseline:** `Nov 12, 2026` (**~30h remaining in Nov 6–13 partner brainstorm window** | **19 build days to Dec 1 feature freeze** | **21 days to Dec 3 target submission** | **2 buffer days Dec 4–5**)  
> **Builder Mode:** Solo full-stack + Solidity (`d:\BaseStock`), zero flattery, strict empirical gating before product build.

---

## Table of Contents
1. [Revision Audit & Critical Fixes Applied](#1-revision-audit--critical-fixes-applied)
2. [Epistemic Verification Ledger (3-Tier Discipline)](#2-epistemic-verification-ledger-3-tier-discipline)
3. [Executive Product Thesis & Strategic Answers (Gaps A, B, C)](#3-executive-product-thesis--strategic-answers-gaps-a-b-c)
4. [Track Selection, Rules Compliance & Prior-Work Boundary](#4-track-selection-rules-compliance--prior-work-boundary)
5. [Verified Protocol Registry, Interfaces & Market Clock](#5-verified-protocol-registry-interfaces--market-clock)
6. [ShadowGuard.sol — Deep Contract Architecture & Reference Spec](#6-shadowguard-sol--deep-contract-architecture--reference-spec)
7. [Security Threat Model, Attack Matrix & Formal Invariants](#7-security-threat-model-attack-matrix--formal-invariants)
8. [System Architecture, Incremental Indexer, Keeper & UI Spec](#8-system-architecture-incremental-indexer-keeper--ui-spec)
9. [Geo-Blocking, Legal Hygiene & Privacy Controls](#9-geo-blocking-legal-hygiene--privacy-controls)
10. [Deep Execution Playbook — Part 1: Empirical & Protocol Gates (Nov 12–13)](#10-deep-execution-playbook--part-1-empirical--protocol-gates-nov-1213)
11. [Deep Execution Playbook — Part 2: Non-Custodial Contract Core & Audit Gate (Nov 14–19)](#11-deep-execution-playbook--part-2-non-custodial-contract-core--audit-gate-nov-1419)
12. [Deep Execution Playbook — Part 3: Indexer, Always-On Keeper & 4-Screen App (Nov 20–26)](#12-deep-execution-playbook--part-3-indexer-always-on-keeper--4-screen-app-nov-2026)
13. [Deep Execution Playbook — Part 4: Mainnet Proof, QA, Freeze & Submission (Nov 27–Dec 3)](#13-deep-execution-playbook--part-4-mainnet-proof-qa-freeze--submission-nov-27dec-3)
14. [Daily Contingency, Cut-List & Go/No-Go Matrix](#14-daily-contingency-cut-list--gono-go-matrix)
15. [New Chat Bootstrap Protocol & Final Submission Sign-Off Checklist](#15-new-chat-bootstrap-protocol--final-submission-sign-off-checklist)

---

## 1. Revision Audit & Critical Fixes Applied

Every defect identified across four adversarial technical reviews—plus one subtle epoch arithmetic bug caught during final verification—is resolved in this baseline:

| # | Defect / Gap Found | Resolution in `v4.0` Baseline |
| :---: | :--- | :--- |
| **0** | **`MONDAY_OFFSET` off-by-one (`345_600` vs `259_200`)** | Unix epoch `0` (`1970-01-01 00:00 UTC`) was **Thursday**. Shifting Monday `00:00 UTC` to `0` requires `+ 3 days` (`259_200` seconds), NOT `+ 4 days` (`345_600`s, which sets Sunday `00:00` to `0` and fires `410_400` on **Thursday `18:00 UTC`** instead of **Friday `18:00 UTC`**). Verified for `Fri 2026-11-13 18:00 UTC`: `(1794664800 + 259200) % 604800 == 410400`. |
| **1** | **Phantom identifiers (`allowEmergencyActiveTrigger`, `activeTargetHf`)** | Deleted completely. Section 6 and Section 8 use strictly declared struct fields: `targetHfAtClose` (`uint96`) and `emergencyTriggerHf` (`uint96`; `0` = disabled), plus one-shot `holidayStart`/`holidayEnd` (`uint40`). |
| **2** | **Sloppy verification labels** | Enforced strict 3-tier tags: `[VERIFIED LOCAL]`, `[SOURCE-VERIFIED — PENDING ONCHAIN CHECK]`, and `[UNVERIFIED — REQUIRES GATE X]`. |
| **3** | **Unproven weekend gap frequency (`Gap A`)** | Added mandatory **Gate 0** (pure **Node `v22`** historical `Fri -> Mon` + holiday return script tested against single-collateral liquidation gap threshold $g > 1 - \frac{1}{\text{HF}}$) + Gate 1 live `MAG7_SPOKE` HF histogram + explicit headline pivot rule. |
| **4** | **Public sorted borrower hit-list (`Defect #5`)** | Removed sorted victim table. Replaced with **anonymized HF distribution histogram** (`<1.05`, `1.05–1.15`, `1.15–1.30`, `1.30–1.50`, `>1.50`) + **private self-lookup** (`connect wallet` or single pasted address). |
| **5** | **Guessed geo-block country codes (`Defect #4`)** | Removed arbitrary country guesses (`UK`/`RU`). Middleware enforces strictly `US` + `OFAC` + **Coinbase ADGM / Aave Equities Hub published restricted jurisdictions verified in Gate 4**. |
| **6** | **Public RPC `getLogs` hammering (`Defect #6`)** | Dedicated free-tier Base RPC key (`Alchemy` / `QuickNode`) used **server-side only** behind cached Next.js Route Handlers and an incremental block-cursor file (`lastIndexedBlock`). |
| **7** | **GitHub Actions cron jitter (`Defect #7`)** | Replaced cron with a lightweight always-on **Node `v22` worker** (Railway/Fly/VPS) + permissionless **"Run Guard Now"** UI button (`ox/erc8021` suffix included). |
| **8** | **Under-budgeted contract/audit time & bloated reporting (`Defect #8`)** | Budgeted **5–6 full days** (`Nov 14–19`) for `ShadowGuard.sol` + 50k invariant runs + Base Cobalt fork tests + `Slither` + **hard-gated external human Solidity review**. Merged Friday Close Report into Decision Explainer (cut PNG export). Aligned tooling to local **Node `v22.14.0`** (zero Python required) + **WSL2 Ubuntu** (`base-forge`, `Slither`). |
| **9** | **No clear answer to *"Why not manual prepay or alert?"* (`Gap B/C`)** | Documented liquidity opportunity cost, sleep/timezone/early-close automation (`18:00 UTC` Nov 27, `01:00 UTC` EST daily pause), non-custodial bounded allowance, and explicit **\$0 USDC unprotected** honesty banner. Anchored empirical hook on live **Nov 26–27 Thanksgiving** closed-market spread logging + live `MAG7_SPOKE` telemetry. |

---

## 2. Epistemic Verification Ledger (3-Tier Discipline)

No claim in this plan is treated as production fact until upgraded to **Onchain / Local Runtime Verified**:

| Domain | Claim / Artifact | Current Tag | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Local Host Tooling** | `node v22.14.0` installed on Windows; `python`/`pip`/`forge`/`cast`/`anvil` absent locally | `[VERIFIED LOCAL]` | Install WSL2 Ubuntu + Base Foundry + Slither in **Part 1 / Gate 2** |
| **Calendar & Math** | `Nov 1, 2026` EST switch (`UTC-5`); `Nov 26` Thanksgiving closed; `Nov 27` `13:00 ET` (`18:00 UTC`) close; `MONDAY_OFFSET = 3 days (259_200)` | `[VERIFIED LOCAL]` | Assert real 2026 timestamps inside **Part 2** Foundry tests |
| **Coinbase Stock API** | Live `v1/tokenized-stocks` catalog includes symbols not minted on Base yet | `[VERIFIED LOCAL]` | Filter dynamically against onchain `MAG7_SPOKE` reserves |
| **Aave V4 Contracts** | `AaveV4Base.sol` (`MAG7_SPOKE`, `EQUITIES_HUB`, `GIVER_POSITION_MANAGER`, `USDC`, 8 B20 reserves); `Spoke.sol` `onlyPositionManager` & `!paused`; `GiverPositionManager.repayOnBehalfOf` debt clamp & `max uint` guard; `ISpoke.UserAccountData` fields | `[SOURCE-VERIFIED — PENDING ONCHAIN CHECK]` | **Gate 1** live read calls against Base `8453` proxies + **Gate 2** Cobalt fork tx |
| **Base B20 / Cobalt / SDK** | `ERC-8056` (`uiMultiplier`, `newUIMultiplier`, `effectiveAt`, `isAuthorized`); `seizeWithMemo`; `base-forge --hardfork base:Cobalt`; Wagmi `#5248` drops `createConfig` suffix on injected wallets | `[SOURCE-VERIFIED — PENDING ONCHAIN CHECK]` | **Gate 2 & Gate 3** local fork + tx calldata inspection |
| **Live Onchain Proxy State** | Exact `MAG7_SPOKE.getReserveCount()`, USDC reserve ID, active/frozen/paused flags, `isPositionManagerActive(GIVER)`, live borrower HF distribution, Chainlink exact daily freeze timestamp (`01:00 UTC`) | `[UNVERIFIED — REQUIRES GATE 1]` | **Gate 1** script |
| **Historical Gap Frequency** | Empirical distribution of MAG7 `Fri -> Mon` and multi-day holiday gaps vs $g > 1 - \frac{1}{\text{HF}}$ | `[UNVERIFIED — REQUIRES GATE 0]` | **Gate 0** Node `v22` collector |
| **B20 DEX Liquidity** | Live weekend pool spread & depth across Base DEXs | `[UNVERIFIED — REQUIRES GATE 3]` | **Gate 3** DEX quote script |
| **Contest Scoring Details** | Track 2 vs Track 3 `"Show us"` judging criteria (`Coming soon` in `1q4lj8n2q547-.js`) + ADGM/Aave restricted country list | `[UNVERIFIED — REQUIRES GATE 4]` | **Gate 4** direct mentor ask before `Nov 13` |

---

## 3. Executive Product Thesis & Strategic Answers (Gaps A, B, C)

### 3.1 What ShadowGuard Is (and Explicitly Is Not)
- **What it IS:** A **100% non-custodial, zero-fee, immutable defensive debt guardrail** on Base that watches a borrower's Aave V4 Equities Hub (`MAG7_SPOKE`) USDC debt position and automatically executes a strictly bounded, formula-computed USDC repayment via `GIVER_POSITION_MANAGER` during configured off-hours/holiday windows—or on emergency active-hour breaches—to lift `healthFactor` back to the borrower's `targetHfAtClose`.
- **What it IS NOT:**
  - Not a stock trading DEX, perpetual exchange, or leverage router (avoids B20 transfer/KYC barriers and §6.6 trading exclusions).
  - Not an asset custodian (`ShadowGuard.sol` holds **zero** idle USDC or stock tokens between transactions).
  - Not magic protection for broke wallets (**zero idle USDC / zero allowance = zero protection**, surfaced transparently in UI).

### 3.2 Gap A — Mathematical Liquidation Reality & Empirical Pivot Rule
For any single-collateral borrow position on `MAG7_SPOKE`, liquidation (`HF < 1.0`) occurs when a price drop percentage $g$ between Friday close (Chainlink pause) and Monday re-open exceeds:
$$g > 1 - \frac{1}{\text{HF}}$$

| Current Health Factor (`HF`) | Minimum Opening Drop $g$ That Liquidates Immediately |
| :---: | :---: |
| `1.05` | **`4.76%`** |
| `1.10` | **`9.09%`** |
| `1.15` | **`13.04%`** |
| `1.20` | **`16.67%`** |
| `1.30` | **`23.08%`** |
| `1.50` | **`33.33%`** |

- **Why Gate 0 Runs First:** If Gate 0 shows historical 2-day `Fri -> Mon` MAG7 equity gaps `> 16.7%` happen rarely while Gate 1 shows live `MAG7_SPOKE` borrowers sit at `HF 1.35+`, marketing ShadowGuard solely as a *"weekend crash rescuer"* fails skeptical judge scrutiny.
- **Explicit Pivot Trigger:** If `>15%` weekend tail frequency is low relative to live borrower HFs, shift primary positioning to:
  1. **Multi-Day Holiday Closures & Early Closes** (empirically demonstrated during **Thanksgiving `Nov 25–27`** inside the contest!),
  2. **Single-Stock Volatility & Earnings Gap Guards** (`NVDAc`, `TSLAc`, pre-IPO/concentrated `SPCXc`), and
  3. **Continuous Capital-Efficient Debt Guardrails** (keeping USDC productive outside Aave until the exact boundary is crossed).

### 3.3 Gap B — Why Borrowers Use ShadowGuard Instead of Pre-Repaying or Alerts
1. **Capital Efficiency (Mon–Fri Liquidity):** Cash stays in the borrower's own EOA earning external yield or remaining deployable all week. Repayment fires *only* the exact computed deficit (`min(needed, maxPerTx, balance, allowance, debt)`) if market close catches HF below target.
2. **Sleep, Timezone & Early-Close Safety:** Chainlink 24/5 feeds freeze daily near `20:00 ET` (`01:00 UTC` / `06:30 IST` / `02:00 CET`), across weekends, and on US early closes (`18:00 UTC` on Nov 27). Phone alerts fail when borrowers are asleep, offline, or away during multi-day holidays.
3. **Hard-Capped Non-Custodial Delegation:** Sending idle USDC into Aave removes instant wallet optionality; giving an EOA/bot unconstrained keys creates custody risk. Here the borrower grants only a bounded `ERC-20` USDC allowance + revocable `GIVER` authorization + immutable per-tx / cooldown / HF rules.
4. **Transparent Boundary:** The UI displays a persistent status card: *"Coverage Capacity = `min(Wallet USDC Balance, Guard Allowance, maxPerTx)`. If your wallet USDC is `\$0`, ShadowGuard cannot protect your position."*

### 3.4 Gap C — Quantified Live Hooks for Judges & Build-in-Public
1. **Live Thanksgiving Empirical Dataset (`Nov 25–27`):** Real multi-day Chainlink frozen-price vs offchain 24h equity quote divergence recorded during an active US market holiday inside the hackathon window.
2. **Live `MAG7_SPOKE` Telemetry:** Anonymized onchain borrower HF distribution, utilization, and Chainlink staleness timer across real deployed Aave V4 Base reserves.
3. **Verifiable Mainnet Proof + Cobalt Fork Replay:** Real Base Mainnet micro-position setup + automated repay + 1-click revoke tx links with verified `ERC-8021` Builder Code attribution, paired with a clearly labeled Cobalt fork replay simulating a multi-day opening gap.

---

## 4. Track Selection, Rules Compliance & Prior-Work Boundary

### 4.1 Track & Partner Fit (`base.org/stocksmaxxing` + `rules`)
- **Base Pools (`1q4lj8n2q547-.js` `[SOURCE-VERIFIED]`):** Track 1 (`\$10,000`), **Track 2 — Agentic Stock Finance (`\$20,000`)**, **Track 3 — Programmable Stock Markets (`\$20,000`)**, **Build-in-Public Award (`\$6,000`)**.
- **Partner Overlap:** **Bankr (`\$1,000` + inference)** and **BaseStonk** appear on *both* Track 2 and Track 3, so partner incentives do not force Track 2 over Track 3.
- **Decision Gate (`Gate 4` before `Nov 13`):** Base's `"Ideas to build"` / judging breakdown is currently `Coming soon`. Message Base mentors immediately inside the brainstorm channel to confirm:
  - Does an autonomous onchain-enforced risk guardrail + offchain monitoring agent + natural-language/structured **Decision Explainer** score highest under **Track 2 (Agentic Risk Guard)** or **Track 3 (Programmable Market Infrastructure)**?
  - *Default leaning until Mentor confirmation:* **Track 3** if rubric rewards pure deterministic DeFi risk infrastructure; **Track 2** if Track 2 prioritizes autonomous monitoring + explanation/execution loops. Switching track label takes 5 minutes *if architecture stays pure and unbloated*.

### 4.2 Official Rules A–Z Compliance Matrix (`base.org/stocksmaxxing/rules` `[SOURCE-VERIFIED]`)

| Rule / Source | Exact Constraint / Requirement | How ShadowGuard Complies |
| :--- | :--- | :--- |
| **`§2` Quest Period** | Starts `Nov 5, 2026`, ends **`Dec 5, 2026 23:59 UTC`** (official sponsor UTC clock). | Feature freeze **Dec 1 `23:59 UTC`**; target submit **Dec 3**. |
| **`§3` & `§8` Track Stacking** | Can submit to eligible tracks, win **only 1 Base Track prize**, **CAN win both a Base Track prize + Partner Track prize** (`Bankr`, `BaseStonk`). | Lock Track 2 vs Track 3 in Gate 4 before Nov 13; optionally enter Bankr / BaseStonk if aligned without scope bloat. |
| **`§4` Eligibility** | `18+`, non-OFAC sanctioned jurisdiction, team size `<= 5`. Launching a token is **optional** (entering *Build Something New*, not *Grow What You've Launched* [`Aug 5–Nov 4`]). | Solo entrant (`sharath2525`); **no token launched** (avoids securities risk & launchpad complexity). |
| **`§5` All 7 Submission Requirements** | `(1)` Public **X post** with video demo (Loom) tagging `@buildonbase`; `(2)` Official Submission Form by `Dec 5 23:59 UTC`; `(3)` Project ID (`https://docs.google.com/forms/d/1zotYvkeAtDjR2MKk3qNxyNIAfJ_IPQtzTtjNhOAF8js/viewform`, FAQ notes *"Didn't register? You can still submit"*); `(4)` **Builder Code (`ERC-8021`)**; `(5)` Live product URL + repo; `(6)` BiP posts (`\$6,000` community award); `(7)` Traction data + Track choice. | All 7 tracked in Part 4 checklist. Register `base.dev` Builder Code in Part 1/Part 3; embed via `ox/erc8021` on every tx. |
| **`§5` Testnet Parity** | *"No purchase, transaction, wallet funding... required. Testnet Submissions will not be judged less favorably because they were built on testnet."* | Plan **both** real Base Mainnet micro-repay proof AND Cobalt fork simulation; if any last-minute mainnet gas/liquidity issue arises, Base Sepolia remains 100% rule-compliant. |
| **`§6.2` Prior Work Disclosure** | Allowed only with explicit disclosure separating prior owned work from new code shipped Nov 5–Dec 5. | **Mandatory Disclosure Table** included in README, Submission Form, and `/security`: **Prior Concept:** [`sharath2525/PositionLayer`](https://github.com/sharath2525/PositionLayer) (Solana pre-existing repo — conceptual multi-protocol risk visibility inspiration only). **Net-New Nov 5–Dec 5 Work:** 100% of `ShadowGuard.sol` (Base Aave V4 `MAG7_SPOKE` + `GIVER`), Base Cobalt fork tests, Node `v22` gap collector & keeper, `ERC-8021` integration, geo middleware, and Next.js Base app. |
| **`§6.6` & FAQ Compliance** | Projects enabling US user stock trading are disqualified; entrants solely responsible for lending/derivatives/securities compliance. | Pure **USDC debt repayment** only (never trades/routes/lists stocks for sale); **HTTP `451` geo-block** on `/guard` & mutating APIs (`US` + `OFAC` + Gate-4 list). |
| **`§6.7` Non-Endorsement & No Equity Rights** | Cannot imply Base/Coinbase/Partner/Issuer endorsement or claim underlying public-company shareholder/voting rights. | Explicit non-affiliation & no-shareholder-rights notice in `/security`, footer, and README. |
| **`§9` & `§10` Payout Verification** | Winners notified post-close must reply within **7 days** with ID/sanctions KYC, `IRS W-9/W-8`, and Base wallet (`USDC` payout within ~30 days). | Readiness docs/wallet kept clean (`USDC` prize tax obligations handled personally). |

### 4.3 Partner Reference URLs (`1q4lj8n2q547-.js` `[SOURCE-VERIFIED]`)
- **Bankr (`\$1,000` + inference grants):** [Notion Brief](https://melodic-spandex-01b.notion.site/Bankr-Stocks-Maxxing-40ef95a255db8027866ad73cffdd8506) | Support TG: `https://t.me/+978n2C5uky5iM2Vl`
- **BaseStonk (`No listing fee`, free agent/API access):** [Notion Brief](https://melodic-spandex-01b.notion.site/Base-Stonk-Stocks-Maxxing-40ef95a255db80818e62eae19ecfcdbc) | Support TG: `https://t.me/+VRYn6XAiP3w0MGE1`

---

## 5. Verified Protocol Registry, Interfaces & Market Clock

### 5.1 Contract Addresses & Oracle Feeds (`AaveV4Base.sol` `[SOURCE-VERIFIED — PENDING ONCHAIN CHECK]`)

| Symbol | Contract Address (Base `8453`) | Role / Paired Feed (`AaveV4BaseSpokePriceFeeds`) |
| :--- | :--- | :--- |
| `ACCESS_MANAGER` | `0x4010C94698EDE9d895814502B6EB122D764a1Cc6` | Protocol ACL |
| `HUB_CONFIGURATOR` | `0x2Cd40DFF9f2F74e8765dA148102b6668A5e9778A` | Hub config (admin only) |
| `SPOKE_CONFIGURATOR` | `0x0191B1Aa743c6B3C545119B5D56a0577D7f3a57F` | Spoke config (admin only) |
| `EQUITIES_HUB` | `0xa4d5947Eb727A052bae69C593FfC84247EC9864E` | Equities liquidity hub |
| **`MAG7_SPOKE`** | **`0x17905Db0e4A3514467539956c084180616AE7B8D`** | Primary borrowing Spoke |
| `EQUITIES_USDC_TOKENIZATION_SPOKE` | `0x7081CE7EB1282c53CF38EA9B622f6269cb8FeFDc` | Tokenized USDC Spoke |
| `MAG7_SPOKE_ORACLE` | `0xaBaf048fD7675Ea34a84332371ffd5D55E322A47` | Spoke AaveOracle |
| **`GIVER_POSITION_MANAGER`** | **`0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08`** | Governance-approved supply/repay manager |
| `TAKER_POSITION_MANAGER` | `0x8481204E528735aF2F3391AD98f36E757A56D695` | Governance withdraw/borrow manager |
| `SIGNATURE_GATEWAY` | `0x5d488d3EAAa86DDb6D4f834FC34938054eC505A7` | Intent signature gateway |
| **`USDC` (`6` dec)** | **`0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`** | Feed: `0xC7d0f8dCC1F860ca752054c59Ea82Ba2A5AaB50c` |
| `AAPLc` (`8` dec) | `0xb200000000000000000000C2e324d24d7eEcd1fb` | Feed: `0x787f13dEa48Db0897CbCDD985de77809D837F988` |
| `AMZNc` (`8` dec) | `0xb200000000000000000000d9192b6B456483C2E8` | Feed: `0x06A8E4b3aBB3B7543d8396FB2B763d22820cB295` |
| `GOOGLc` (`8` dec) | `0xb2000000000000000000002D0BA3164cc74f58B7` | Feed: `0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2` |
| `METAc` (`8` dec) | `0xb2000000000000000000008bC8786B856E61707C` | Feed: `0x6526aE6797A76123638b863AeE4dD27Ba4E4b27D` |
| `MSFTc` (`8` dec) | `0xB200000000000000000000Ab99cFa739E253872B` | Feed: `0xeB10A6c9aa7E537aEd766C08c35Dae35B321b18c` |
| `NVDAc` (`8` dec) | `0xb20000000000000000000078ee7ce2fE4908108C` | Feed: `0x04689a41629776563E6822F76f2e57D148d28513` |
| `TSLAc` (`8` dec) | `0xb2000000000000000000001e800a7f5189430cD0` | Feed: `0xFaf869185383a24F8cb00e27BdA6b63B9905DCb4` |
| `SPCXc` (`8` dec) | `0xb2000000000000000000007b9fcbd005511aCBd5` | Feed: `0x6A634B235903C4ad6376892180d6fF8612e3Fa68` |
| Coinbase B20 Registry | `0x3f3E8cf41cdd3b1D118c16471aB0113DfDDd5CaD` | B20 issuer/policy registry |

### 5.1b Coinbase Tokenized Stocks API & `ERC-8021` Integration Notes `[SOURCE-VERIFIED]`
- **Base URL:** `https://api.coinbase.com/v1/tokenized-stocks` (no API key, read-only, `page_size` max `500`, uses `next_page_token`). Endpoints include `/`, `/chains`, `/metadata/{ticker}`, `/corporate-actions/{id}`.
- **API Quirks:** Omits zero-valued fields (`total_supply`, `paused_features`, `nav_price`, `first_mint_date` can be absent!). Must filter strictly against live onchain `MAG7_SPOKE` reserves; never assume unminted catalog tickers are borrowable or collateralizable.
- **Wagmi `#5248` Workaround (`ox/erc8021`):** `createConfig({ dataSuffix })` can be dropped by injected browser wallets (MetaMask/Rabby). Always inject `dataSuffix` **per transaction**:
  ```ts
  import { Attribution } from 'ox/erc8021';
  export const builderSuffix = Attribution.toDataSuffix({ codes: [process.env.NEXT_PUBLIC_BASE_BUILDER_CODE!] });
  // Pass `dataSuffix: builderSuffix` into every writeContract(...) & keeper sendTransaction(...)
  ```

### 5.2 Verified `ISpoke` & `GiverPositionManager` Mechanics
- **Why Custom Contracts Cannot Self-Register (`Spoke.sol` L315, L919–923 `[SOURCE-VERIFIED]`):**
  - `Spoke.repay(...)` enforces `onlyPositionManager(onBehalfOf)`, checking BOTH `config.active` (governance-activated) AND `config.approval[user]`.
  - Borrowers **must** authorize `GIVER_POSITION_MANAGER` (`MAG7_SPOKE.setUserPositionManager(GIVER, true)` or EIP-712 `setUserPositionManagersWithSig`) AND grant bounded USDC allowance to `ShadowGuard`. `ShadowGuard` then calls `GIVER.repayOnBehalfOf(MAG7_SPOKE, usdcReserveId, amount, borrower)`.
- **Reserve Activity vs Freeze (`Spoke.sol` L888 `[SOURCE-VERIFIED]`):** `_validateRepay` blocks `paused` reserves (`ReserveConfig.paused == true`) but **permits repays when `frozen == true`**.
- **`GiverPositionManager.repayOnBehalfOf` Guards (`GiverPositionManager.sol` L56–74 `[SOURCE-VERIFIED]`):**
  - Rejects `amount == type(uint256).max` (`RepayOnBehalfMaxUintNotAllowed()`).
  - Clamps `repayAmount = amount > userTotalDebt ? userTotalDebt : amount`.
  - Pulls `repayAmount` from `msg.sender` (`ShadowGuard`), approves `MAG7_SPOKE`, and executes `ISpoke.repay`.
- **`ISpoke.UserAccountData` Exact Struct (`ISpoke.sol` L137–145 `[SOURCE-VERIFIED]`):**
  - `riskPremium`, `avgCollateralFactor`, **`healthFactor` (`1e18` WAD)**, `totalCollateralValue`, `totalDebtValueRay` (`1e27` RAY), `activeCollateralCount`, **`borrowCount`**.
  - Notice: Checking **`borrowCount == 1 && usdcDebt > 0`** mathematically guarantees **100% of the user's debt in `MAG7_SPOKE` is strictly USDC**.

### 5.3 EST Market Schedule & Thanksgiving Window (`Nov–Dec 2026 [VERIFIED LOCAL]`)
- **Standard Time Active:** US switched to `EST = UTC-5` on **Sunday, Nov 1, 2026** (covers the entire contest).
- **Regular NYSE Session:** `09:30–16:00 ET` = `14:30–21:00 UTC`.
- **Chainlink 24/5 Feeds:** Active `Sun 20:00 ET` -> `Fri 20:00 ET` = **`Mon 01:00 UTC` -> `Sat 01:00 UTC`** `[SOURCE-VERIFIED — EXACT PAUSE CUTOFF REQUIRES GATE 1 CHECK]`.
- **US Thanksgiving Holiday Week (`2026`):**
  - **Thu Nov 26:** NYSE Closed All Day.
  - **Fri Nov 27:** Early Close at `13:00 ET` = **`18:00 UTC`**.
  - `ShadowGuard` accommodates this cleanly via **one-shot `holidayStart` / `holidayEnd` timestamps** (e.g., `Wed Nov 25 20:30 UTC` -> `Mon Nov 30 01:30 UTC`) without mutating the user's recurring weekly rule.

---

## 6. `ShadowGuard.sol` — Deep Contract Architecture & Reference Spec

### 6.1 Gas-Optimal 3-Slot Storage Layout
Every borrower receives an isolated `GuardConfig` stored in **`mapping(address borrower => GuardConfig) public configs`**:

```text
Slot 0 (256 bits total — 1 cold SLOAD):
┌───────────┬──────────────┬────────────────┬──────────────┬────────────────┬─────────────┬──────────────┬──────────────┐
│  enabled  │ cooldownSec  │ windowStartSec │ windowEndSec │ lastExecutedAt │  skipUntil  │ holidayStart │  holidayEnd  │
│  (8 bits) │  (24 bits)   │   (32 bits)    │  (32 bits)   │   (40 bits)    │  (40 bits)  │  (40 bits)   │  (40 bits)   │
└───────────┴──────────────┴────────────────┴──────────────┴────────────────┴─────────────┴──────────────┴──────────────┘
  Sum = 8 + 24 + 32 + 32 + 40 + 40 + 40 + 40 = 256 bits

Slot 1 (192 bits used):
┌──────────────────────────────┬──────────────────────────────────┐
│        maxPerTx (96b)        │      targetHfAtClose (96b)       │
│  6-dec USDC max ~7.9e22 USD  │   1e18 WAD (validated >= 1.05e18)│
└──────────────────────────────┴──────────────────────────────────┘

Slot 2 (96 bits used):
┌─────────────────────────────────────────────────────────────────┐
│                    emergencyTriggerHf (96b)                     │
│  0 = disabled; else validated >= 1.02e18 && < targetHfAtClose   │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 State Machine & Execution Flow

```mermaid
flowchart TD
    Start["Caller invokes executeRepay(borrower)"] --> CheckEnabled{"cfg.enabled?"}
    CheckEnabled -- No --> R1["Revert GuardDisabled"]
    CheckEnabled -- Yes --> CheckPM{"SPOKE.isPositionManager(borrower, GIVER)?"}
    CheckPM -- No --> R2["Revert GiverNotAuthorized"]
    CheckPM -- Yes --> CheckDebt{"usdcDebt > 0 and data.borrowCount == 1?"}
    CheckDebt -- No --> R3["Revert UnsupportedDebtState"]
    CheckDebt -- Yes --> CheckPaused{"!reserveConfig.paused?"}
    CheckPaused -- No --> R4["Revert ReservePaused"]
    CheckPaused -- Yes --> CheckTrigger{"scheduledActive OR emergencyActive?"}
    CheckTrigger -- No --> R5["Revert TriggerConditionNotMet"]
    CheckTrigger -- Yes --> CheckCooldown{"caller == borrower OR now >= last + cooldown?"}
    CheckCooldown -- No --> R6["Revert CooldownActive"]
    CheckCooldown -- Yes --> ComputeNeeded["needed = ceil(usdcDebt * (targetHf - hf) / targetHf)"]
    ComputeNeeded --> ClampAmount["amount = min(needed, maxPerTx, balance, allowance, usdcDebt)"]
    ClampAmount --> CheckDust{"amount > 0 AND (amount >= 10e6 OR amount == usdcDebt)?"}
    CheckDust -- No --> R7["Revert ZeroOrDustRepay (no state change)"]
    CheckDust -- Yes --> CommitCEI["Set lastExecutedAt = now BEFORE external calls"]
    CommitCEI --> PullAndRepay["Pull USDC -> approve GIVER -> repayOnBehalfOf -> zero GIVER allowance"]
    PullAndRepay --> Sweep["Refund any (balAfter - balBefore) leftover to borrower -> emit RepayExecuted"]
```

### 6.3 Weekly Clock & Trigger Mathematics (Verified Exact)
- **Weekly UTC Clock (`secOfWeek`):**
  ```solidity
  uint256 private constant MONDAY_OFFSET = 3 days; // 259_200s -> Monday 00:00:00 UTC == 0
  uint256 private constant WEEK = 7 days;          // 604_800s

  function _isInWeeklyWindow(uint32 startSec, uint32 endSec, uint256 ts) internal pure returns (bool) {
      uint256 sec = (ts + MONDAY_OFFSET) % WEEK;
      if (startSec <= endSec) {
          return sec >= startSec && sec <= endSec;
      }
      // Wraps Sunday -> Monday boundary (e.g., Fri 18:00 UTC [410_400] -> Mon 01:30 UTC [5_400])
      return sec >= startSec || sec <= endSec;
  }
  ```
- **Exact Debt Reduction Proof:**
  With `borrowCount == 1 && usdcDebt > 0`, USD debt $D$ scales linearly with token balance $d$, while risk-adjusted collateral $C_{\text{adj}}$ stays constant across a pure USDC repay:
  $$\text{HF}_{\text{after}} = \frac{C_{\text{adj}}}{D \cdot \frac{d - \Delta d}{d}} = \text{HF} \cdot \frac{d}{d - \Delta d} = T \implies \Delta d = d \cdot \frac{T - \text{HF}}{T}$$
  Using OpenZeppelin `Math.mulDiv(usdcDebt, targetHfAtClose - data.healthFactor, targetHfAtClose, Math.Rounding.Ceil)`:
  - Rounding up guarantees $\text{HF}_{\text{after}} \ge T$ (within $\le 1$ wei USDC precision).
  - Never touches `totalCollateralValue`, avoiding `1e8`/`1e18`/`1e27` scale conversion bugs completely!

### 6.4 Reference Blueprint Specification (To Implement & Audit in Part 2)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

// Blueprint interface/core logic — exact imports (OpenZeppelin ReentrancyGuard, SafeERC20, Math) wired in Part 2
interface IMag7SpokeMinimal {
    struct Reserve { address underlying; address hub; uint16 assetId; uint8 decimals; uint24 collateralRisk; uint8 flags; uint32 dynamicConfigKey; }
    struct ReserveConfig { uint24 collateralRisk; bool paused; bool frozen; bool borrowable; bool receiveSharesEnabled; }
    struct UserAccountData { uint256 riskPremium; uint256 avgCollateralFactor; uint256 healthFactor; uint256 totalCollateralValue; uint256 totalDebtValueRay; uint256 activeCollateralCount; uint256 borrowCount; }
    function getReserveCount() external view returns (uint256);
    function getReserve(uint256 reserveId) external view returns (Reserve memory);
    function getReserveConfig(uint256 reserveId) external view returns (ReserveConfig memory);
    function getUserAccountData(address user) external view returns (UserAccountData memory);
    function getUserTotalDebt(uint256 reserveId, address user) external view returns (uint256);
    function isPositionManagerActive(address pm) external view returns (bool);
    function isPositionManager(address user, address pm) external view returns (bool);
}

interface IGiverMinimal {
    function repayOnBehalfOf(address spoke, uint256 reserveId, uint256 amount, address onBehalfOf) external returns (uint256, uint256);
}
```

- **Constructor Invariants:**
  - Validate `SPOKE.isPositionManagerActive(address(GIVER))` (revert `GiverInactiveOnSpoke()`).
  - Iterate `0 .. SPOKE.getReserveCount() - 1` matching `reserve.underlying == address(USDC)` -> set `immutable usdcReserveId` (revert `UsdcReserveNotFound()` if missing).
- **Config Setter Validation (`setConfig`):**
  - `windowStartSec < WEEK && windowEndSec < WEEK`
  - `targetHfAtClose >= 1.05e18 && targetHfAtClose <= 10e18`
  - `emergencyTriggerHf == 0 || (emergencyTriggerHf >= 1.02e18 && emergencyTriggerHf < targetHfAtClose)`
  - `cooldownSec >= 300` (minimum 5 min against non-borrower repeat pulls)
  - `maxPerTx >= MIN_REPAY` (`10e6`)
  - `(holidayStart == 0 && holidayEnd == 0) || (holidayEnd > holidayStart && holidayEnd > block.timestamp)`
- **Convenience & Safety Mutators:**
  - `disable()`: sets `configs[msg.sender].enabled = false`.
  - `skipNextWindow(uint40 untilTimestamp)`: sets `configs[msg.sender].skipUntil = untilTimestamp`.
  - `previewRepay(address borrower)`: exact read-only parity returning `(bool executable, uint8 reasonCode, uint256 neededUsdc, uint256 executableUsdc, uint256 currentHf, uint256 projectedHf)`.
  - Zero `receive()` / `fallback()` -> cannot accidentally trap ETH.

---

## 7. Security Threat Model, Attack Matrix & Formal Invariants

### 7.1 Threat & Mitigation Matrix

| # | Threat Vector | Severity | Mitigation Enforced in Design |
| :---: | :--- | :---: | :--- |
| **1** | **Cooldown griefing (1-wei call at window start blocks real repay)** | High | Caller cannot pass an amount (`executeRepay(borrower)` computes amount onchain); `< 10 USDC` non-full attempts revert cleanly (`DustRepay`) **without touching `lastExecutedAt`**; `msg.sender == borrower` bypasses cooldown. |
| **2** | **Malicious/compromised keeper drains wallet USDC** | Critical | Funds only flow `borrower -> Guard -> GIVER -> MAG7_SPOKE (onBehalfOf borrower)`. Zero admin keys, zero `feeRecipient`, zero arbitrary targets. |
| **3** | **B20 KYC / transfer policy breaks execution** | High | Contract interacts **exclusively** with `USDC` and `repayOnBehalfOf`. Stock collateral (`AAPLc`..`TSLAc`, `SPCXc`) never moves. |
| **4** | **Predatory borrower hit-list published on `/` (`Defect #5`)** | Medium | Radar displays anonymized bucket histogram only; single-wallet view requires connected wallet or direct address paste. |
| **5** | **Allowance / residual USDC trapped inside `ShadowGuard.sol`** | High | `forceApprove(GIVER, 0)` immediately post-call; `balBefore`/`leftover` sweep refunds rounding dust to `borrower`. |
| **6** | **User has multiple borrowed assets on `MAG7_SPOKE` skewing HF math** | Medium | Enforces `data.borrowCount == 1 && usdcDebt > 0`, guaranteeing linear USD-to-USDC HF reduction math. |
| **7** | **Public RPC rate-limiting crashes UI / keeper** | Medium | Dedicated RPC key behind Next.js Route Handlers + block-incremental JSON/SQLite cache (`60s` TTL). |
| **8** | **Wagmi `#5248` strips ERC-8021 Builder Code** | Medium | `withAttribution()` appends `ox/erc8021` `dataSuffix` explicitly on **every individual write call** + keeper tx. |
| **9** | **Stale or buggy Chainlink feed triggers false repay** | Medium | Trigger depends **only** on `SPOKE.getUserAccountData(borrower).healthFactor` + bounded `maxPerTx` + explicit `targetHfAtClose`. |
| **10** | **Unauthorized contract upgrade / backdoor** | Critical | `ShadowGuard.sol` is non-upgradeable, non-ownable (`0` owner privileges). |

### 7.2 Formal Invariants (50,000+ Fuzz Runs Required in Part 2)
- `INV-1`: For all action sequences, `usdc.balanceOf(address(guard))` changes by `0` across every transaction.
- `INV-2`: After every transaction, `usdc.allowance(address(guard), address(GIVER)) == 0`.
- `INV-3`: Only `borrower` can change any field of `configs[borrower]` except `lastExecutedAt`, and `lastExecutedAt` only changes when `actualRepaid > 0` and `(actualRepaid >= 10e6 || newDebt == 0)`.
- `INV-4`: Every successful `executeRepay(borrower)` leaves `newDebt < oldDebt` and `newHf >= oldHf`, and `actualRepaid <= min(maxPerTx, allowance, balance)`.

---

## 8. System Architecture, Incremental Indexer, Keeper & UI Spec

### 8.1 Full System Topology

```mermaid
flowchart LR
    User["Non-US User Browser"] -->|"HTTPS"| MW["Next.js Middleware (Geo-Gate 451)"]
    MW --> UI["Next.js App Router (/, /guard, /spreads, /security)"]
    UI -->|"Per-call ox/erc8021 writeContract"| Base["Base Mainnet (8453): MAG7_SPOKE, USDC, ShadowGuard"]
    UI -->|"GET JSON (cached 60s)"| API["Next.js Route Handlers (/api/radar, /api/position, /api/spreads)"]
    API <--> Cache["Disk Cache (.cache/indexer.json + spreads.db)"]
    Keeper["Node v22 Worker (Railway/Fly/VPS)"] -->|"Incremental Logs & staticCall sim"| RPC["Dedicated Base RPC (Alchemy/QuickNode)"]
    Keeper -->|"Hourly Spread Snapshot"| QuoteFeed["Public Offchain Equity Quote Feed"]
    Keeper -->|"Permissionless executeRepay + ERC-8021"| Base
    API -->|"Fallback Single-Address Read"| RPC
```

### 8.2 Target Workspace Structure (`d:\BaseStock`)

```text
d:\BaseStock/
├── SHADOWGUARD_MASTER_PLAN.md         # This specification & execution blueprint
├── foundry/                           # Executed via WSL2 Ubuntu (`base-forge`, `base-anvil`, `slither`)
│   ├── foundry.toml
│   ├── src/
│   │   └── ShadowGuard.sol
│   ├── script/
│   │   └── DeployShadowGuard.s.sol
│   └── test/
│       ├── unit/ShadowGuard.t.sol
│       ├── invariant/ShadowGuardInvariant.t.sol
│       └── fork/ShadowGuardCobaltFork.t.sol
├── scripts/                           # Pure Node.js v22 verification & gate scripts
│   ├── gate0-gaps.mjs                 # Historical Fri->Mon & holiday gap analysis
│   ├── gate1-spoke-probe.mjs          # Live MAG7_SPOKE reserves, Giver, Oracle, HF histogram
│   └── gate3-dex-b20.mjs              # Live ERC-8056 & B20 pool spread snapshot
├── worker/                            # Always-on Node v22 background service
│   ├── index.ts                       # Incremental block indexer + hourly gap logger + 60s keeper
│   └── cache.ts                       # Atomic file/SQLite checkpoint store
└── web/                               # Next.js 15 App Router + wagmi v2 + ox/erc8021 + Recharts
    ├── src/middleware.ts              # HTTP 451 Geo-blocker on /guard & mutating routes
    ├── src/lib/erc8021.ts             # Per-call Attribution.toDataSuffix helper
    ├── src/app/page.tsx               # / — Market Radar + Anonymized HF Histogram + Self-Lookup
    ├── src/app/guard/page.tsx         # /guard — 3-Step Setup + Merged Explainer + Run Now + Revoke
    ├── src/app/spreads/page.tsx       # /spreads — Gate 0 Gaps + Live Thanksgiving Spread Chart
    └── src/app/security/page.tsx      # /security — Audit Proofs, Invariants, §6.2 & Legal Notice
```

### 8.3 The 4 Minimal UI Routes (Exact Element Spec)

1. **`/` — Market Radar & Anonymized Risk Telemetry:**
   - **Top Strip:** Live `MAG7_SPOKE` active reserves, total collateral USD, total borrowed USDC, reserve borrow rate, and **`GIVER` active badge**.
   - **Live Chainlink & B20 Ticker Table:** `AAPLc`, `AMZNc`, `GOOGLc`, `METAc`, `MSFTc`, `NVDAc`, `TSLAc`, `SPCXc` filtered strictly against `MAG7_SPOKE` listed reserves (ignoring unminted Coinbase API items), showing latest oracle price, `updatedAt` staleness timer, and `ERC-8056` `uiMultiplier()` / pending `effectiveAt()` corporate action tag.
   - **Anonymized HF Histogram (`Recharts`):** Five health buckets (`<1.05`, `1.05–1.15`, `1.15–1.30`, `1.30–1.50`, `>1.50`) — **never prints sorted third-party addresses**.
   - **Private Position Lookup:** Auto-reads connected wallet or inspects a single user-pasted address.
2. **`/guard` — Configure, Simulate & Execute Guardrail:**
   - **Coverage Capacity Honesty Card:** Shows `min(Wallet USDC, Guard Allowance, maxPerTx)` vs estimated shortfall to `targetHfAtClose`. Prominently alerts if USDC = `\$0`.
   - **3-Step Guided Onboarding:** Step 1 `MAG7_SPOKE.setUserPositionManager(GIVER, true)` -> Step 2 `USDC.approve(ShadowGuard, boundedCap)` -> Step 3 `ShadowGuard.setConfig(...)` (with preset buttons: *Standard Weekend `Fri 18:00 -> Mon 01:30 UTC`* and *Thanksgiving `Nov 25 20:30 -> Nov 30 01:30 UTC`*). Every write button injects `ox/erc8021` `dataSuffix`.
   - **Unified Decision Explainer + Close Dry-Run Report:** Deterministic readout built directly from `previewRepay(borrower)` showing exact block conditions (`Why guard WILL / WILL NOT fire right now`), expected `neededUsdc`, effective `executableUsdc` after caps, projected HF, plus 1-click **Copy Markdown Dry-Run Report** (zero PNG export overhead).
   - **Action Bar:** **"Run Guard Now (Permissionless)"** CTA + **`1`-Click Full Revoke** button (chains or sequences `disable()`, `USDC.approve(Guard, 0)`, and `setUserPositionManager(GIVER, false)`).
3. **`/spreads` — Empirical Gap & Holiday Spread Log:**
   - **Gate 0 Empirical Matrix:** Distribution of MAG7 2-day & 3-day holiday gaps vs liquidation thresholds ($g > 1 - \frac{1}{\text{HF}}$).
   - **Live Thanksgiving & Off-Hour Tracker:** Time-series comparing frozen onchain `MAG7_SPOKE_ORACLE` vs live off-hours equity quote & B20 DEX pool spot price.
4. **`/security` — Verification, Invariants & Disclosures:**
   - Verified BaseScan links, `Slither` findings summary, peer reviewer attestation commit hash, live onchain `INV-1..INV-4` balance/allowance check (`balance == 0`, `GIVER allowance == 0`), **§6.2 `PositionLayer` disclosure table**, and non-legal-advice geo notice.

---

## 9. Geo-Blocking, Legal Hygiene & Privacy Controls

- **Middleware Enforcement (`web/src/middleware.ts`):** Applies to `/guard` and `/api/keeper/*` / `/api/simulate/*`:
  - Reads IP geo header (`x-vercel-ip-country` / `cf-ipcountry`).
  - Rejects `US` + `OFAC` sanctioned ISO codes (`CU`, `IR`, `KP`, `SY`, plus Crimea/regions if provided by CDN header) + **any additional restricted codes verified in Gate 4 from Coinbase ADGM / Aave Equities Hub terms** with HTTP `451 Unavailable For Legal Reasons`.
  - Read-only telemetry (`/`, `/spreads`, `/security`) remains publicly viewable globally with explicit non-solicitation / educational disclaimers matching Base's footer rules.

---

## 10. Deep Execution Playbook — Part 1: Empirical & Protocol Gates (`Nov 12 – Nov 13`, ~2 Days)

> **STOP RULE:** Zero product application or `ShadowGuard.sol` code is written during Part 1. Every gate writes empirical findings into `d:\BaseStock` scripts/logs.

### Step 1.1 — Gate 0: Historical Gap Distribution Script (`Node v22`, ~3 Hours)
- **Script:** `scripts/gate0-gaps.mjs` (zero external dependencies beyond `node v22` `fetch`).
- **Methodology:**
  1. Fetch 5 years (`~1,250` trading days) of daily OHLCV for `AAPL`, `AMZN`, `GOOGL`, `META`, `MSFT`, `NVDA`, `TSLA`.
  2. Partition return intervals strictly into:
     - **Weekend Gaps (`Fri Close -> Mon Open`)** (`~260` observations per ticker)
     - **3-Day+ Holiday Closures (`Pre-Holiday Close -> Post-Holiday Open`, including past Thanksgivings)**
     - **Earnings / Overnight 1-Day Gaps** (for comparison against active-hour guardrails)
  3. Output `p95`, `p99`, `max`, and exact exceedance counts for drops $> 5\%$, $> 9.09\%$ (`HF 1.1`), $> 13.04\%$ (`HF 1.15`), $> 16.67\%$ (`HF 1.20`), and $> 23.08\%$ (`HF 1.30`).
- **Pass Criteria:** Clean CSV/JSON dataset saved; messaging strategy locked with Gate 1 results.

### Step 1.2 — Gate 1: Live `MAG7_SPOKE` Mainnet Probe (`Node v22 + viem`, ~3 Hours)
- **Script:** `scripts/gate1-spoke-probe.mjs` using a dedicated Base RPC URL (Alchemy/QuickNode free tier).
- **Onchain Checks Verified:**
  1. `MAG7_SPOKE.getReserveCount()`, iterate reserves `0..N-1` printing `{ reserveId, symbol, underlying, decimals, collateralFactor, paused, frozen, borrowable }`.
  2. Assert `MAG7_SPOKE.isPositionManagerActive(0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08)` returns **`true`**.
  3. Query `MAG7_SPOKE.ORACLE()` + each feed's `latestRoundData()` (`updatedAt`, `answer`, `decimals`) and record Friday/active update behavior.
  4. Scan `Supply` / `Borrow` / `LiquidationCall` events from deployment block (`chunked getLogs`) -> compute live unique borrower count + **anonymized HF bucket histogram** + total TVL & debt.
- **Pivot Trigger:** If `isPositionManagerActive(GIVER) == false` OR live USDC/borrow reserves are paused/unused -> evaluate **Gate 4 Morpho Blue fallback** immediately before Nov 13 ends!

### Step 1.3 — Gate 2: WSL2 Ubuntu + Base Foundry + Cobalt Fork Repay (`~6 Hours`)
- **Environment Setup (WSL2 Ubuntu):**
  1. Ensure WSL2 Ubuntu is available; install Base's custom Foundry toolchain (`base-forge`, `base-anvil`, `base-cast`) and `slither-analyzer`.
  2. Fork Base Mainnet locally via `base-anvil --fork-url $BASE_RPC_URL --hardfork base:Cobalt`.
- **Live Proxy Smoke Test (`forge script` / `cast`):**
  1. Impersonate or fund a forked address with `AAPLc` (from a live holder or storage slot) + `USDC`.
  2. Supply `AAPLc`, borrow `USDC` on real forked `MAG7_SPOKE`.
  3. Call `MAG7_SPOKE.setUserPositionManager(GIVER_POSITION_MANAGER, true)`.
  4. Execute `GIVER_POSITION_MANAGER.repayOnBehalfOf(MAG7_SPOKE, usdcReserveId, partialAmount, user)` via a minimal mock contract caller.
  5. Assert debt decreases, `healthFactor` increases cleanly, and `gasUsed` fits expectations.

### Step 1.4 — Gate 3: B20 DEX Liquidity & `ERC-8056` Check (`~2 Hours`)
- **Script:** `scripts/gate3-dex-b20.mjs`
- **Checks:** Query `uiMultiplier()`, `newUIMultiplier()`, `effectiveAt()`, `isAuthorized(testAddr)` on `AAPLc`/`TSLAc`/`NVDAc` contracts; query top Base DEX pools/quoters (`Aerodrome`, `Uniswap v3`, aggregator quote) for B20 pair depth & live spreads.

### Step 1.5 — Gate 4: Morpho Fallback Audit, Legal List & Urgent Mentor Ask (`Before Nov 13 Cutoff`)
- **Checklist:**
  1. Check Coinbase / Morpho Base markets (`B20` LLTV `62.5%` / active TVL) and document fallback parity plan if Aave fails Gate 1/2.
  2. Verify Coinbase ADGM & Aave Equities Hub terms to populate the exact `RESTRICTED_COUNTRIES` set alongside `US` + `OFAC`.
  3. Post concise mentor message in Base StocksMaxxing brainstorm channel **before Nov 13 ends**:
     > *"We verified Aave V4 `MAG7_SPOKE` + `GIVER_POSITION_MANAGER` for a non-custodial USDC debt guardrail with deterministic onchain bounds, live HF telemetry, and an offchain execution/dry-run explainer. Quick track question before we freeze: should this submit under **Track 2 (Agentic Stock Finance)** or **Track 3 (Programmable Stock Markets)** based on your rubric?"*
  4. **Publish BiP Post #1 (Nov 13):** Gate 0 empirical MAG7 holiday/weekend gap numbers + Gate 1 live `MAG7_SPOKE` health histogram.

---

## 11. Deep Execution Playbook — Part 2: Non-Custodial Contract Core & Audit Gate (`Nov 14 – Nov 19`, 5–6 Days)

> **HARD SECURITY GATE:** No mainnet deployment is allowed without clean `base-forge` + `50k` invariant runs + `Slither` (`0` High/Medium) + **written peer human Solidity review sign-off**.

### Days 1–2 (`Nov 14 – Nov 15`): Implement `ShadowGuard.sol`
- Initialize `foundry/` with OpenZeppelin (`SafeERC20`, `ReentrancyGuard`, `Math`) pinned deterministically.
- Implement `ShadowGuard.sol`:
  - Dynamic constructor check (`GIVER` active + `usdcReserveId` lookup).
  - Exact 3-slot `GuardConfig` packing (`MONDAY_OFFSET = 3 days`).
  - Strict validation in `setConfig(...)`, `disable()`, `skipNextWindow(...)`.
  - Pure `USDC` settlement via `GIVER.repayOnBehalfOf(...)` with CEI ordering, `leftover` refund, `forceApprove(GIVER, 0)`, and deterministic `previewRepay(...)`.
- Confirm clean bytecode compilation under `base-forge build` and save gas snapshot.

### Days 3–4 (`Nov 16 – Nov 17`): Unit, Invariant & Cobalt Fork Test Suites
- **`unit/ShadowGuard.t.sol` (`30+` deterministic tests):**
  - Weekly window normal range vs midnight/weekend wrap (`Fri 18:00 -> Mon 01:30 UTC` tested across concrete 2026 timestamps like `2026-11-13 18:00 UTC`).
  - One-shot `holidayStart` / `holidayEnd` activation, automatic expiration, interaction with `skipUntil`.
  - `emergencyTriggerHf == 0` disabled vs active breach toward `targetHfAtClose`.
  - Anti-griefing: third-party `< 10 USDC` when `debt > 10 USDC` -> `DustRepay` revert + `lastExecutedAt` unchanged; `< 10 USDC` when clearing `100%` of debt -> succeeds!
  - Cooldown: non-borrower blocked inside `cooldownSec`; `msg.sender == borrower` bypasses cooldown.
  - `borrowCount == 0` (`NoDebt`), `borrowCount > 1` (`MultiDebtUnsupported`), `paused` (`ReservePaused`), `frozen` (succeeds!).
  - Excess rounding/donation balance inside `ShadowGuard`: pre-existing stray USDC untouched, call-specific residual swept back to borrower.
- **`invariant/ShadowGuardInvariant.t.sol` (`>= 50,000` calls):**
  - Multi-actor handlers (`Borrower`, `Attacker`, `Keeper`, `TimeWarper`, `RateAccruer`) proving `INV-1..INV-4` never break.
- **`fork/ShadowGuardCobaltFork.t.sol` (`base-forge --fork-url ... --hardfork base:Cobalt`):**
  - Real `MAG7_SPOKE` + real `GIVER` + real `USDC` + real `AAPLc` (`ERC-8056` active precompile environment) proving end-to-end repay raises HF to `>= targetHfAtClose`.

### Days 5–6 (`Nov 18 – Nov 19`): Static Analysis & Human Peer Review Gate
- Run `slither .` inside WSL2; triage or fix every informational/medium/high alert until `0` open High/Medium issues remain.
- Lock candidate commit SHA + generate a clean 1-page audit packet (`~220 LOC` `ShadowGuard.sol`, invariants, fork test output).
- Hand off to **independent human Solidity reviewer** (security peer / Base mentor network); fix any edge feedback, re-run full test suite + Slither, and freeze contract commit hash.
- **Publish BiP Post #2 (Nov 19):** `ShadowGuard.sol` immutable boundary architecture + 50k invariant & Cobalt fork demo clip.

---

## 12. Deep Execution Playbook — Part 3: Indexer, Always-On Keeper & 4-Screen App (`Nov 20 – Nov 26`, 6–7 Days)

> **CRITICAL TIMING:** Deploy the Gap Collector by **Nov 24–25** so it records the entire **Thanksgiving (`Nov 25 close -> Nov 26 closed -> Nov 27 18:00 UTC close`)** window live on production RPC!

### Days 1–2 (`Nov 20 – Nov 21`): Next.js Scaffold, Incremental Indexer & Geo-Gate
- Initialize `web/` (`Next.js 15`, TypeScript, Tailwind CSS, `wagmi` v2, `viem` v2, `ox`, `recharts`).
- Implement `worker/cache.ts` + incremental RPC indexer:
  - Resumes cleanly from `lastIndexedBlock`, stores anonymized HF histogram + reserve summary + `GuardConfigured`/`RepayExecuted` events in `.cache/indexer.json`.
  - Expose Route Handlers (`/api/radar`, `/api/position/[address]`, `/api/spreads`, `/api/status`) with HTTP caching headers (`s-maxage=60, stale-while-revalidate=120`) — client **never** makes raw `getLogs` requests.
- Implement `web/src/middleware.ts` (`451` geo-gate using verified Gate 4 restricted ISO set + `US` + `OFAC`), verified via header spoofing tests.

### Days 3–4 (`Nov 22 – Nov 23`): Radar (`/`), Spreads (`/spreads`), Security (`/security`) + Live Gap Collector
- Build **`/`**: Reserve metrics, B20 ticker catalog dynamically filtered against onchain `MAG7_SPOKE` reserves + Chainlink `updatedAt` + `ERC-8056` `uiMultiplier()`, Recharts anonymized HF Histogram, and Private Self-Lookup input.
- Build **`/spreads`** + deploy **Gap Collector** (`worker/`) to Railway/Fly/VPS before Nov 24 so live hourly offchain equity vs onchain oracle snapshots accumulate leading into Thanksgiving!
- Build **`/security`**: Verification dashboard, static invariant checks (`usdc.balanceOf == 0`, `allowance == 0`), `Slither`/reviewer digest, §6.2 disclosure notice, legal/privacy caveats.

### Days 5–6 (`Nov 24 – Nov 25`): Guard Console (`/guard`) + Continuous Keeper + `ERC-8021` Wiring
- Build `web/src/lib/erc8021.ts` wrapping `ox/erc8021` `Attribution.toDataSuffix` passed explicitly to **every** `useWriteContract` call.
- Build **`/guard`**:
  - `$0 USDC` coverage honesty warning card.
  - 3-Step Setup Wizard (`1. GIVER -> 2. USDC Approval -> 3. Guard Config` with Weekend & Thanksgiving presets).
  - Unified **Decision Explainer + Merged Close Dry-Run Report** powered directly by `ShadowGuard.previewRepay(borrower)` + 1-click Copy Report.
  - **"Run Guard Now (Permissionless)"** execute button + **1-Click Full Revoke** flow.
- Start **Node `v22` Keeper Loop** (`worker/index.ts`) testing against local `base-anvil` fork (`60s` window polling, `staticCall` pre-check, priority fee ceiling, `ERC-8021` tx suffix).

### Day 7 (`Nov 26` — US Thanksgiving Day, Stock Markets Closed All Day):
- Keep production Gap Collector running continuously capturing live Nov 25 close -> Nov 26 closed divergence data.
- Perform polish only (copy clarity, responsive layout tweaks, zero schema/contract changes).

---

## 13. Deep Execution Playbook — Part 4: Mainnet Proof, QA, Freeze & Submission (`Nov 27 – Dec 3`, Buffer `Dec 4–5`)

| Date | Deliverable | Pass / Verification Standard |
| :--- | :--- | :--- |
| **Nov 27** *(Early Close `18:00 UTC`)* | **Publish BiP Post #3 (Thanksgiving Spread Brief)** + **Deploy `ShadowGuard.sol` to Base Mainnet (`8453`)**. | Verified contract on BaseScan matching exact audited commit SHA; constructor `usdcReserveId` & `isPositionManagerActive(GIVER)` confirmed. |
| **Nov 28–30** | **Execute Real Base Mainnet Micro-Position Proof** + **Non-US External User Testing (3–5 Testers)**. | Public tx hashes on BaseScan showing: `(1)` `GIVER` authorization, `(2)` USDC bounded approve, `(3)` `setConfig`, `(4)` automated keeper `executeRepay` lifting HF, `(5)` `1`-click revoke. Verify **all** tx hashes pass Coinbase `builder-code-checker` (`ERC-8021`). Merge UX bugfixes from testers. |
| **Dec 1 (`23:59 UTC`)** | **HARD FEATURE FREEZE.** | Zero new features added after midnight UTC. Run full `tsc --noEmit`, `npm run build`, `base-forge test`, and **Playwright** responsive & error-state E2E suite (`1440px` desktop, `390px` mobile, `$0 USDC` banner, geo `451` enforcement). |
| **Dec 2–3** | **90s Video + Documentation + Final Submission (Dec 3 target).** | **Video Script (90s):** `0–45s` live Base Mainnet config, real keeper repay tx on BaseScan + `ERC-8021` verification, and real Nov 26–27 Thanksgiving spread chart; `45–90s` explicitly labeled **`[Base Cobalt Mainnet-Fork Simulation]`** demonstrating a weekend equity drop triggering automatic defensive repay. Final README includes §6.2 `PositionLayer` disclosure table + all live links. **Submit Dec 3** (leaving **Dec 4–5** untouched for emergency recovery). |

---

## 14. Daily Contingency, Cut-List & Go/No-Go Matrix

| Scenario Trigger | Immediate Recovery Action |
| :--- | :--- |
| **Gate 0/1 finds low weekend gap exposure (`>15%` gaps rare & live `HF > 1.35`)** | Keep exact same clean contract & stack; reframe headline around **Holiday Closures (`Thanksgiving`), Earnings Gap Guards (`TSLA`/`NVDA`/`SPCXc`), & Active Capital Efficiency**. |
| **Gate 1/2 fails on `GIVER` / `MAG7_SPOKE` (`GIVER` inactive or `repayOnBehalfOf` reverts)** | Pivot Day 2 (`Nov 13`) to Morpho Blue B20 markets verified in Gate 4 (`supplyCollateral` / `repay` direct contract mechanics). |
| **Human review reveals contract delay past `Nov 19`** | Cut `/spreads` interactive chart polish & Markdown copy variations immediately; keep `/`, `/guard`, `/security`, Gap CSV download, and **never** skip human review before mainnet deploy. |
| **Approaching Dec 1 freeze with keeper hosting issue** | Keep worker local/VPS fallback ready AND highlight permissionless **"Run Guard Now"** UI execution while repairing worker hosting before Dec 3. |

---

## 15. New Chat Bootstrap Protocol & Final Submission Sign-Off Checklist

### 15.1 Copy-Paste Prompt When Starting a Fresh Chat
Use this exact prompt in a brand-new conversation inside `d:\BaseStock` so the agent starts Part 1 with zero context loss and zero hallucinated shortcuts:

```text
Read `d:\BaseStock\SHADOWGUARD_MASTER_PLAN.md` completely before planning or writing any code.
Follow every rule in that document strictly:
1. Respect the STOP RULE: execute Part 1 (Gate 0 + Gate 1 -> Gate 2 -> Gate 3 -> Gate 4) before writing any `ShadowGuard.sol` or frontend product code.
2. Keep local environment facts in mind (`node v22.14.0` installed on Windows; `base-forge`/`base-anvil`/`slither` run inside WSL2 Ubuntu; no Python needed).
3. Enforce the 3-tier verification ledger and never emit hardcoded/invented addresses, phantom struct fields, public sorted victim tables, or Wagmi createConfig-only ERC-8021 suffixes.

Start with Part 1 Gate 0 (`scripts/gate0-gaps.mjs`) and Gate 1 (`scripts/gate1-spoke-probe.mjs`) now.
```

### 15.2 Pre-Submission Sign-Off Gate (`Before Dec 3 Target / Dec 5 23:59 UTC Hard Cutoff`)
- [ ] **Builder Code (`ERC-8021`)** registered on `base.dev`, passed per-call via `ox/erc8021` `Attribution.toDataSuffix`, and confirmed on Coinbase `builder-code-checker`.
- [ ] **GitHub Public Repo** clean with verified BaseScan `ShadowGuard.sol` address, `Slither` log, human reviewer sign-off note, `base-forge` + `50k` invariant test output, and Playwright E2E log.
- [ ] **`§6.2` Prior-Work Disclosure** included in `README.md`, `/security`, and Submission Form linking [`sharath2525/PositionLayer`](https://github.com/sharath2525/PositionLayer) vs 100% net-new Base codebase.
- [ ] **`§6.6` / `§6.7` / `FAQ` Legal Compliance** verified (`451` geo-block live on `/guard` & mutating endpoints for `US` + `OFAC` + Gate-4 jurisdictions; zero US stock trading; explicit non-endorsement & no-voting-rights disclaimers).
- [ ] **Build-in-Public X Thread & 90s Loom Demo Video** posted publicly tagging `@buildonbase` (first `45s` live Base Mainnet proof + Thanksgiving spread telemetry; second `45s` clearly labeled `[Base Cobalt Mainnet-Fork Simulation]`).
- [ ] **Official Submission Form** submitted with Project ID, Builder Code, live URL, GitHub repo, X/video link, BiP posts, traction metrics, and locked Track (`2` or `3` + aligned Partners).

