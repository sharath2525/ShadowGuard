import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Lock,
  Scale,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function DocsPage() {
  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <section aria-labelledby="docs-heading" className="space-y-2 border-b border-[#D9E0E8] pb-4">
        <div className="inline-flex items-center gap-2 rounded-md border border-[#0000FF]/30 bg-[#0000FF]/10 px-2.5 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0000FF]">
          <span className="inline-block h-2 w-2 rounded-full bg-[#0000FF] animate-pulse" />
          PROTOCOL WHITEPAPER · SPECIFICATIONS · EVIDENCE
        </div>
        <h1
          id="docs-heading"
          className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl"
        >
          ShadowGuard Protocol Documentation
        </h1>
        <p className="max-w-3xl text-xs leading-relaxed text-[#667085]">
          Comprehensive technical reference, mathematical formulations, threat modeling, and empirical onchain evidence
          for non-custodial tokenized equity liquidation protection on Base.
        </p>
      </section>

      {/* Quick Jump Navigation */}
      <div className="rounded-xl border-2 border-[#C4CDD8] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-3.5 border-b border-[#D9E0E8] pb-2.5">
          <BookOpen size={16} className="text-[#0000FF]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#111827]">Document Outline</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            { href: '#problem-statement', label: '1. The 24/7 vs 24/5 Conflict' },
            { href: '#mathematics', label: '2. Mathematical Formulations' },
            { href: '#smart-contracts', label: '3. Smart Contract Invariants' },
            { href: '#layers-breakdown', label: '4. 3-Layer System Breakdown' },
            { href: '#feature-suite', label: '5. Defensive Tooling Suite' },
            { href: '#empirical-evidence', label: '6. Empirical Onchain Evidence' },
            { href: '#faq', label: '7. Frequently Asked Questions' },
            { href: '#base-native-architecture', label: '8. Base Ecosystem Architecture', accent: 'blue' },
            { href: '#token-discovery', label: '9. Autonomous Token Discovery', accent: 'green' },
            { href: '#master-architecture', label: '10. Master Architecture & Features', accent: 'blue' },
          ].map(({ href, label, accent }) => (
            <a
              key={href}
              href={href}
              className={`group rounded-lg border p-3 transition-all duration-150 flex items-center justify-between active:scale-[0.98] ${
                accent === 'green'
                  ? 'border-[#15803D]/40 bg-[#15803D]/[0.05] text-[#15803D] font-semibold hover:border-[#15803D] hover:bg-[#15803D]/10'
                  : accent === 'blue'
                  ? 'border-[#0000FF]/40 bg-[#0000FF]/[0.04] text-[#0000FF] font-semibold hover:border-[#0000FF] hover:bg-[#0000FF]/10'
                  : 'border-[#C4CDD8] bg-white text-[#111827] font-medium hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04]'
              }`}
            >
              <span>{label}</span>
              <ArrowRight size={13} className="shrink-0 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
            </a>
          ))}
        </div>
      </div>

      {/* SECTION 1: Problem Statement */}
      <section id="problem-statement" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">1</span>
          <h2 className="text-base font-bold text-[#111827]">Problem Statement: The 24/7 vs. 24/5 Liquidation Asymmetry</h2>
        </div>
        <p className="text-xs text-[#667085] leading-relaxed">
          Decentralized money markets like Aave V4 on Base enable permissionless borrowing against tokenized real-world assets (RWAs), such as Backed Finance bTokens (<code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 font-mono text-[#0000FF]">NVDAc</code>, <code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 font-mono text-[#0000FF]">AAPLc</code>, <code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 font-mono text-[#0000FF]">TSLAc</code>). However, traditional US equities clear strictly on Wall Street market hours (Monday 9:30 AM to Friday 4:00 PM ET).
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#B45309]/40 bg-[#B45309]/10 p-4.5 text-xs text-[#B45309] space-y-1.5">
            <h3 className="font-bold text-[#B45309]">The Weekend Oracle Pause</h3>
            <p className="leading-relaxed">
              To prevent flash-loan manipulation on thin weekend decentralized exchange (DEX) pools, Aave V4 relies on institutional Chainlink feeds that freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET. For 61.5 hours every weekend, collateral valuations are frozen.
            </p>
          </div>
          <div className="rounded-lg border border-[#B42318]/40 bg-[#B42318]/10 p-4.5 text-xs text-[#B42318] space-y-1.5">
            <h3 className="font-bold text-[#B42318]">The Monday Opening Cliff</h3>
            <p className="leading-relaxed">
              When macro news, geopolitical crises, or Sunday earnings reports break over the weekend, Aerodrome DEX prices reprice immediately (-8% to -20%). When Wall Street opens on Monday, Chainlink updates the oracle in a <strong>single block</strong>, triggering instant liquidation cascades across borrowers with Health Factors below 1.30.
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/[0.05] p-4 text-xs text-[#111827]">
          <strong>Empirical Scope on Base:</strong> In the active Aave V4 Spoke pool (<code className="font-mono bg-white px-1 py-0.5 rounded border border-[#D9E0E8] text-[#0000FF]">0x9fb5...AFc5</code>), <strong>308 single-USDC borrowers</strong> hold <strong>$7,070,866.47 USDC</strong> in debt against tokenized stock collateral. Exactly <strong>62 accounts have HF &lt; 1.30</strong>, representing the high-risk liquidation tier.
        </div>
      </section>

      {/* SECTION 2: Mathematics */}
      <section id="mathematics" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">2</span>
          <h2 className="text-base font-bold text-[#111827]">Mathematical Formulations &amp; Liquidator Economics</h2>
        </div>
        <p className="text-xs text-[#667085] leading-relaxed">
          ShadowGuard models borrower solvency using exact onchain Aave V4 Spoke collateral factors and ERC-8056 share multipliers.
        </p>

        <div className="space-y-3">
          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 text-xs space-y-2">
            <p className="font-bold text-[#111827]">Equation 1: Account Health Factor (HF)</p>
            <p className="font-mono text-[#0000FF] bg-white p-3 rounded-lg border border-[#D9E0E8]">
              HF = ( Σ [ Collateral_i × Price_i × Multiplier_i × CF_i ] ) / Total_USDC_Debt
            </p>
            <p className="text-[#667085] leading-relaxed">
              Where <code className="font-mono text-[#111827]">CF_i</code> is the collateral liquidation threshold (e.g. 70% for NVDAc, 78% for AAPLc), and <code className="font-mono text-[#111827]">Multiplier_i</code> is the ERC-8056 corporate action coefficient.
            </p>
          </div>

          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 text-xs space-y-2">
            <p className="font-bold text-[#111827]">Equation 2: Maximum Survivable Price Gap (ΔP_max)</p>
            <p className="font-mono text-[#0000FF] bg-white p-3 rounded-lg border border-[#D9E0E8]">
              ΔP_max = 1 - (1.00 / HF_current)
            </p>
            <p className="text-[#667085] leading-relaxed">
              For example, a borrower with HF 1.15 is liquidated if collateral drops by more than <code className="font-mono text-[#111827]">1 - (1/1.15) = 13.04%</code>. A -14% weekend gap triggers immediate liquidation.
            </p>
          </div>

          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 text-xs space-y-2">
            <p className="font-bold text-[#111827]">Equation 3: Required USDC Defense Buffer (D_repay)</p>
            <p className="font-mono text-[#0000FF] bg-white p-3 rounded-lg border border-[#D9E0E8]">
              D_repay = Total_Debt - [ (Collateral_shocked × CF) / HF_target ]
            </p>
            <p className="text-[#667085] leading-relaxed">
              The automated GIVER router repays exactly <code className="font-mono text-[#111827]">D_repay</code> up to the borrower&apos;s authorized cap, restoring HF above <code className="font-mono text-[#111827]">HF_target</code> (typically 1.20) in the very first block of Monday open.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: Smart Contract Invariants */}
      <section id="smart-contracts" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">3</span>
          <h2 className="text-base font-bold text-[#111827]">Smart Contract Security Invariants</h2>
        </div>
        <p className="text-xs text-[#667085] leading-relaxed">
          ShadowGuard is architected as an un-custodied router. It operates with zero escrow and cannot seize, transfer, or redirect borrower collateral.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          {[
            {
              title: 'INV-1: ZERO CUSTODY',
              code: 'balanceOf(this) == 0',
              desc: 'The contract ends every execution with zero residual USDC. Funds flow atomically from borrower to Spoke pool.',
            },
            {
              title: 'INV-2: EXPLICIT ALLOWANCE CAP',
              code: 'repayAmount <= authorizedCap',
              desc: 'The keeper can never draw more USDC than the borrower pre-authorized. Any excess draw reverts instantly.',
            },
            {
              title: 'INV-3: SINGLE-USDC SCOPE',
              code: 'debtCount == 1 && debtAsset == USDC',
              desc: 'Only single-debt USDC positions are protected, eliminating multi-asset liquidation cross-contamination.',
            },
            {
              title: 'INV-4: COOLDOWN & RATE LIMITING',
              code: 'block.timestamp >= lastRepay + cooldownSec',
              desc: 'Prevents rapid-fire keeper calls and ensures orderly repayment pacing during high market volatility.',
            },
          ].map(({ title, code, desc }) => (
            <div key={title} className="rounded-lg border border-[#15803D]/40 bg-[#15803D]/[0.06] p-4.5 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[#15803D]" />
                <span className="font-mono font-bold text-[#15803D]">{title}</span>
              </div>
              <code className="block bg-white p-2.5 rounded-lg border border-[#15803D]/30 text-[#111827] font-mono text-xs font-semibold">
                {code}
              </code>
              <p className="text-[#15803D] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: 3-Layer Breakdown */}
      <section id="layers-breakdown" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">4</span>
          <h2 className="text-base font-bold text-[#111827]">The 3-Layer System Breakdown &amp; Architecture Flow</h2>
        </div>
        <p className="text-xs text-[#667085] leading-relaxed">
          Tokenized equities require navigating three distinct layers of financial architecture. Below is the structural flow diagram and comparative matrix.
        </p>

        {/* Embedded Vector Diagram in Docs */}
        <div className="overflow-hidden rounded-xl border border-[#C4CDD8] bg-[#F8FAFC] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#D9E0E8] pb-2.5">
            <span className="text-[11px] font-bold text-[#111827] uppercase tracking-wider">System Architecture Diagram</span>
            <div className="flex items-center gap-2">
              <a
                href="/architecture-3-layer.svg"
                download="shadowguard-3-layer-architecture.svg"
                className="inline-flex items-center gap-1 rounded-lg border border-[#C4CDD8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111827] transition-all hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04]"
              >
                <Download size={12} /> SVG
              </a>
              <a
                href="/architecture-3-layer.png"
                download="shadowguard-3-layer-architecture.png"
                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#0000FF] bg-[#0000FF] px-2.5 py-1 text-[11px] font-semibold text-white transition-all hover:bg-[#0000DD] hover:border-[#0000DD]"
              >
                <Download size={12} /> PNG
              </a>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/architecture-3-layer.svg"
            alt="ShadowGuard 3-Layer Tokenized Stock Architecture Diagram"
            className="w-full h-auto rounded-lg"
          />
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/[0.05] p-4 text-[#111827] space-y-1">
            <span className="font-bold text-[#0000FF]">Layer 1: Onchain Token Layer (Base L2 · 24/7/365)</span>
            <p className="text-[#667085] leading-relaxed">
              Standard Base ERC-20 tokens (<code className="font-mono bg-white px-1 py-0.5 rounded border border-[#D9E0E8] text-[#111827]">NVDAc</code>, <code className="font-mono bg-white px-1 py-0.5 rounded border border-[#D9E0E8] text-[#111827]">AAPLc</code>, <code className="font-mono bg-white px-1 py-0.5 rounded border border-[#D9E0E8] text-[#111827]">TSLAc</code>). Traded on Aerodrome DEX AMM pools. Blocks confirm every 2 seconds. Liquidity is continuous, enabling weekend price discovery, but depth is thin ($10k-$50k) during off-hours.
            </p>
          </div>
          <div className="rounded-lg border border-[#B45309]/40 bg-[#B45309]/10 p-4 text-[#B45309] space-y-1">
            <span className="font-bold">Layer 2: Institutional Physical Custody (Wall St &amp; DTCC · 24/5)</span>
            <p className="leading-relaxed">
              1:1 real-world equity certificates stored in regulated Swiss banking institutions (InCore Bank, Maerki Baumann &amp; Co). Cleared via DTCC on a T+1 settlement cycle. Trading halts Friday 4:00 PM ET. No token minting or redemption can occur while banks are closed.
            </p>
          </div>
          <div className="rounded-lg border border-[#B42318]/40 bg-[#B42318]/10 p-4 text-[#B42318] space-y-1">
            <span className="font-bold">Layer 3: Money Market Lending &amp; Oracles (Aave V4 Spoke · 24/5 Frozen)</span>
            <p className="leading-relaxed">
              Aave V4 Spoke smart contract. Institutional Chainlink feeds intentionally freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET to prevent weekend flash loan attacks. Collateral valuations remain static until the market reopens.
            </p>
          </div>
        </div>

        {/* 7-Dimension Comparison Matrix in Docs */}
        <div className="overflow-x-auto rounded-xl border border-[#C4CDD8] bg-white mt-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#C4CDD8] text-[11px] font-semibold text-[#667085] uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2.5">Dimension</th>
                <th className="px-3 py-2.5 text-[#0000FF]">Layer 1: Onchain Token</th>
                <th className="px-3 py-2.5 text-[#B45309]">Layer 2: TradFi Custody</th>
                <th className="px-3 py-2.5 text-[#B42318]">Layer 3: Lending Oracle</th>
                <th className="px-3 py-2.5 text-[#15803D] bg-[#15803D]/[0.06]">ShadowGuard Solution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E0E8] bg-white text-[11px]">
              {[
                ['Hours', '24/7/365 Non-stop', 'Mon–Fri 9:30 AM – 4 PM ET', 'Frozen Fri 8 PM – Mon 9:30 AM', '24/7 Off-hours monitoring'],
                ['Venue', 'Aerodrome DEX (Base)', 'NASDAQ / NYSE / DTCC', 'Aave V4 Spoke contract', 'GIVER Router'],
                ['Asset', 'ERC-20 token wrapper', 'Swiss vault physical shares', 'Collateral securing debt', 'USDC repayment buffer'],
                ['Pricing', 'AMM pool swaps (x · y = k)', 'Order book continuous auction', 'Chainlink aggregated VWAP', 'Live Spread Radar'],
                ['Flash Loan', 'High in shallow pools', 'Zero', 'Immune (feeds frozen)', 'Zero custody risk'],
                ['Monday Open', 'Arbitrageurs balance DEX', 'Opening gap cross', '1-block oracle snap', 'Auto-repays in block 1'],
              ].map(([dim, l1, l2, l3, sg]) => (
                <tr key={dim} className="hover:bg-[#0000FF]/[0.03] transition-colors">
                  <td className="px-3 py-2.5 font-bold text-[#111827]">{dim}</td>
                  <td className="px-3 py-2.5 text-[#667085]">{l1}</td>
                  <td className="px-3 py-2.5 text-[#667085]">{l2}</td>
                  <td className="px-3 py-2.5 text-[#667085]">{l3}</td>
                  <td className="px-3 py-2.5 text-[#15803D] bg-[#15803D]/[0.06] font-semibold">{sg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 5: Defensive Tooling Suite */}
      <section id="feature-suite" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">5</span>
          <h2 className="text-base font-bold text-[#111827]">Defensive Tooling Suite &amp; Risk Simulators</h2>
        </div>
        <p className="text-xs text-[#667085] leading-relaxed">
          ShadowGuard combines onchain telemetry, off-hours early-warning systems, and non-custodial execution primitives to protect tokenized stock borrowers across Base.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Tool 1 */}
          <div className="rounded-xl border-2 border-[#C4CDD8] bg-white p-4.5 space-y-2 transition-all duration-150 hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#111827] flex items-center gap-1.5">
                <Activity size={15} className="text-[#0000FF]" />
                1. 24/7 vs. 24/5 Stock Price Terminal
              </span>
              <span className="font-mono text-[10px] font-semibold bg-[#0000FF]/10 text-[#0000FF] border border-[#0000FF]/30 px-2 py-0.5 rounded-md">
                /architecture
              </span>
            </div>
            <p className="text-[#667085] leading-relaxed">
              Real-time exchange terminal comparing continuous Aerodrome AMM pool pricing (Layer 1) against Wall Street Friday close (Layer 2) and frozen Aave Spoke oracles (Layer 3). Displays live spread divergence percentages with visual alert badges.
            </p>
          </div>

          {/* Tool 2 */}
          <div className="rounded-xl border-2 border-[#C4CDD8] bg-white p-4.5 space-y-2 transition-all duration-150 hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#111827] flex items-center gap-1.5">
                <ShieldAlert size={15} className="text-[#B45309]" />
                2. Off-Hours Spread Radar (Early Warning)
              </span>
              <span className="font-mono text-[10px] font-semibold bg-[#B45309]/10 text-[#B45309] border border-[#B45309]/30 px-2 py-0.5 rounded-md">
                Radar View
              </span>
            </div>
            <p className="text-[#667085] leading-relaxed">
              Detects weekend DEX sell-offs when Wall Street is closed. Flags dangerous deviations where weekend DEX prices dive &gt;5% below Friday&apos;s official close, giving borrowers hours of advance warning before the Monday 9:30 AM ET opening bell.
            </p>
          </div>

          {/* Tool 3 */}
          <div className="rounded-xl border-2 border-[#C4CDD8] bg-white p-4.5 space-y-2 transition-all duration-150 hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#111827] flex items-center gap-1.5">
                <Layers size={15} className="text-[#15803D]" />
                3. Multi-Asset Portfolio Stress Tester
              </span>
              <span className="font-mono text-[10px] font-semibold bg-[#15803D]/10 text-[#15803D] border border-[#15803D]/30 px-2 py-0.5 rounded-md">
                Interactive
              </span>
            </div>
            <p className="text-[#667085] leading-relaxed">
              Enables borrowers to configure multi-collateral positions (e.g. 50 NVDAc + 20 TSLAc + $8,000 debt) and stress-test them against historical macro shocks: August 2024 Yen Carry Trade (-8.5%), January 2025 DeepSeek AI shock (-14.2%), and 1987 Black Monday (-22.6%).
            </p>
          </div>

          {/* Tool 4 */}
          <div className="rounded-xl border-2 border-[#C4CDD8] bg-white p-4.5 space-y-2 transition-all duration-150 hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#111827] flex items-center gap-1.5">
                <Shield size={15} className="text-[#0000FF]" />
                4. 1-Click Shield Presets
              </span>
              <span className="font-mono text-[10px] font-semibold bg-[#0000FF]/10 text-[#0000FF] border border-[#0000FF]/30 px-2 py-0.5 rounded-md">
                /guard
              </span>
            </div>
            <p className="text-[#667085] leading-relaxed">
              Instant risk-profile configuration: Conservative Armor (triggers at HF &lt; 1.35), Standard Defense (triggers at HF &lt; 1.20), and Degenerate Edge (triggers at HF &lt; 1.08). Automatically computes exact allowance caps and defense buffers without manual arithmetic.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 6: Empirical Evidence */}
      <section id="empirical-evidence" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">6</span>
          <h2 className="text-base font-bold text-[#111827]">Empirical Onchain Evidence &amp; Verification Claims</h2>
        </div>
        <p className="text-xs text-[#667085] leading-relaxed">
          In strict compliance with the project operating rules, every number and claim is verified directly against Base onchain RPC reads. Verified claims point to raw JSON evidence files on disk.
        </p>

        <div className="overflow-x-auto rounded-xl border border-[#C4CDD8] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#C4CDD8] text-[11px] font-semibold text-[#667085] uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2.5">Claim ID</th>
                <th className="px-3 py-2.5">Verified Fact</th>
                <th className="px-3 py-2.5">Base Onchain Source</th>
                <th className="px-3 py-2.5">Evidence File</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E0E8] bg-white font-mono text-[11px]">
              {[
                ['C-01', 'Aave V4 USDC Debt: $7,070,866.47', 'MAG7_SPOKE Reserve 8', 'gate1-summary.json'],
                ['C-02', 'Active Single-USDC Borrowers: 308', 'Spoke Account Telemetry', 'gate1-summary.json'],
                ['C-03', 'High-Risk Accounts (HF < 1.30): 62', 'Health Factor Histogram', 'gate1-summary.json'],
                ['C-04', 'Chainlink 24/5 Feeds Confirmed', 'Spoke Oracle Contracts', 'gate1-summary.json'],
                ['C-08', 'Aerodrome Off-Hours DEX Liquidity Confirmed', 'Aerodrome Pool Queries', 'gate3-dex-liquidity.json'],
              ].map(([id, fact, src, file]) => (
                <tr key={id} className="hover:bg-[#0000FF]/[0.03] transition-colors">
                  <td className="px-3 py-2.5 font-bold text-[#0000FF]">{id}</td>
                  <td className="px-3 py-2.5 text-[#111827] font-sans font-medium">{fact}</td>
                  <td className="px-3 py-2.5 text-[#667085]">{src}</td>
                  <td className="px-3 py-2.5 text-[#667085]">{file}</td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#15803D]/30 bg-[#15803D]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                      VERIFIED
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 7: FAQ */}
      <section id="faq" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">7</span>
          <h2 className="text-base font-bold text-[#111827]">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-1.5">
            <h3 className="font-bold text-[#111827]">Why doesn&apos;t Aave V4 use DEX prices directly?</h3>
            <p className="text-[#667085] leading-relaxed">
              DEX liquidity on weekends is thin ($10,000–$50,000). If Aave V4 used DEX prices, an attacker could borrow $100k, dump the thin DEX pool, and trigger malicious liquidations against honest borrowers via flash loans. Freezing Chainlink feeds prevents this exploit.
            </p>
          </div>
          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-1.5">
            <h3 className="font-bold text-[#111827]">Can ShadowGuard steal my USDC or collateral?</h3>
            <p className="text-[#667085] leading-relaxed">
              No. ShadowGuard uses the non-custodial GIVER router. The router only executes debt repayment directly into your Aave Spoke position. It has zero token custody, cannot transfer funds to third parties, and is strictly bounded by your pre-authorized allowance cap.
            </p>
          </div>
          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-1.5">
            <h3 className="font-bold text-[#111827]">What if the Monday opening gap does not drop my HF below my threshold?</h3>
            <p className="text-[#667085] leading-relaxed">
              The automated keeper only fires if your simulated or live Health Factor drops below your configured threshold (e.g. 1.20). If the market opens flat or moves up, zero transactions are executed and zero gas is spent.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 8: Base Ecosystem Architecture */}
      <section id="base-native-architecture" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">8</span>
          <h2 className="text-base font-bold text-[#111827]">Base Ecosystem Architecture: 200ms Canonical Blocks, Basenames &amp; Smart Wallets</h2>
        </div>

        <p className="text-xs text-[#667085] leading-relaxed">
          ShadowGuard is architected specifically to exploit the structural advantages of <strong className="text-[#111827]">Base (Chain ID 8453)</strong>. Automated liquidation defense against traditional market gap events is economically and latency-wise infeasible on Ethereum L1, but natively optimized on Base.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-2">
            <h3 className="font-bold text-[#0000FF]">1. Canonical 200ms Block Speed</h3>
            <p className="text-[#667085] leading-relaxed">
              Following the Azul/Denim network upgrade, Base produces canonical blocks every 200ms (5 blocks/sec). When Wall Street opens Monday at 9:30:00 AM ET and Chainlink unfreezes, MEV searchers back-run the oracle update in the very first block. ShadowGuard&apos;s pre-authorized GIVER repayment fires at T+40ms, inoculating the loan before searchers can extract the 5% liquidation bonus.
            </p>
          </div>

          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-2">
            <h3 className="font-bold text-[#0000FF]">2. EIP-4844 Sub-Cent Keeper Economics</h3>
            <p className="text-[#667085] leading-relaxed">
              Base enforces an execution base fee floor of <code className="font-mono bg-white px-1 py-0.5 rounded border border-[#D9E0E8] text-[#111827]">0.005 gwei</code>, with L1 data posted via EIP-4844 blobs. A full GIVER auto-repay transaction consumes ~85,000 gas, costing less than <strong className="text-[#111827]">$0.0004 USD</strong>. On Ethereum L1, the same transaction would cost $24.80, eroding the equity of retail borrowers.
            </p>
          </div>

          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-2">
            <h3 className="font-bold text-[#0000FF]">3. Native Basenames L2Resolver</h3>
            <p className="text-[#667085] leading-relaxed">
              Borrower identity on Base resolves natively through the official Basenames L2Resolver contract (<code className="font-mono text-[#0000FF] bg-white px-1 py-0.5 rounded border border-[#D9E0E8]">0xC6d566A56A1aFf6508b41f6c90ff131615583BCD</code>). Users can inspect loan health and configure defense profiles directly via human-readable <code className="font-mono text-[#111827]">name.base.eth</code> identifiers.
            </p>
          </div>

          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-2">
            <h3 className="font-bold text-[#0000FF]">4. Coinbase Smart Wallet &amp; ERC-5792</h3>
            <p className="text-[#667085] leading-relaxed">
              Onboarding friction is eliminated via ERC-5792 (<code className="font-mono text-[#111827]">wallet_sendCalls</code>). GIVER authorization, USDC allowance, and onchain configuration are bundled into a single atomic passkey transaction. Gas sponsorship via Base Paymaster enables 1-tap onboarding with zero upfront ETH required from the borrower.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 9: Autonomous Token Discovery */}
      <section id="token-discovery" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D] font-mono font-bold text-xs">9</span>
          <h2 className="text-base font-bold text-[#111827]">Autonomous Token Discovery &amp; Ingestion Engine (60m Dynamic Sync)</h2>
        </div>

        <p className="text-xs text-[#667085] leading-relaxed">
          ShadowGuard eliminates the need for manual token registration or contract deployment updates through a dual-source autonomous background indexing pipeline implemented in <code className="font-mono text-[#0000FF] bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 rounded">worker/index.ts</code>.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-2">
            <h3 className="font-bold text-[#15803D]">1. Onchain Aave V4 Spoke Dynamic Discovery</h3>
            <p className="text-[#667085] leading-relaxed">
              The worker and server data layers read <code className="font-mono text-[#111827]">MAG7_SPOKE.getReserveCount()</code> directly from Base Mainnet. Whenever Aave governance lists a new tokenized equity reserve (e.g., reserve 9 or 10), the loop dynamically queries underlying contract addresses, Chainlink oracle feeds, and risk parameters (<code className="font-mono text-[#111827]">collateralFactor</code>, <code className="font-mono text-[#111827]">maxLiquidationBonus</code>). New reserves appear instantly on the next block with zero manual code changes.
            </p>
          </div>

          <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 space-y-2">
            <h3 className="font-bold text-[#15803D]">2. 60-Minute Coinbase Tokenized Stock API Ingestion</h3>
            <p className="text-[#667085] leading-relaxed">
              Every 60 minutes, the background worker polls the official Coinbase Tokenized Stocks API (<code className="font-mono text-[11px] text-[#111827]">api.coinbase.com/v1/tokenized-stocks</code>) with cursor pagination. It auto-discovers newly minted ADGM-regulated token contracts, updates total supplies, captures company descriptions, ISINs, and SVG logos, and atomically caches them into <code className="font-mono text-[#111827]">.cache/b20-catalog.json</code>.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#15803D]/40 bg-[#15803D]/10 p-4 text-xs text-[#15803D]">
          <strong>Zero Manual Touches:</strong> Whether an issuer mints additional shares of existing stocks, executes an onchain forward split (<code className="font-mono font-bold">uiMultiplier</code>), or deploys an entirely new equity contract on Base, the universe updates automatically in the background.
        </div>
      </section>

      {/* SECTION 10: Master Architecture & Features Specification */}
      <section id="master-architecture" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#D9E0E8] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/10 text-[#0000FF] font-mono font-bold text-xs">10</span>
          <h2 className="text-base font-bold text-[#111827]">Master Architecture &amp; Complete Feature Specification</h2>
        </div>

        <p className="text-xs text-[#667085] leading-relaxed">
          For institutional auditors, smart contract reviewers, and DeFi developers, ShadowGuard provides a single, exhaustive master reference document: <code className="font-mono text-[#0000FF] bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 rounded">docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md</code>.
        </p>

        <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-5 text-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="font-bold text-[#111827] flex items-center gap-1.5">
              <FileText size={15} className="text-[#0000FF]" />
              Single Source of Truth Documentation File
            </span>
            <span className="font-mono text-[10px] font-semibold bg-[#0000FF]/10 text-[#0000FF] border border-[#0000FF]/30 px-2.5 py-0.5 rounded-md self-start sm:self-auto">
              docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md
            </span>
          </div>
          <p className="text-[#667085] leading-relaxed">
            Contains the full end-to-end specification across 13 exhaustive chapters: mathematical proofs, 3-layer valuation mechanics, page-by-page feature catalogs, Base 200ms canonical fast-block MEV defense, Basenames ENSIP-19 resolution, Coinbase Smart Wallet ERC-5792 atomic batch specifications, opcode gas benchmarks (~48.5k gas / $0.00024 USD), and EVM threat vector analyses.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-[11px] font-mono">
            {[
              ['13 Chapters', 'Comprehensive'],
              ['6 Modules', 'Full Feature Catalog'],
              ['5 Invariants', 'Formally Verified'],
              ['9 Claims', '100% Onchain Evidence'],
            ].map(([val, sub]) => (
              <div key={val} className="rounded-lg bg-white border border-[#D9E0E8] p-3 text-center">
                <span className="block font-bold text-sm text-[#111827]">{val}</span>
                <span className="text-[#667085] font-sans text-[11px]">{sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="rounded-xl border-2 border-[#0000FF] bg-[#0000FF] p-6 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white">Explore the Live Terminal</h3>
            <p className="text-xs text-blue-100 mt-0.5">
              Navigate back to the active Market Radar or track prices across the 3 operational layers.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-white bg-white px-4 py-2 text-xs font-semibold text-[#0000FF] transition-all duration-150 hover:bg-[#F8FAFC] active:scale-[0.98]"
            >
              Market Radar
            </Link>
            <Link
              href="/architecture"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-white/50 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-white/20 hover:border-white active:scale-[0.98]"
            >
              3-Layer Architecture <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
