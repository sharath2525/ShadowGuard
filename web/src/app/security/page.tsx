import { CheckCircle2, ExternalLink, Scale, Shield } from 'lucide-react';
import { ADDRESSES } from '@/lib/contracts';
import { getSecurityStatus } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default async function SecurityPage() {
  const status = await getSecurityStatus();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section aria-labelledby="security-heading">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
              background: '#059669', animation: 'live-pulse 2s infinite',
            }}
          />
          <p style={{ margin: 0, fontFamily: 'ui-monospace, monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0052FF', fontWeight: 600 }}>
            DESIGN / EVIDENCE / DISCLOSURES
          </p>
        </div>
        <h1 id="security-heading" style={{ margin: '6px 0 0', fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0A0B0D' }}>
          Security, evidence & disclosures
        </h1>
        <p className="sg-muted" style={{ marginTop: 6, fontSize: '14px', maxWidth: '48rem', color: '#475569' }}>
          Review the guard’s design properties, configured addresses, and verification limits. Historical test reports do not establish current deployment safety or replace an independent audit.
        </p>
      </section>

      <div className="notice notice--amber"><Shield size={18} aria-hidden="true" /><div><strong>Independent review pending.</strong> Current contract test results and deployment safety are UNVERIFIED in this view. Static analysis is not an independent security audit.</div></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sg-card p-6"><p className="sg-label">Guard configuration</p><h2 className="mt-2 text-lg font-semibold">{status.guardAddress ? 'Address configured' : 'Not configured'}</h2><p className="mt-2 text-sm sg-muted">An address alone does not establish that a guard is deployed, enabled, or protecting your position.</p></div>
        <div className="sg-card p-6"><p className="sg-label">Evidence boundary</p><h2 className="mt-2 text-lg font-semibold">Historical reports, explicit limits</h2><p className="mt-2 text-sm sg-muted">Contract tests and research snapshots need their command, timestamp, block, and raw output before being treated as current evidence.</p></div>
      </div>
      {/* Contract design properties */}
      <section aria-labelledby="invariants-heading" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 id="invariants-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
          Contract design properties · require verification
        </h2>
        <div style={{ display: 'grid', gap: '14px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {[
            {
              label: 'INV-1: ZERO CUSTODY',
              code: 'balanceOf(this) == 0',
              desc: 'The core contract is intended to end execution without a residual USDC balance. Boundary checks are not a claim of zero transient custody.',
              color: '#059669',
              bg: '#ECFDF5',
              border: '#A7F3D0',
            },
            {
              label: 'INV-2: ZERO ALLOWANCE',
              code: 'allowance(this, spoke) == 0',
              desc: 'Persistent allowance to external protocols is strictly 0 at function boundaries, preventing drain vectors.',
              color: '#059669',
              bg: '#ECFDF5',
              border: '#A7F3D0',
            },
            {
              label: 'INV-3: EXACT REPAYMENT',
              code: 'repayAmount == neededUsdc',
              desc: "Onchain spoke math solves for exact debt needed to reach `targetHf`. Never over-repays or under-repays.",
              color: '#0052FF',
              bg: '#EBF2FF',
              border: '#BFDBFE',
            },
            {
              label: 'INV-4: UNCONDITIONAL REVOKE',
              code: 'revokeAuthorization(user)',
              desc: 'Borrower retains unilateral 1-click power to revoke GIVER authorization anytime with zero timelock delay.',
              color: '#475569',
              bg: '#F8FAFC',
              border: '#E2E8F0',
            },
          ].map(({ label, code, desc, color, bg, border }) => (
            <div key={label} className="sg-card" style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span style={{ display: 'inline-flex', padding: '6px', borderRadius: '6px', background: bg, border: `1px solid ${border}` }}>
                  <Shield className="h-4 w-4 shrink-0" style={{ color }} />
                </span>
                <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '11px', fontWeight: 700, color, textTransform: 'uppercase' }}>{label}</span>
              </div>
              <p style={{ margin: '0 0 8px', fontFamily: 'ui-monospace, monospace', fontSize: '13px', fontWeight: 700, color: '#0A0B0D' }}>{code}</p>
              <p className="sg-muted" style={{ margin: 0, fontSize: '12px', lineHeight: 1.6, color: '#475569' }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Dependencies Table */}
      <section aria-labelledby="deps-heading" className="sg-card" style={{ padding: '22px' }}>
        <h2 id="deps-heading" style={{ margin: '0 0 14px', fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
          Verified Base Mainnet (<code>8453</code>) Protocol Architecture &amp; Contracts
        </h2>
        <div className="sg-table-wrap" role="region" aria-label="Security reference table" tabIndex={0}>
          <table className="sg-table">
            <caption className="sr-only">Verified Base Mainnet contracts used by ShadowGuard</caption>
            <thead>
              <tr>
                <th scope="col">Module / Contract</th>
                <th scope="col">Base Mainnet Address</th>
                <th scope="col">Verification Role</th>
                <th scope="col">Explorer</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 700, color: '#0A0B0D' }}>ShadowGuard.sol</td>
                <td style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#0052FF', fontWeight: 600 }}>{status.guardAddress || 'Not configured'}</td>
                <td style={{ fontSize: '12px', color: '#475569' }}>Core non-custodial guardrail enforcing <code>INV-1..INV-4</code></td>
                <td>
                  <span className="pill pill-blue">
                    <CheckCircle2 className="h-3 w-3" />
                    UNVERIFIED
                  </span>
                </td>
              </tr>
              {[
                {
                  name: 'MAG7_SPOKE (Aave V4)',
                  addr: ADDRESSES.MAG7_SPOKE,
                  role: 'Equities Hub Reserves 0–8, getUserAccountData, setUserPositionManager',
                  link: `https://basescan.org/address/${ADDRESSES.MAG7_SPOKE}`,
                },
                {
                  name: 'GIVER_POSITION_MANAGER',
                  addr: ADDRESSES.GIVER_POSITION_MANAGER,
                  role: 'Governance-active repayOnBehalfOf debt repayment router',
                  link: `https://basescan.org/address/${ADDRESSES.GIVER_POSITION_MANAGER}`,
                },
                {
                  name: 'USDC (Reserve ID 7)',
                  addr: ADDRESSES.USDC,
                  role: 'Sole repayment token (6 decimals); equity collateral never custodied',
                  link: `https://basescan.org/token/${ADDRESSES.USDC}`,
                },
              ].map(({ name, addr, role, link }) => (
                <tr key={name}>
                  <td style={{ fontWeight: 700, color: '#0A0B0D' }}>{name}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#475569' }}>{addr}</td>
                  <td style={{ fontSize: '12px', color: '#475569' }}>{role}</td>
                  <td>
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#0052FF', fontSize: '12px', fontWeight: 600, textDecoration: 'none' }}
                    >
                      Basescan
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
              {[
                {
                  name: 'Chainlink Automation Adapter',
                  addr: 'foundry/src/ShadowGuardAutomationAdapter.sol',
                  role: 'Decentralized keeper backup via checkUpkeep & performUpkeep',
                },
                {
                  name: 'Flash-Repay Auto-Unwind',
                  addr: 'foundry/src/ShadowGuardFlashRepay.sol',
                  role: 'ERC-3156 zero-USDC self-deleveraging module via Aerodrome DEX',
                },
                {
                  name: 'Morpho Blue Standby Adapter',
                  addr: 'foundry/src/adapters/MorphoBlueGuardAdapter.sol',
                  role: 'Multi-market expansion supporting Morpho Blue 62.5% LLTV vaults',
                },
              ].map(({ name, addr, role }) => (
                <tr key={name}>
                  <td style={{ fontWeight: 700, color: '#0A0B0D' }}>{name}</td>
                  <td style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#64748B' }}>{addr}</td>
                  <td style={{ fontSize: '12px', color: '#475569' }}>{role}</td>
                  <td>
                    <span className="pill pill-muted">Source available</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* §6.2 Prior Work Disclosure */}
      <section aria-labelledby="prior-heading" className="sg-card" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
          <Scale className="h-5 w-5" style={{ color: '#0052FF' }} aria-hidden="true" />
          <h2 id="prior-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
            Base StocksMaxxing §6.2 Prior-Work Boundary Disclosure
          </h2>
        </div>
        <div className="sg-table-wrap" role="region" aria-label="Security reference table" tabIndex={0}>
          <table className="sg-table">
            <caption className="sr-only">Prior owned work vs net-new Base StocksMaxxing code shipped Nov 5 to Dec 5, 2026</caption>
            <thead>
              <tr>
                <th scope="col">Scope</th>
                <th scope="col">Artifact / Repo</th>
                <th scope="col">Boundary Clarification</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 700, color: '#475569' }}>Prior Concept (Pre-Contest)</td>
                <td style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#64748B' }}>sharath2525/PositionLayer (Solana)</td>
                <td style={{ fontSize: '12px', color: '#64748B' }}>
                  Conceptual cross-protocol risk visibility inspiration only. Reuse boundary is declared by the project and has not been independently verified here.
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 700, color: '#059669' }}>Declared contest work · attribution review pending</td>
                <td style={{ fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#0A0B0D', fontWeight: 600 }}>
                  foundry/src/ShadowGuard*.sol, tests, scripts/gate0–3, worker/, web/, ERC-8021 &amp; 451 Geo-Gate
                </td>
                <td style={{ fontSize: '12px', color: '#475569' }}>
                  Authored specifically for Base (8453), Aave V4 <code>MAG7_SPOKE</code> + <code>GIVER_POSITION_MANAGER</code>, B20 <code>ERC-8056</code>{' '}
                  feeds, and Coinbase <code>ox/erc8021</code> attribution during StocksMaxxing Season.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* §6.6 & §6.7 Compliance & Privacy */}
      <section aria-labelledby="legal-heading" className="sg-card" style={{ padding: '22px', fontSize: '13px', lineHeight: 1.7 }}>
        <h2 id="legal-heading" style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
          §6.6 / §6.7 Legal, Geo-Blocking &amp; Privacy Controls
        </h2>
        <ul style={{ margin: 0, paddingLeft: '20px', listStyle: 'disc', color: '#475569' }}>
          <li style={{ marginBottom: '8px' }}>
            <strong style={{ color: '#0A0B0D' }}>No US Stock Trading (<code>§6.6</code>):</strong> The core guard is designed for USDC debt repayments via
            Aave V4 <code>GIVER_POSITION_MANAGER</code>. The separate experimental flash-unwind module has a different collateral-swap scope and requires its own review.
          </li>
          <li style={{ marginBottom: '8px' }}>
            <strong style={{ color: '#0A0B0D' }}>HTTP <code>451</code> Jurisdiction Enforcement:</strong> Interactive configuration, keeper, and simulation
            endpoints (<code>/guard</code>, <code>/api/keeper/*</code>, <code>/api/simulate/*</code>) return <code>451 Unavailable For Legal Reasons</code> for
            <code>US</code>, OFAC jurisdictions (<code>CU</code>, <code>IR</code>, <code>KP</code>, <code>SY</code>), <code>RU</code>, <code>BY</code>, and restricted Ukraine regions (<code>UA-43</code>,{' '}
            <code>UA-14</code>, <code>UA-09</code>).
          </li>
          <li style={{ marginBottom: '8px' }}>
            <strong style={{ color: '#0A0B0D' }}>Non-Endorsement &amp; No Equity Rights (<code>§6.7</code>):</strong> ShadowGuard is independent open-source
            software not affiliated with or endorsed by Base, Coinbase, Aave Labs, Chainlink, or public equity issuers.
            Tokenized stock positions confer zero shareholder voting or dividend governance rights via ShadowGuard.
          </li>
          <li>
            <strong style={{ color: '#0A0B0D' }}>Privacy-Preserving Radar:</strong> Market Radar aggregates live borrower counts into 5 anonymized HF
            buckets and never exposes sorted third-party borrower hit-lists.
          </li>
        </ul>
      </section>
    </div>
  );
}
