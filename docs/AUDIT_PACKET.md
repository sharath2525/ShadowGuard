# ShadowGuard.sol — Independent Human Peer Review Packet

> **Target Chain:** Base Mainnet (`8453`)  
> **Solidity Compiler:** `0.8.28` (`optimizer = true`, `runs = 200`, `base:Cobalt` EVM)  
> **Contract:** [`foundry/src/ShadowGuard.sol`](../foundry/src/ShadowGuard.sol) (non-upgradeable, zero-owner, zero-fee; 493 total lines incl. interfaces/comments)  
> **Status:** Automated Part 2 Gates **PASSED** (`37/37` Foundry tests, `150,000` invariant calls, `Slither` `0` open High/Medium). Pending **External Human Solidity Reviewer Sign-Off** before Base Mainnet deploy.

---

## 1. Security Properties & Non-Custodial Guarantees

1. **Zero Custody (`INV-1`):** `ShadowGuard` holds **0 USDC** and **0 B20 stock tokens** between transactions. Any rounding/clamp surplus from `GIVER_POSITION_MANAGER.repayOnBehalfOf` is swept back to `borrower` using `balAfter - balBefore`, preserving any stray pre-existing donations.
2. **Zero Residual Approval (`INV-2`):** `USDC.forceApprove(GIVER, amount)` is immediately reset to `USDC.forceApprove(GIVER, 0)` in the same transaction.
3. **Immutable Authorization (`INV-3`):** Only `msg.sender` can mutate `configs[msg.sender]`, except `lastExecutedAt` which is only mutated on a valid `executeRepay` (`actualRepaid >= 10e6 || remainingDebt == 0`) under CEI ordering **before** external calls.
4. **Strict Execution Caps (`INV-4`):** Repay amount is strictly `min(neededUsdc, maxPerTx, balance, allowance, usdcDebt)`, executed only when `borrowCount == 1 && usdcDebt > 0`, `!paused`, and either scheduled close/holiday window or `emergencyTriggerHf` breach holds.
5. **No Admin / No ETH Trap:** Zero `Ownable`, zero `upgradeable` proxy, zero `feeRecipient`, zero `receive()`/`fallback()`.

---

## 2. Verified Protocol Dependencies (Base `8453`)

- `MAG7_SPOKE`: `0x17905Db0e4A3514467539956c084180616AE7B8D` (Impl: `0x81a73c282faa932de3b2541cee19549f4bf13b19`)
- `GIVER_POSITION_MANAGER`: `0x9E81c2fDE4E34CAB3AB1667ca3c932dBAED95F08`
- `USDC`: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (`reserveId = 7`, `6` decimals)

---

## 3. Automated Verification Results

| Suite / Tool | Scope | Result | Notes / Metrics |
| :--- | :--- | :---: | :--- |
| **Unit Suite** (`foundry/test/unit/ShadowGuard.t.sol`) | Constructor, `setConfig` bounds, `MONDAY_OFFSET = 3 days` 2026 UTC timestamps, Thanksgiving window, clamps, dust/anti-griefing, cooldown bypass, stray sweep, `previewRepay` codes `0..9` | **`32 / 32 PASS`** | Gas snapshot saved in `foundry/.gas-snapshot` |
| **Invariant Fuzzing** (`foundry/test/invariant/ShadowGuardInvariant.t.sol`) | `INV-1..INV-4` across random `Borrower`, `Keeper`, `Attacker`, `Donor`, `TimeWarp` sequences | **`3 / 3 PASS`** | `500` runs × `100` depth = **`50,000` calls per invariant** (`150,000` total calls, `0` reverts) |
| **Base Cobalt Fork** (`foundry/test/fork/ShadowGuardCobaltFork.t.sol` + `Gate2GiverSmoke.t.sol`) | Live forked `MAG7_SPOKE`, `AAPLc` collateral, `GIVER.repayOnBehalfOf`, 1-click revoke | **`2 / 2 PASS`** | Before HF `1.2642` -> Repaid `281.897676 USDC` -> After HF `1.45000000015` (target `1.450`), `0` residual USDC/allowance |
| **Static Analysis (`Slither 0.11.6`)** (`docs/slither-report.txt`) | 64 High/Medium detectors across `ShadowGuard.sol` + OpenZeppelin deps | **`0 Open High/Medium`** | Full checklist + suppressed false positives preserved in `docs/slither-report.txt` |

### Slither Triage Summary (`docs/slither-report.txt`)
- **`arbitrary-send-erc20` (`ShadowGuard.sol#L314`):** Intentional pull from `borrower` strictly into `GIVER.repayOnBehalfOf(..., borrower)` with surplus refunded to `borrower`; requires borrower `setConfig`, `USDC.approve`, and `MAG7_SPOKE.setUserPositionManager(GIVER, true)`.
- **`weak-prng` (`ShadowGuard.sol#L493`):** `(ts + MONDAY_OFFSET) % WEEK` is deterministic UTC calendar arithmetic (`0..604799`), not randomness.
- **`reentrancy-balance` & `unused-return` (`ShadowGuard.sol#L319`):** `executeRepay` carries `nonReentrant` and commits `lastExecutedAt` under CEI prior to external calls; `sharesRepaid` intentionally unused because `assetsRepaid` governs USDC debt/refunds.
- **`incorrect-equality` (`ShadowGuard.sol#L292-L330`, `L433`):** Exact `uint8` reason-code dispatch and `== 0` defensive guardrails.

Full logs archived in `docs/forge-test-report.txt` and `docs/slither-report.txt`.

---

## 4. Human Reviewer Sign-Off

- **Reviewer:** `[Pending External Human Solidity Reviewer — Hard Gate Before Base Mainnet Deploy]`
- **Reviewed Commit SHA:** `[Pending Freeze]`
- **Findings / Resolution:** `[Pending]`

