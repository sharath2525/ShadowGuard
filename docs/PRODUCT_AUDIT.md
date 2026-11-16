# Product and engineering audit — 2026-11-16

## Scope and confidence

Reviewed first-party frontend routes/components, data adapters, API routes, worker execution boundaries, core repayment flow, documentation, historical test report endings, and evidence validator behavior. This is a product/code review with security observations, not an exhaustive smart-contract security audit. Dependencies and vendor source were not independently audited. Current onchain state is UNVERIFIED.

The prior claim of production readiness was not supported by this session. Type checks passed; production compilation and preview failed on local permissions. The standalone JSX rendering experiment failed before assertions and was halted. Visual, browser, live protocol, and transaction tests were not completed. No signing or transactions occurred.

## UI audit

| Priority | Finding | Result |
| --- | --- | --- |
| HIGH | Header compressed brand/navigation/wallet into one row | Rebuilt with wrapping regions and a mobile navigation grid |
| MEDIUM | First view led with internal protocol terminology | Added product-level problem statement and a clear inspection action |
| MEDIUM | Inconsistent spacing and fixed panel columns | Added reusable shell/journey styles, minimum-width protections, and fixed console grid override |
| MEDIUM | Status colors could imply current protection | Removed clock-derived protection and unconditional audit badges |
| LOW | Many existing inline styles remain | Recorded as incremental component/design-token debt |

The requested white/slate/Base-blue system is retained. Semantic status shades use darker text for readability. No new color theme or dependency was introduced. Mobile/tablet/laptop/ultrawide rendering remains UNVERIFIED until browser review can run.

## UX audit

| Priority | Finding | Result |
| --- | --- | --- |
| HIGH | Historical or failed reads could look live | Source/block/time context added; failed refresh retains data with a warning |
| HIGH | Alerts and flash estimates claimed unsupported outcomes | Prototype and UNVERIFIED labels now explain actual limits |
| MEDIUM | Onboarding began with jargon and wallet pressure | Read-only inspection comes first; preview/configuration paths remain available |
| MEDIUM | Invalid address and clipboard errors lacked useful feedback | Added local validation and error feedback |
| MEDIUM | Empty reserve search and missing research confused users | Added no-match/unavailable states and recovery guidance |
| LOW | Advanced console exposes implementation details | Keep functionality; improve progressive disclosure in a later usability pass |

Existing forms, wallet controls, reserve filter/clear, chart toggles, copy report, presets, configuration, skip/revoke, and permissionless execution handlers remain in source. They were not exercised against a wallet. No modal/toast subsystem existed to refactor; inline notices remain the feedback pattern.

## Accessibility audit

| Priority | Finding | Result / limit |
| --- | --- | --- |
| MEDIUM | Icon-only mobile refresh and reserve filter needed names | Explicit accessible names added |
| MEDIUM | Charts lacked accessible data values | Added semantic data tables and retained textual bucket/series labels |
| MEDIUM | Overflow tables were hard to reach by keyboard | Focusable labelled scroll regions added |
| MEDIUM | Form validation not associated with fields | Added invalid state and error descriptions for address fields |
| MEDIUM | Navigation and touch controls needed reliable reachability | Wrapping navigation, current-page state, larger controls, focus rings retained |
| LOW | Skip link and reduced-motion behavior already existed | Main landmark made programmatically focusable; reduced motion retained |

Screen-reader testing, keyboard end-to-end testing, zoom/reflow, computed contrast across all states, and WCAG conformance are UNVERIFIED. Chart summaries and semantic markup are improvements, not proof of compliance. Some legacy inline colors and button heights still need computed-style review.

## Performance audit

| Priority | Observation | Recommendation |
| --- | --- | --- |
| MEDIUM | Recharts imports and wallet providers participate in client rendering | Measure bundle output; evaluate dynamic chart loading and narrower provider boundaries |
| MEDIUM | Root header polls blocks and updates age | Removed unrelated market-clock work; measure background polling and consider visibility-aware scheduling |
| MEDIUM | `getRadarData` has process-memory caching and request deduplication | Preserve now; instrument source/latency and define freshness per field |
| MEDIUM | Borrower aggregates may come from older research than reserve reads | Separate freshness metadata at API layer before making latency/freshness promises |
| LOW | Large views mix markup and inline styles | Extract stable components when it improves profiling results or reviewability |

Bundle size, real latency, re-render cost, cache hit rate, and Lighthouse scores were not measured. Earlier sub-200ms/large-speedup claims are historical and UNVERIFIED here. No new performance numbers are asserted.

## Code quality audit

| Priority | Observation | Action |
| --- | --- | --- |
| MEDIUM | Header mixed layout, imperative hover styling, clock inference, and data polling | Replaced presentation with shared CSS and a simpler block-status model |
| MEDIUM | Duplicate notice/field/card styles across large views | Partial shared style improvements; staged extraction recommended |
| MEDIUM | Error handling and asynchronous request ownership are inconsistent | User-visible errors improved; concurrent request behavior needs dedicated tests |
| MEDIUM | Build/type/test claims had no current evidence | Added repeatable local check capture and linked result files |
| LOW | Generated TypeScript build metadata is tracked | Avoid committing incidental build-state churn; review repository ignore policy separately |

No broad dead-file deletion was attempted. Files with unclear operational usage were retained. No schema, API, dependency, or contract changes were made.

## Security observations

| Priority | Observation | Implication |
| --- | --- | --- |
| HIGH | Alerts are keyed by public address with subscription readback and no authentication | Contact confidentiality and write ownership require review before real use |
| HIGH | Some server failures are returned as raw messages or masked as zero/null | Review credential-safe errors, fail-closed behavior, and public response contracts |
| HIGH | Report text and public safety claims disagree | Slither findings need triage; tests do not establish independent audit status |
| MEDIUM | Middleware trusts deployment-provided jurisdiction headers | Hosting proxy trust and missing-header policy must be reviewed; legal compliance not inferred |
| MEDIUM | Core contract transfers funds through itself during repayment | Corrected “never holds funds during execution” wording; assess transaction-boundary properties separately |
| MEDIUM | Worker contains a conditional signing path | Worker was not run; current task remains read-only |
| MEDIUM | Wallet writes and inspected position can refer to different accounts | Review account alignment and confirmation UX before later transaction testing |

These observations are not validated exploit findings. No keys, credentials, borrower lists, or sensitive subscriptions were read or written.

## Missing features, weak areas, scalability, and debt

| Priority | Category | Gap / acceptance condition |
| --- | --- | --- |
| HIGH | Missing operational features | Durable alerts and delivery proof; reviewed guard deployment; evidenced keeper health |
| HIGH | Demo weakness | Build and browser QA must pass; demonstrate a real preview with timestamp/block and reason |
| MEDIUM | Scalability risk | Per-process state cannot guarantee consistent subscriptions or cache state across replicas |
| MEDIUM | Technical debt | Explicit API freshness/errors, source-derived capabilities, shared UI primitives, stable regression tests |
| MEDIUM | Evidence debt | Validator checks existence only; historical claims require schema/semantic validation |
| LOW | Presentation debt | Short demo recording, privacy-safe screenshots, glossary, concise evidence index |

## Judge review

Editorial self-assessment only: **UNVERIFIED**, not the event’s official rubric or a prediction of winning. Values and arithmetic are recorded in `evidence/review-editorial-score.json`.

| Requested category | Score / 10 | Reason |
| --- | ---: | --- |
| Innovation | 8 | Focused programmable debt-protection use case; competitive novelty not proven |
| Problem solving | 8 | Clear borrower problem and bounded repayment design; user demand unmeasured |
| UI/UX | 7 | Clearer journey, feedback and semantics; visual QA blocked |
| Technical quality | 6 | Type checks pass; production and contract revalidation incomplete |
| Scalability | 5 | Local state and operational resilience are unfinished |
| Demo readiness | 5 | Live read and local preview blockers remain |
| Presentation quality | 7 | Stronger narrative and honest evidence boundaries; video pending |
| Overall, equal-weight editorial average | **6.6** | Current readiness, not concept potential |

Strengths: specific stock-finance use case, bounded control model, explainable preview, aggregate research, preserved borrower privacy in the public radar. Weaknesses: overclaimed historical readiness, incomplete notification infrastructure, fixed-assumption secondary demo, missing current operational proof. Prioritize the core preview journey and fresh evidence before expanding scope. See `ROADMAP.md` for acceptance criteria.
