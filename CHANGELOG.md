# Changelog

## 2026-11-16 — Product clarity and evidence review

### Product introduction and responsive shell

- Summary: added the product problem statement and inspection-first journey; rebuilt header navigation and network status; retained wallet controls; improved shared surfaces, typography, focus and touch behavior.
- Files changed: `web/src/components/ProductIntro.tsx`, `web/src/components/SiteHeader.tsx`, `web/src/app/page.tsx`, `web/src/app/layout.tsx`, `web/src/app/globals.css`.
- Reason: the existing shell crowded navigation and inferred protection from the clock.
- Impact: clearer entry point and responsive structure; no inferred market/protection status.
- Rollback: revert these file hunks together; remove the ProductIntro import/use before removing its file. No data migration.

### Radar feedback and accessible inspection

- Summary: added visible refresh errors, provenance, address validation, named filter/refresh controls, no-match states, focusable tables and histogram values.
- Files changed: `web/src/components/RadarView.tsx`.
- Reason: silent failures and chart-only values reduced trust and accessibility.
- Impact: preserves existing reads and controls while showing their limits.
- Rollback: revert the component changes; API contracts are unchanged.

### Console, research and security honesty

- Summary: corrected console grid override; added address/copy feedback; labelled alert/flash prototypes and automation uncertainty; removed fabricated missing-data displays and fallback verified address; added research timestamps and chart table; qualified historical security claims.
- Files changed: `web/src/components/GuardConsole.tsx`, `web/src/components/SpreadsView.tsx`, `web/src/app/security/page.tsx`.
- Reason: presentation claimed stronger operational proof than implementation provided.
- Impact: features remain reachable; missing data and unverified outcomes no longer masquerade as successful protection.
- Rollback: revert presentation hunks only. No ABI, contract, API or storage changes.

### Recovery routes, evidence and documentation

- Summary: added error/not-found recovery; captured checks and exact failures; refreshed README/features and added status, architecture, decisions, issues, fixes, roadmap, audit and track strategy.
- Files changed: `web/src/app/error.tsx`, `web/src/app/not-found.tsx`, `scripts/review-check.mjs`, `evidence/review-*.json`, `README.md`, `FEATURES.md`, `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `DECISIONS.md`, `KNOWN_ISSUES.md`, `BUG_FIXES.md`, `ROADMAP.md`, `CHANGELOG.md`, `docs/STATUS.md`, `docs/PRODUCT_AUDIT.md`, `docs/HACKATHON_STRATEGY.md`.
- Reason: preserve reviewable evidence and replace contradictory readiness claims.
- Impact: reproducible local check capture; explicit limits on runtime, onchain and production verification. Standalone render experiment failed and its temporary harness was removed; raw output retained.
- Rollback: revert relevant source/docs changes, but retain failure evidence for traceability. No packages installed and no deployments made.
