# Bug fixes — 2026-11-16

| Issue | Root cause | Files changed | Fix applied | Testing notes |
| --- | --- | --- | --- | --- |
| Navigation crowded on narrow screens | Brand, links, and wallet shared a fixed-height single row | `SiteHeader.tsx`, `globals.css` | Wrapping shell and dedicated mobile navigation grid | Types checked; browser QA blocked |
| Protection shown active without evidence | Local UTC clock used as a proxy for guard/oracle status | `SiteHeader.tsx` | Removed inference; show actual returned block age and delayed/unavailable state | Static review; live RPC unavailable |
| Refresh failure hidden | Empty catch and ignored non-success response | `RadarView.tsx` | Retain snapshot with visible failure notice and provenance | Types checked; failure interaction not browser tested |
| Invalid wallet entry silently ignored | Guard validation returned without feedback | `GuardConsole.tsx`, `RadarView.tsx` | Explicit inline validation and accessible field association | Types checked |
| Console columns remained stacked on desktop | Inline grid-template overrode responsive utility | `GuardConsole.tsx` | Responsive classes own the column definition | Visual check pending |
| Unsupported security proof | Static test badges and fallback address treated as verified | `security/page.tsx` | Explicit review boundary; absent address says not configured | Source inspection |
| Missing market observations shown as real numbers | Hardcoded stats and zero-valued fallbacks | `SpreadsView.tsx` | Unavailable displays, null chart gaps, research timestamps | Static rendering experiment failed before assertions; source/type review only |
| Prototype alerts and unwind implied live results | Optimistic copy exceeded implementation | `GuardConsole.tsx` | Label volatile preferences and fixed-assumption estimates | Business behavior preserved |
| Clipboard failure had no feedback | Unhandled clipboard rejection | `GuardConsole.tsx` | Catch and show existing error notice | Runtime verification pending |
| Incomplete accessibility and recovery | Unnamed controls, chart-only data, generic route failure | View components, `layout.tsx`, `error.tsx`, `not-found.tsx`, `globals.css` | Names, table alternatives, focusable regions, recovery actions | Full accessibility conformance UNVERIFIED |

Paths above are relative to `web/src` unless they name a root document. No fixes to smart-contract logic or API behavior are claimed.

During the final currency-label edit, JavaScript replacement-string expansion corrupted JSX. The failed check was halted and preserved in evidence/review-web-types-edit-failure.json. The affected table was rewritten with explicit Intl currency formatting; revised-source type-check results are in evidence/review-web-types.json.
