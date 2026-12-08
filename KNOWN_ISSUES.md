# Known Issues & Current Operational Limits — 2026-12-07

| Priority | Issue / Limit | Current State & Impact | Next Action |
| :--- | :--- | :--- | :--- |
| **HIGH** | **`ShadowGuard.sol` undeployed on Base Mainnet** | `contracts.ts` / `serverData.ts` require `SHADOW_GUARD_ADDRESS` / `NEXT_PUBLIC_SHADOW_GUARD_ADDRESS`. Until deployed, `/security` marks `ShadowGuard.sol` as `UNVERIFIED ON MAINNET` / `Foundry Local`, and Step 2/3/manual Guard tx actions stay cleanly disabled. | Deploy via `foundry/script/DeployShadowGuard.s.sol` after independent audit and configure `.env`. |
| **HIGH** | **Local `forge` binary unavailable in Windows PATH** | Cannot execute fresh `forge test` runs natively from this Windows shell (`docs/forge-test-report.txt` archives earlier test/fuzz results). | Install Foundry (`foundryup`) or run CI on Linux/macOS to re-verify Solidity tests. |
| **HIGH** | **Alert preferences are volatile & unauthenticated** | `/api/alerts` stores subscriber records in a process-local in-memory `Map` without persistence or outbound Telegram/Discord/Push sender integration. | Back alerts with durable storage and authenticated webhook dispatch before production use. |
| **MEDIUM** | **Historical Foundry / Slither audit reconciliation** | `docs/forge-test-report.txt` and `docs/slither-report.txt` reflect prior static snapshots (`37` tests / `23` static findings). | Re-run fresh `forge test` + `slither` triage against final contract bytecode prior to mainnet deployment. |
| **MEDIUM** | **Flash-Unwind (`ShadowGuardFlashRepay`) is illustrative in UI** | `/guard` estimates flash-unwind scenarios using fixed fee/slippage assumptions (`UNVERIFIED`) rather than live multicall swap quotes. | Integrate live Aerodrome quoter simulation if shipping FlashRepay onchain. |
| **MEDIUM** | **`verify-status.mjs` checks file existence only** | Validates that all `VERIFIED` rows in `docs/STATUS.md` resolve to files in `evidence/`; does not validate JSON freshness or values. | Pair with periodic `gate*-*.mjs` RPC probes for live telemetry refreshes. |
| **MEDIUM** | **Calendar & holiday schedules require annual maintenance** | `WEEKLY_PRESETS.THANKSGIVING_2026` and `worker/index.ts` holiday rules cover hardcoded 2026 dates rather than a dynamic exchange holiday oracle. | Parameterize US equity early-close & holiday timestamps for 2027+. |
| **LOW** | **Hard uncached `/docs` reload logs `/favicon.ico` 404** | No `favicon.ico` asset exists under `web/public/` (only `architecture-3-layer.svg` and `.png`). | Optional: add a Base/ShadowGuard favicon asset under `web/src/app/icon.svg` or `web/public/`. |

---

### Resolved Since 2026-11-16
- **Windows `next build` / `npm start` Stall (`2026-12-07`):** Fixed `@vercel/nft` static trace hang triggered by multi-return `resolveRootDir()` + `tryPaths` loops in `web/src/lib/serverData.ts`. `npm --prefix web run build` now compiles and collects traces cleanly (`web/.next-build/BUILD_ID`), and `npm --prefix web run start` serves all 6 pages and API routes (`evidence/fix-next-build.json`).
- **Stock Screener `0 Assets` & Health Factor `0 Borrowers` Regression:** Resolved in `serverData.ts` (clean `cwd` / `..` root check + prioritized telemetry loading).
- **Broken/Blocked Base RPC Fallbacks (`1rpc.io` HTTP 410 / `llamarpc` Cloudflare 502):** Replaced across `serverData.ts`, `Providers.tsx`, and `basenames.ts` with 5 verified Base Mainnet endpoints and sanitized UI error banners w/ Retry.
- **Browser Layout & Interaction QA:** Verified across all 6 pages (`/`, `/architecture`, `/guard`, `/spreads`, `/security`, `/docs`) in Chrome DevTools MCP across Desktop (`1440x900`), Tablet (`768x1024`), and Mobile (`390x844` / Chrome minimum width).
- **Consumer Emojis:** Eliminated across `web/src` (`node scripts/find-emojis.mjs` returns 0 matches).
