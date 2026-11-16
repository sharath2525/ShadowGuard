# Feature register

Status refers to implementation scope, not operational assurance. Complete does not mean audited, deployed, production ready, or freshly verified onchain. See PROJECT_STATUS.md and docs/STATUS.md for evidence limits.

| Feature name | Description | User benefit | Dependencies | Status |
| --- | --- | --- | --- | --- |
| Product introduction | Problem statement and read-only first journey | Understand the tool before connecting | Next.js, shared CSS | Complete |
| Responsive navigation | Wrapping header, mobile nav grid, retained wallet controls | Reach every route on narrow screens | Next Link, Wagmi | Complete; visual QA pending |
| Market radar | Reserve snapshot and aggregate health factors | Understand market exposure | Existing radar adapter and datasets | Complete; live reads UNVERIFIED |
| Data provenance | Source, recorded time, block and aggregate freshness caveat | Distinguish live reserves from historical aggregates | Radar payload | Complete |
| Refresh feedback | Retained snapshot plus visible failure | Avoid mistaking failed refresh for fresh data | Existing radar API | Complete |
| Position inspection | Address validation, read-only position details | Inspect without signing | Position API, Viem | Complete; runtime QA pending |
| Reserve filtering | Named search, clear action and no-match state | Find an asset quickly | Existing radar data | Complete |
| Accessible chart tables | Histogram and recorded spread values in tables | Read chart data without relying on color/hover | Recharts, existing datasets | Complete; screen-reader QA pending |
| Guard inspection and preview | Coverage, reasons and copied report | Understand limits before configuration | Simulation API, guard configuration | Complete; current onchain behavior UNVERIFIED |
| Wallet management controls | Existing authorize/approve/configure/execute/skip/revoke controls | Manage permissions and limits | Existing contracts and wallet | Complete source; not exercised in read-only phase |
| Atomic onboarding | Existing wallet batch handler | Supported wallets can bundle setup | Existing wallet capability path | Complete source; runtime UNVERIFIED |
| Historical gap research | Opening-gap distribution and unavailable states | Explore closure risks without false guarantees | Gate datasets | Complete; historical inputs not refreshed |
| Spread monitoring view | Series toggles, snapshots and table alternative | Compare recorded observations | Worker snapshots | Complete UI; collection uptime UNVERIFIED |
| Security disclosures | Explicit verification boundaries and configuration state | Assess evidence before relying on the tool | Existing status adapter | Complete |
| Route recovery | Error and not-found views | Recover from missing pages/data failures | Next.js route boundaries | Complete; browser QA pending |
| Core repayment guard | Bounded USDC debt repayment source | Configurable repayment policy | Aave/GIVER integration | In Progress: independent review/deployment evidence pending |
| Keeper automation | Indexing and conditional execution source | Potential automated policy execution | Worker and registered guard | In Progress: not run; production operations UNVERIFIED |
| Chainlink automation adapter | Backup adapter source | Potential additional executor path | Registration and service infrastructure | In Progress: registration/uptime UNVERIFIED |
| Flash unwind | Experimental module and illustrative estimate | Explore collateral-funded repayment concept | Liquidity, quotes, adapter review | In Progress: estimate is not execution proof |
| Morpho adapter | Standby adapter source | Potential additional market support | Market-specific validation | In Progress |
| Alerts | Temporary preference form and process-local Map | Preview notification settings | Durable storage and sender not integrated | In Progress: no delivery guarantee |
| Jurisdiction middleware | Existing request-header gate | Restrict configured routes by deployment headers | Trusted hosting proxy | Complete source; enforcement/compliance UNVERIFIED |
| Builder attribution | Existing per-call suffix helpers | Attribute supported activity | Builder configuration | Complete source; onchain attribution UNVERIFIED |
| Evidence checks | Local command capture and historical status-reference validator | Keep claims reviewable | Node, existing tooling | Complete; validator checks existence only |

No working feature was intentionally removed. Misleading claims, fabricated fallback displays, and clock-derived protection messaging were replaced. Contract algorithms, APIs, dependencies, and database structure were preserved.
