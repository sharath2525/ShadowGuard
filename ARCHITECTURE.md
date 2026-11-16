# Architecture

## Structure

| Directory | Responsibility |
| --- | --- |
| `web/src/app` | Next.js routes, APIs, layout, loading, error, and not-found boundaries |
| `web/src/components` | Header, product introduction, radar, guard console, research charts, provider context |
| `web/src/lib` | Read adapters, ABIs/configuration, attribution helpers |
| `worker` | Indexing, spread collection, keeper source; execution not authorized in this phase |
| `foundry/src` | Core guard and experimental adapters |
| `foundry/test` | Unit, invariant, and fork tests; not rerun in this task |
| `scripts` | Research probes, status validator, local check evidence capture |
| `data` | Historical research and protocol snapshots |
| `evidence` | Command evidence; private borrower data belongs only in ignored `evidence/private/borrowers.json` |

## Data and API flow

The home server component calls `getRadarData`, then renders `ProductIntro` and the existing `RadarView`. The adapter checks process memory and worker cache before RPC and historical fallback. The radar refresh button calls `/api/radar`; the header polls `/api/block`. Position lookup calls `/api/position/[address]`; guard inspection calls `/api/simulate/[address]`.

The spread route reads historical datasets and worker snapshots. Its chart represents absent observations as gaps and offers a table alternative. The security route reads configuration and existing status adapters; the UI no longer converts a configured address or hardcoded test summary into a verification badge.

The alerts endpoint stores preferences in a process-local Map. There is no delivery integration in that route. The UI labels the feature as a prototype. No storage migration or API contract change was made.

## Component hierarchy and state

`RootLayout → Providers → SiteHeader + main + footer`. The home view contains `ProductIntro → RadarView`. Other routes retain `GuardConsole`, `SpreadsView`, and the server-rendered security view. Wagmi and React Query retain their existing provider setup. Form, filter, chart-toggle, refresh, and status state remain local React state.

The shell uses shared CSS classes; most existing view styling remains inline. The new route error and not-found boundaries provide recovery paths. The market clock was removed from the header because it could not establish oracle freshness or protection state.

## Integrations and boundaries

Existing integrations include Base RPC, Wagmi/Viem, injected wallets, Recharts, Aave configuration, and builder attribution helpers. The core contract and worker/APIs are unchanged. Existing wallet execution handlers were preserved but never invoked. The worker can sign when externally configured; do not execute it in this read-only phase.

No architectural migration, new service, dependency, schema, or deployment was introduced. Current RPC correctness, adapter deployments, and hosted service availability are UNVERIFIED.
