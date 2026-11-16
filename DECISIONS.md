# Decisions — 2026-11-16

| Decision | Reason | Trade-off |
| --- | --- | --- |
| Recommend Programmable Stock Markets | Core value is a programmable financing/risk tool for stock-backed debt | Keeper story is supporting evidence; agent-track fit is secondary |
| Lead with read-only inspection | Users and judges can understand the product without connecting a wallet | Configuration remains a separate step |
| Preserve contracts, APIs, and storage | User explicitly requested preservation of business logic | Existing backend risks are documented rather than silently redesigned |
| Remove clock-based protection claims | Local time cannot prove guard registration, keeper uptime, or feed freshness | Header no longer estimates exchange session state |
| Separate configuration from verification | Hardcoded addresses and static test summaries are not current evidence | Security view is more cautious until evidence is refreshed |
| Show absent observations as unavailable | Missing data must not look like zero market movement | Some charts have gaps and empty states |
| Retain prototype features with explicit labels | Preserve feature access without implying delivered notifications or executable quotes | Prototype limitations remain visible |
| Keep existing dependencies | No installation was needed for source edits or type checks | No new browser or accessibility test runner was installed |
| Halt failed checks and retain raw errors | Required by AGENTS.md | Build, browser, and chain readiness cannot be claimed here |

The standalone rendering experiment used a different JSX compilation path from Next.js and failed. It was stopped; its temporary harness was removed rather than added as a broken project test. Raw failure evidence remains.
