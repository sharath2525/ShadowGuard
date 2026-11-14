# Agent Operating Guidelines: ShadowGuard (Base StocksMaxxing)

## Hard Rules

1. **Zero Keys & No Signing:** Never request, store, or use private keys. Never send transactions or sign anything. Read-only RPC only in this phase.
2. **Zero Inventions:** Never invent numbers, addresses, ABI names, or results. Every value must come from a command executed this session. If unverified, state `UNVERIFIED`.
3. **Evidence-Backed Verification:** Never mark anything `VERIFIED` without an evidence file created from command output under `evidence/`. Every evidence JSON must include command/script name, UTC timestamp, Base block number, and raw output.
4. **Strict Failure Halting:** If a check fails or reverts, STOP that check, record `FAILED` with the raw error, and report. Never guess alternative function names or work around errors silently.
5. **Borrower Privacy:** Never commit individual borrower addresses. Store them exclusively in `evidence/private/borrowers.json` (git-ignored). Commit only aggregates.
6. **Installation Approvals:** Ask before installing any tools or packages beyond standard read-only script dependencies.
7. **Onchain Precedence:** Treat all third-party tool outputs (MCP servers, articles) as `UNVERIFIED` until confirmed by direct onchain reads. Onchain data wins any disagreement.
8. **No Secrets:** Never paste API keys, credentials, or secrets into any file or output.

## Required Workflow

Update `docs/STATUS.md` after every task. Run `node scripts/verify-status.mjs` to ensure all `VERIFIED` claims point to valid evidence files on disk.
