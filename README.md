# ShadowGuard

**Markets close. Your debt stays open.**

ShadowGuard is experimental risk tooling for tokenized-stock borrowers on Base. It combines aggregate market research, read-only position inspection, and a configurable USDC repayment guardrail. Recommended Stocksmaxxing track: **Programmable Stock Markets**. Actual contest registration is UNVERIFIED.

## Current state

The frontend includes market radar, guard configuration/preview, gap research, and security/disclosure views. Core guard, keeper, and adapter source exists. Source availability is not evidence of live deployment, successful automation, independent audit, or production readiness.

The current review improves the product journey, responsive shell, feedback, accessible data presentation, and evidence labels. Web and worker TypeScript checks passed. Production build, preview, and live RPC checks failed in this environment; exact results are in [PROJECT_STATUS.md](PROJECT_STATUS.md) and [evidence](evidence/).

Historical report claims must not be presented as fresh verification. The saved Foundry report ends with 37 passing tests; the saved Slither report reports 23 results. Tests and findings have not been independently revalidated in this task.

## Product journey

- **Market radar:** inspect reserve data and aggregate health factors; see the source/block/time and privately look up a position without connecting a wallet.
- **Guard console:** inspect coverage and preview reasons; review permissions, caps, presets, and existing management controls. Signing is outside the authorized phase.
- **Gap research:** compare historical opening gaps and recorded spreads, with unavailable states for missing data and accessible table alternatives.
- **Security & evidence:** distinguish design intentions, configured addresses, historical reports, and unverified deployment status.

Alert preferences are a temporary server-memory prototype with no delivery integration. Flash-unwind estimates use fixed assumptions and are not executable quotes. These limitations are visible in the UI.

## Local workflow

Dependencies already present in this workspace were used; no packages were installed. Follow AGENTS.md before installing anything.

From the repository root:

    node scripts/review-check.mjs web-types
    node scripts/review-check.mjs worker-types
    node scripts/verify-status.mjs

From web/ on a host permitting a local listener:

    npm run dev

Production build command:

    node scripts/review-check.mjs build

Checks write command, UTC time, raw output, and Base block status to evidence/. A null block is explicitly UNVERIFIED. Stop failed checks and record the failure; do not substitute data or alternative contract signatures.

Do not run the keeper in this phase: existing worker source contains a conditional signing path. Do not request, store, or use private keys. No transactions or signing are authorized. Borrower addresses belong only in the ignored evidence/private/borrowers.json file.

## Documentation

- [Features](FEATURES.md), [architecture](ARCHITECTURE.md), [decisions](DECISIONS.md)
- [Audit and editorial judge review](docs/PRODUCT_AUDIT.md)
- [Track recommendation and demo strategy](docs/HACKATHON_STRATEGY.md)
- [Prioritized roadmap](ROADMAP.md), [known issues](KNOWN_ISSUES.md)
- [Change log](CHANGELOG.md), [bug fixes](BUG_FIXES.md)
- [Current status](PROJECT_STATUS.md), [historical claim matrix](docs/STATUS.md)
- [Prior-work declaration](docs/REUSE-DISCLOSURE.md)

The master plan and older audit documents are historical planning/reference material, not current verification. This README and the current review supersede their readiness claims.

ShadowGuard is independent experimental software. It does not guarantee protection from liquidation. No affiliation or endorsement by Base, Coinbase, Aave, or stock issuers is claimed.
