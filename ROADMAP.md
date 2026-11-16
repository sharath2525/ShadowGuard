# Prioritized improvement roadmap

## HIGH — make the demo trustworthy

1. Resolve build-output permissions and local server binding; perform a fresh production build and browser review. Acceptance: captured successful output and screenshots at mobile, tablet, laptop, and wide desktop widths; keyboard paths usable without overflow.
2. Restore direct read-only Base access and refresh relevant protocol evidence. Acceptance: command, UTC timestamp, actual block, and raw output for each claim; no private borrower lists in public artifacts.
3. Reconcile historical Foundry/Slither reports, contract behavior, and public copy. Acceptance: reproducible current test results and human review status; no assertions that static analysis constitutes an audit.
4. Build a concise evidence-backed demo: problem → position inspection → repayment preview and reason → limits/permissions → evidence. Use a non-identifying fixture or owner-approved account and clearly label any hypothetical scenario.
5. Confirm entry eligibility, track, prior-work boundaries, and current submission requirements. Record a demo and prepare the public post/form for the user to submit. Do not submit automatically.

## MEDIUM — production reliability

1. Introduce explicit per-field failure and timestamp metadata without silently replacing failed RPC reads with zero. Design and review the API contract before implementation.
2. Review transaction receipt handling, account alignment, numeric validation, and concurrent request behavior. Keep signing outside the current phase.
3. Design authenticated, durable notification preferences; protect contact/webhook data; connect and test delivery before describing alerts as operational.
4. Validate keeper registration, scheduler semantics, calendar handling, budgets, observability, and restart recovery before any automation claim.
5. Measure cold/warm route latency, bundle sizes, and cache hit behavior. Consider lazy-loading charts and narrowing wallet-provider scope only after measurement.

## LOW — maintainability and presentation

1. Extract repeated field, notice, and panel styles into shared components after behavior tests exist.
2. Improve advanced setting descriptions, add contextual glossary text, and create a public aggregate evidence viewer.
3. Refresh screenshot assets and submission copy after browser QA; remove superseded historical claims from remaining legacy planning files.

No deadline, adoption forecast, monetary saving, or probability of winning is inferred by this roadmap.
