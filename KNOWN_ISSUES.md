# Known issues

| Priority | Issue | Consequence / next action |
| --- | --- | --- |
| HIGH | Production build blocked by filesystem EPERM | Re-establish writable build output before a separately authorized revalidation session; do not ship based on type checking alone |
| HIGH | Local preview bind fails with EACCES | Browser layout and interaction verification are UNVERIFIED |
| HIGH | Direct Base RPC DNS failure | Live contract and market claims remain UNVERIFIED |
| HIGH | Historical test and audit claims conflict | Saved Foundry output reports 37 passing tests; Slither output reports 23 results. Obtain fresh evidence and triage before claiming audited/production ready |
| HIGH | Alert preferences are volatile and unauthenticated | Endpoint returns subscription information for an address and has no sender integration; do not collect real contacts or webhook secrets for a demo |
| HIGH | Existing RPC adapter masks some failures with zero/null and can return baseline data | UI now labels provenance, but API-level per-field error/freshness semantics need a separate change |
| HIGH | Some API error responses may expose upstream error details | Review public error sanitization and access control before hosting |
| MEDIUM | Flash estimate has fixed price/fee/surplus assumptions | Explicitly UNVERIFIED; not a transaction simulation or guaranteed health-factor outcome |
| MEDIUM | Address inspection and transaction wallet can differ | Review signer/inspected-account alignment before enabling execution in a later phase |
| MEDIUM | Form parsing and async lookups need broader runtime tests | Numeric parse errors and overlapping requests may produce confusing state; unchanged transaction handlers need dedicated review |
| MEDIUM | Calendar presets and header’s old UTC assumption differ from real exchange calendars | Header inference removed; validate contract presets, DST, early closes, and holidays separately |
| MEDIUM | Process-local caches and subscriptions do not coordinate across instances | Durable storage, indexing checkpoints, and operational monitoring are future work |
| MEDIUM | `verify-status.mjs` checks file existence, not evidence contents | Passing the validator does not validate chain data, JSON schema, timestamps, or truth of historical claims |
| MEDIUM | Large views retain extensive inline styles | Incremental extraction can reduce drift; avoid broad business-logic refactors during submission prep |
| MEDIUM | Alert API and security API retain static capability summaries | UI qualifications do not fix misleading direct API consumers |
| LOW | Dense technical labels remain in advanced console sections | A second usability pass should group advanced settings and explain prerequisites |

These are static review observations, not a full security audit or demonstrated exploitation. No borrower addresses or credentials were collected.
