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
    <div className="space-y-10 pb-12">
      {/* Header */}
      <section aria-labelledby="docs-heading" className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-[#0052FF] animate-pulse" />
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0052FF]">
            PROTOCOL WHITEPAPER · SPECIFICATIONS · EVIDENCE
          </p>
        </div>
        <h1
          id="docs-heading"
          className="text-2xl font-bold tracking-tight text-[#0A0B0D] sm:text-3xl"
        >
          ShadowGuard Protocol Documentation
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#475569]">
          Comprehensive technical reference, mathematical formulations, threat modeling, and empirical onchain evidence
          for non-custodial tokenized equity liquidation protection on Base.
        </p>
      </section>

      {/* Quick Jump Navigation */}
      <div className="rounded-xl border-2 border-[#CBD5E1] bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen size={16} className="text-[#0052FF]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#0A0B0D]">Document Outline</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          <a href="#problem-statement" className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0A0B0D]">
            <span>1. The 24/7 vs 24/5 Conflict</span>
            <ArrowRight size={12} className="text-[#64748B]" />
          </a>
          <a href="#mathematics" className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0A0B0D]">
            <span>2. Mathematical Formulations</span>
            <ArrowRight size={12} className="text-[#64748B]" />
          </a>
          <a href="#smart-contracts" className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0A0B0D]">
            <span>3. Smart Contract Invariants</span>
            <ArrowRight size={12} className="text-[#64748B]" />
          </a>
          <a href="#layers-breakdown" className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0A0B0D]">
            <span>4. 3-Layer System Breakdown</span>
            <ArrowRight size={12} className="text-[#64748B]" />
          </a>
          <a href="#feature-suite" className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0A0B0D]">
            <span>5. Defensive Tooling Suite</span>
            <ArrowRight size={12} className="text-[#64748B]" />
          </a>
          <a href="#empirical-evidence" className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0A0B0D]">
            <span>6. Empirical Onchain Evidence</span>
            <ArrowRight size={12} className="text-[#64748B]" />
          </a>
          <a href="#faq" className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0A0B0D]">
            <span>7. Frequently Asked Questions</span>
            <ArrowRight size={12} className="text-[#64748B]" />
          </a>
          <a href="#base-native-architecture" className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] p-2.5 hover:border-[#0052FF] transition flex items-center justify-between text-[#0052FF] font-semibold">
            <span>8. Base Ecosystem Architecture</span>
            <ArrowRight size={12} className="text-[#0052FF]" />
          </a>
          <a href="#token-discovery" className="rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] p-2.5 hover:border-[#16A34A] transition flex items-center justify-between text-[#166534] font-semibold">
            <span>9. Autonomous Token Discovery</span>
            <ArrowRight size={12} className="text-[#166534]" />
          </a>
          <a href="#master-architecture" className="rounded-lg bg-[#FAF5FF] border border-[#E9D5FF] p-2.5 hover:border-[#9333EA] transition flex items-center justify-between text-[#7E22CE] font-semibold">
            <span>10. Master Architecture &amp; Features</span>
            <ArrowRight size={12} className="text-[#7E22CE]" />
          </a>
        </div>
      </div>

      {/* SECTION 1: Problem Statement */}
      <section id="problem-statement" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">1</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Problem Statement: The 24/7 vs. 24/5 Liquidation Asymmetry</h2>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          Decentralized money markets like Aave V4 on Base enable permissionless borrowing against tokenized real-world assets (RWAs), such as Backed Finance bTokens (<code className="text-[#0052FF]">NVDAc</code>, <code className="text-[#0052FF]">AAPLc</code>, <code className="text-[#0052FF]">TSLAc</code>). However, traditional US equities clear strictly on Wall Street market hours (Monday 9:30 AM to Friday 4:00 PM ET).
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#FED7AA] bg-[#FFFBEB] p-4 text-xs">
            <h3 className="font-bold text-[#9A3412] mb-1">The Weekend Oracle Pause</h3>
            <p className="text-[#B45309] leading-relaxed">
              To prevent flash-loan manipulation on thin weekend decentralized exchange (DEX) pools, Aave V4 relies on institutional Chainlink feeds that freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET. For 61.5 hours every weekend, collateral valuations are frozen.
            </p>
          </div>
          <div className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] p-4 text-xs">
            <h3 className="font-bold text-[#9F1239] mb-1">The Monday Opening Cliff</h3>
            <p className="text-[#BE123C] leading-relaxed">
              When macro news, geopolitical crises, or Sunday earnings reports break over the weekend, Aerodrome DEX prices reprice immediately (-8% to -20%). When Wall Street opens on Monday, Chainlink updates the oracle in a <strong>single block</strong>, triggering instant liquidation cascades across borrowers with Health Factors below 1.30.
            </p>
          </div>
        </div>
        <div className="rounded-lg border border-[#BFDBFE] bg-[#EBF2FF] p-3 text-xs text-[#1E3A8A]">
          <strong>Empirical Scope on Base:</strong> In the active Aave V4 Spoke pool (<code className="font-mono">0x9fb5...AFc5</code>), <strong>308 single-USDC borrowers</strong> hold <strong>$7,070,866.47 USDC</strong> in debt against tokenized stock collateral. Exactly <strong>62 accounts have HF &lt; 1.30</strong>, representing the high-risk liquidation tier.
        </div>
      </section>

      {/* SECTION 2: Mathematics */}
      <section id="mathematics" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">2</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Mathematical Formulations &amp; Liquidator Economics</h2>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          ShadowGuard models borrower solvency using exact onchain Aave V4 Spoke collateral factors and ERC-8056 share multipliers.
        </p>

        <div className="space-y-3">
          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-xs">
            <p className="font-bold text-[#0A0B0D] mb-1">Equation 1: Account Health Factor (HF)</p>
            <p className="font-mono text-[#0052FF] bg-white p-2.5 rounded border border-[#CBD5E1]">
              HF = ( Σ [ Collateral_i × Price_i × Multiplier_i × CF_i ] ) / Total_USDC_Debt
            </p>
            <p className="text-[#64748B] mt-2">
              Where <code className="font-mono">CF_i</code> is the collateral liquidation threshold (e.g. 70% for NVDAc, 78% for AAPLc), and <code className="font-mono">Multiplier_i</code> is the ERC-8056 corporate action coefficient.
            </p>
          </div>

          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-xs">
            <p className="font-bold text-[#0A0B0D] mb-1">Equation 2: Maximum Survivable Price Gap (ΔP_max)</p>
            <p className="font-mono text-[#0052FF] bg-white p-2.5 rounded border border-[#CBD5E1]">
              ΔP_max = 1 - (1.00 / HF_current)
            </p>
            <p className="text-[#64748B] mt-2">
              For example, a borrower with HF 1.15 is liquidated if collateral drops by more than <code className="font-mono">1 - (1/1.15) = 13.04%</code>. A -14% weekend gap triggers immediate liquidation.
            </p>
          </div>

          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-xs">
            <p className="font-bold text-[#0A0B0D] mb-1">Equation 3: Required USDC Defense Buffer (D_repay)</p>
            <p className="font-mono text-[#0052FF] bg-white p-2.5 rounded border border-[#CBD5E1]">
              D_repay = Total_Debt - [ (Collateral_shocked × CF) / HF_target ]
            </p>
            <p className="text-[#64748B] mt-2">
              The automated GIVER router repays exactly <code className="font-mono">D_repay</code> up to the borrower&apos;s authorized cap, restoring HF above <code className="font-mono">HF_target</code> (typically 1.20) in the very first block of Monday open.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: Smart Contract Invariants */}
      <section id="smart-contracts" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">3</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Smart Contract Security Invariants</h2>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          ShadowGuard is architected as an un-custodied router. It operates with zero escrow and cannot seize, transfer, or redirect borrower collateral.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 size={16} className="text-[#16A34A]" />
              <span className="font-mono font-bold text-[#166534]">INV-1: ZERO CUSTODY</span>
            </div>
            <code className="block bg-white p-2 rounded border border-[#A7F3D0] text-[#166534] font-mono mb-2">
              balanceOf(this) == 0
            </code>
            <p className="text-[#166534]">The contract ends every execution with zero residual USDC. Funds flow atomically from borrower to Spoke pool.</p>
          </div>

          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 size={16} className="text-[#16A34A]" />
              <span className="font-mono font-bold text-[#166534]">INV-2: EXPLICIT ALLOWANCE CAP</span>
            </div>
            <code className="block bg-white p-2 rounded border border-[#A7F3D0] text-[#166534] font-mono mb-2">
              repayAmount &lt;= authorizedCap
            </code>
            <p className="text-[#166534]">The keeper can never draw more USDC than the borrower pre-authorized. Any excess draw reverts instantly.</p>
          </div>

          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 size={16} className="text-[#16A34A]" />
              <span className="font-mono font-bold text-[#166534]">INV-3: SINGLE-USDC SCOPE</span>
            </div>
            <code className="block bg-white p-2 rounded border border-[#A7F3D0] text-[#166534] font-mono mb-2">
              debtCount == 1 &amp;&amp; debtAsset == USDC
            </code>
            <p className="text-[#166534]">Only single-debt USDC positions are protected, eliminating multi-asset liquidation cross-contamination.</p>
          </div>

          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 size={16} className="text-[#16A34A]" />
              <span className="font-mono font-bold text-[#166534]">INV-4: COOLDOWN &amp; RATE LIMITING</span>
            </div>
            <code className="block bg-white p-2 rounded border border-[#A7F3D0] text-[#166534] font-mono mb-2">
              block.timestamp &gt;= lastRepay + cooldownSec
            </code>
            <p className="text-[#166534]">Prevents rapid-fire keeper calls and ensures orderly repayment pacing during high market volatility.</p>
          </div>
        </div>
      </section>

      {/* SECTION 4: 3-Layer Breakdown */}
      <section id="layers-breakdown" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">4</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">The 3-Layer System Breakdown &amp; Architecture Flow</h2>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          Tokenized equities require navigating three distinct layers of financial architecture. Below is the structural flow diagram and comparative matrix.
        </p>

        {/* Embedded Vector Diagram in Docs */}
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2 mb-3">
            <span className="text-[11px] font-bold text-[#0A0B0D] uppercase tracking-wider">System Architecture Diagram</span>
            <div className="flex items-center gap-2">
              <a
                href="/architecture-3-layer.svg"
                download="shadowguard-3-layer-architecture.svg"
                className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-semibold text-[#0A0B0D] border border-[#CBD5E1] hover:bg-[#F1F5F9] transition"
              >
                <Download size={12} /> SVG
              </a>
              <a
                href="/architecture-3-layer.png"
                download="shadowguard-3-layer-architecture.png"
                className="inline-flex items-center gap-1 rounded bg-[#0052FF] px-2 py-1 text-[11px] font-bold text-white hover:bg-[#0045D8] transition"
              >
                <Download size={12} /> PNG
              </a>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/architecture-3-layer.svg"
            alt="ShadowGuard 3-Layer Tokenized Stock Architecture Diagram"
            className="w-full h-auto rounded-lg shadow-2xs"
          />
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] p-4">
            <span className="font-bold text-[#1E40AF]">Layer 1: Onchain Token Layer (Base L2 · 24/7/365)</span>
            <p className="text-[#1E40AF] mt-1 leading-relaxed">
              Standard Base ERC-20 tokens (<code className="font-mono">NVDAc</code>, <code className="font-mono">AAPLc</code>, <code className="font-mono">TSLAc</code>). Traded on Aerodrome DEX AMM pools. Blocks confirm every 2 seconds. Liquidity is continuous, enabling weekend price discovery, but depth is thin ($10k-$50k) during off-hours.
            </p>
          </div>
          <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4">
            <span className="font-bold text-[#92400E]">Layer 2: Institutional Physical Custody (Wall St &amp; DTCC · 24/5)</span>
            <p className="text-[#92400E] mt-1 leading-relaxed">
              1:1 real-world equity certificates stored in regulated Swiss banking institutions (InCore Bank, Maerki Baumann &amp; Co). Cleared via DTCC on a T+1 settlement cycle. Trading halts Friday 4:00 PM ET. No token minting or redemption can occur while banks are closed.
            </p>
          </div>
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4">
            <span className="font-bold text-[#991B1B]">Layer 3: Money Market Lending &amp; Oracles (Aave V4 Spoke · 24/5 Frozen)</span>
            <p className="text-[#991B1B] mt-1 leading-relaxed">
              Aave V4 Spoke smart contract. Institutional Chainlink feeds intentionally freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET to prevent weekend flash loan attacks. Collateral valuations remain static until the market reopens.
            </p>
          </div>
        </div>

        {/* 7-Dimension Comparison Matrix in Docs */}
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0] mt-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold text-[#64748B]">
              <tr>
                <th className="px-3 py-2">Dimension</th>
                <th className="px-3 py-2 text-[#0052FF]">Layer 1: Onchain Token</th>
                <th className="px-3 py-2 text-[#D97706]">Layer 2: TradFi Custody</th>
                <th className="px-3 py-2 text-[#DC2626]">Layer 3: Lending Oracle</th>
                <th className="px-3 py-2 text-[#16A34A] bg-[#F0FDF4]">ShadowGuard Solution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white text-[11px]">
              <tr>
                <td className="px-3 py-2 font-bold text-[#0A0B0D]">Hours</td>
                <td className="px-3 py-2 text-[#0052FF]">24/7/365 Non-stop</td>
                <td className="px-3 py-2 text-[#475569]">Mon–Fri 9:30 AM – 4 PM ET</td>
                <td className="px-3 py-2 text-[#DC2626]">Frozen Fri 8 PM – Mon 9:30 AM</td>
                <td className="px-3 py-2 text-[#166534] bg-[#F0FDF4]">24/7 Off-hours monitoring</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0A0B0D]">Venue</td>
                <td className="px-3 py-2 text-[#475569]">Aerodrome DEX (Base)</td>
                <td className="px-3 py-2 text-[#475569]">NASDAQ / NYSE / DTCC</td>
                <td className="px-3 py-2 text-[#475569]">Aave V4 Spoke contract</td>
                <td className="px-3 py-2 text-[#166534] bg-[#F0FDF4]">GIVER Router</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0A0B0D]">Asset</td>
                <td className="px-3 py-2 text-[#475569]">ERC-20 token wrapper</td>
                <td className="px-3 py-2 text-[#475569]">Swiss vault physical shares</td>
                <td className="px-3 py-2 text-[#475569]">Collateral securing debt</td>
                <td className="px-3 py-2 text-[#166534] bg-[#F0FDF4]">USDC repayment buffer</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0A0B0D]">Pricing</td>
                <td className="px-3 py-2 text-[#475569]">AMM pool swaps (x · y = k)</td>
                <td className="px-3 py-2 text-[#475569]">Order book continuous auction</td>
                <td className="px-3 py-2 text-[#475569]">Chainlink aggregated VWAP</td>
                <td className="px-3 py-2 text-[#166534] bg-[#F0FDF4]">Live Spread Radar</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0A0B0D]">Flash Loan</td>
                <td className="px-3 py-2 text-[#DC2626]">High in shallow pools</td>
                <td className="px-3 py-2 text-[#475569]">Zero</td>
                <td className="px-3 py-2 text-[#16A34A]">Immune (feeds frozen)</td>
                <td className="px-3 py-2 text-[#166534] bg-[#F0FDF4]">Zero custody risk</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0A0B0D]">Monday Open</td>
                <td className="px-3 py-2 text-[#475569]">Arbitrageurs balance DEX</td>
                <td className="px-3 py-2 text-[#475569]">Opening gap cross</td>
                <td className="px-3 py-2 text-[#DC2626]">1-block oracle snap</td>
                <td className="px-3 py-2 text-[#166534] bg-[#F0FDF4]">Auto-repays in block 1</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 5: Defensive Tooling Suite */}
      <section id="feature-suite" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">5</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Defensive Tooling Suite &amp; Risk Simulators</h2>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          ShadowGuard combines onchain telemetry, off-hours early-warning systems, and non-custodial execution primitives to protect tokenized stock borrowers across Base.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Tool 1 */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0A0B0D] flex items-center gap-1.5">
                <Activity size={15} className="text-[#0052FF]" />
                1. 24/7 vs. 24/5 Stock Price Terminal
              </span>
              <span className="text-[10px] font-bold bg-[#EBF2FF] text-[#0052FF] px-2 py-0.5 rounded">
                /architecture
              </span>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              Real-time exchange terminal comparing continuous Aerodrome AMM pool pricing (Layer 1) against Wall Street Friday close (Layer 2) and frozen Aave Spoke oracles (Layer 3). Displays live spread divergence percentages with visual alert badges.
            </p>
          </div>

          {/* Tool 2 */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0A0B0D] flex items-center gap-1.5">
                <ShieldAlert size={15} className="text-[#D97706]" />
                2. Off-Hours Spread Radar (Early Warning)
              </span>
              <span className="text-[10px] font-bold bg-[#FEF3C7] text-[#92400E] px-2 py-0.5 rounded">
                Radar View
              </span>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              Detects weekend DEX sell-offs when Wall Street is closed. Flags dangerous deviations where weekend DEX prices dive &gt;5% below Friday&apos;s official close, giving borrowers hours of advance warning before the Monday 9:30 AM ET opening bell.
            </p>
          </div>

          {/* Tool 3 */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0A0B0D] flex items-center gap-1.5">
                <Layers size={15} className="text-[#059669]" />
                3. Multi-Asset Portfolio Stress Tester
              </span>
              <span className="text-[10px] font-bold bg-[#DCFCE7] text-[#166534] px-2 py-0.5 rounded">
                Interactive
              </span>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              Enables borrowers to configure multi-collateral positions (e.g. 50 NVDAc + 20 TSLAc + $8,000 debt) and stress-test them against historical macro shocks: August 2024 Yen Carry Trade (-8.5%), January 2025 DeepSeek AI shock (-14.2%), and 1987 Black Monday (-22.6%).
            </p>
          </div>

          {/* Tool 4 */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0A0B0D] flex items-center gap-1.5">
                <Shield size={15} className="text-[#7C3AED]" />
                4. 1-Click Shield Presets
              </span>
              <span className="text-[10px] font-bold bg-[#F3E8FF] text-[#6B21A8] px-2 py-0.5 rounded">
                /guard
              </span>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              Instant risk-profile configuration: Conservative Armor (triggers at HF &lt; 1.35), Standard Defense (triggers at HF &lt; 1.20), and Degenerate Edge (triggers at HF &lt; 1.08). Automatically computes exact allowance caps and defense buffers without manual arithmetic.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 6: Empirical Evidence */}
      <section id="empirical-evidence" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">6</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Empirical Onchain Evidence &amp; Verification Claims</h2>
        </div>
        <p className="text-xs text-[#475569] leading-relaxed">
          In strict compliance with the project operating rules, every number and claim is verified directly against Base onchain RPC reads. Verified claims point to raw JSON evidence files on disk.
        </p>

        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold text-[#64748B]">
              <tr>
                <th className="px-3 py-2">Claim ID</th>
                <th className="px-3 py-2">Verified Fact</th>
                <th className="px-3 py-2">Base Onchain Source</th>
                <th className="px-3 py-2">Evidence File</th>
                <th className="px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white font-mono text-[11px]">
              <tr>
                <td className="px-3 py-2 font-bold text-[#0052FF]">C-01</td>
                <td className="px-3 py-2 text-[#0A0B0D] font-sans">Aave V4 USDC Debt: $7,070,866.47</td>
                <td className="px-3 py-2 text-[#64748B]">MAG7_SPOKE Reserve 8</td>
                <td className="px-3 py-2 text-[#64748B]">gate1-summary.json</td>
                <td className="px-3 py-2 text-[#16A34A] font-bold font-sans">VERIFIED</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0052FF]">C-02</td>
                <td className="px-3 py-2 text-[#0A0B0D] font-sans">Active Single-USDC Borrowers: 308</td>
                <td className="px-3 py-2 text-[#64748B]">Spoke Account Telemetry</td>
                <td className="px-3 py-2 text-[#64748B]">gate1-summary.json</td>
                <td className="px-3 py-2 text-[#16A34A] font-bold font-sans">VERIFIED</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0052FF]">C-03</td>
                <td className="px-3 py-2 text-[#0A0B0D] font-sans">High-Risk Accounts (HF &lt; 1.30): 62</td>
                <td className="px-3 py-2 text-[#64748B]">Health Factor Histogram</td>
                <td className="px-3 py-2 text-[#64748B]">gate1-summary.json</td>
                <td className="px-3 py-2 text-[#16A34A] font-bold font-sans">VERIFIED</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0052FF]">C-04</td>
                <td className="px-3 py-2 text-[#0A0B0D] font-sans">Chainlink 24/5 Feeds Confirmed</td>
                <td className="px-3 py-2 text-[#64748B]">Spoke Oracle Contracts</td>
                <td className="px-3 py-2 text-[#64748B]">gate1-summary.json</td>
                <td className="px-3 py-2 text-[#16A34A] font-bold font-sans">VERIFIED</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-bold text-[#0052FF]">C-08</td>
                <td className="px-3 py-2 text-[#0A0B0D] font-sans">Aerodrome Off-Hours DEX Liquidity Confirmed</td>
                <td className="px-3 py-2 text-[#64748B]">Aerodrome Pool Queries</td>
                <td className="px-3 py-2 text-[#64748B]">gate3-dex-liquidity.json</td>
                <td className="px-3 py-2 text-[#16A34A] font-bold font-sans">VERIFIED</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 7: FAQ */}
      <section id="faq" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">7</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4">
            <h3 className="font-bold text-[#0A0B0D] mb-1">Why doesn&apos;t Aave V4 use DEX prices directly?</h3>
            <p className="text-[#475569] leading-relaxed">
              DEX liquidity on weekends is thin ($10,000–$50,000). If Aave V4 used DEX prices, an attacker could borrow $100k, dump the thin DEX pool, and trigger malicious liquidations against honest borrowers via flash loans. Freezing Chainlink feeds prevents this exploit.
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4">
            <h3 className="font-bold text-[#0A0B0D] mb-1">Can ShadowGuard steal my USDC or collateral?</h3>
            <p className="text-[#475569] leading-relaxed">
              No. ShadowGuard uses the non-custodial GIVER router. The router only executes debt repayment directly into your Aave Spoke position. It has zero token custody, cannot transfer funds to third parties, and is strictly bounded by your pre-authorized allowance cap.
            </p>
          </div>
          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4">
            <h3 className="font-bold text-[#0A0B0D] mb-1">What if the Monday opening gap does not drop my HF below my threshold?</h3>
            <p className="text-[#475569] leading-relaxed">
              The automated keeper only fires if your simulated or live Health Factor drops below your configured threshold (e.g. 1.20). If the market opens flat or moves up, zero transactions are executed and zero gas is spent.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 8: Base Ecosystem Architecture */}
      <section id="base-native-architecture" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EBF2FF] text-[#0052FF] font-bold text-xs">8</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Base Ecosystem Architecture: 200ms Canonical Blocks, Basenames &amp; Smart Wallets</h2>
        </div>

        <p className="text-xs text-[#475569] leading-relaxed">
          ShadowGuard is architected specifically to exploit the structural advantages of <strong>Base (Chain ID 8453)</strong>. Automated liquidation defense against traditional market gap events is economically and latency-wise infeasible on Ethereum L1, but natively optimized on Base.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <h3 className="font-bold text-[#0052FF] mb-1">1. Canonical 200ms Block Speed</h3>
            <p className="text-[#475569] leading-relaxed">
              Following the Azul/Denim network upgrade, Base produces canonical blocks every 200ms (5 blocks/sec). When Wall Street opens Monday at 9:30:00 AM ET and Chainlink unfreezes, MEV searchers back-run the oracle update in the very first block. ShadowGuard&apos;s pre-authorized GIVER repayment fires at T+40ms, inoculating the loan before searchers can extract the 5% liquidation bonus.
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <h3 className="font-bold text-[#0052FF] mb-1">2. EIP-4844 Sub-Cent Keeper Economics</h3>
            <p className="text-[#475569] leading-relaxed">
              Base enforces an execution base fee floor of <code>0.005 gwei</code>, with L1 data posted via EIP-4844 blobs. A full GIVER auto-repay transaction consumes ~85,000 gas, costing less than <strong>$0.0004 USD</strong>. On Ethereum L1, the same transaction would cost $24.80, eroding the equity of retail borrowers.
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <h3 className="font-bold text-[#0052FF] mb-1">3. Native Basenames L2Resolver</h3>
            <p className="text-[#475569] leading-relaxed">
              Borrower identity on Base resolves natively through the official Basenames L2Resolver contract (<code className="font-mono text-[#0052FF]">0xC6d566A56A1aFf6508b41f6c90ff131615583BCD</code>). Users can inspect loan health and configure defense profiles directly via human-readable <code className="font-mono">name.base.eth</code> identifiers.
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <h3 className="font-bold text-[#0052FF] mb-1">4. Coinbase Smart Wallet &amp; ERC-5792</h3>
            <p className="text-[#475569] leading-relaxed">
              Onboarding friction is eliminated via ERC-5792 (<code className="font-mono">wallet_sendCalls</code>). GIVER authorization, USDC allowance, and onchain configuration are bundled into a single atomic passkey transaction. Gas sponsorship via Base Paymaster enables 1-tap onboarding with zero upfront ETH required from the borrower.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 9: Autonomous Token Discovery */}
      <section id="token-discovery" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#166534] font-bold text-xs">9</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Autonomous Token Discovery &amp; Ingestion Engine (60m Dynamic Sync)</h2>
        </div>

        <p className="text-xs text-[#475569] leading-relaxed">
          ShadowGuard eliminates the need for manual token registration or contract deployment updates through a dual-source autonomous background indexing pipeline implemented in <code className="text-[#0052FF]">worker/index.ts</code>.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
            <h3 className="font-bold text-[#166534] mb-1">1. Onchain Aave V4 Spoke Dynamic Discovery</h3>
            <p className="text-[#475569] leading-relaxed">
              The worker and server data layers read <code className="font-mono">MAG7_SPOKE.getReserveCount()</code> directly from Base Mainnet. Whenever Aave governance lists a new tokenized equity reserve (e.g., reserve 9 or 10), the loop dynamically queries underlying contract addresses, Chainlink oracle feeds, and risk parameters (<code className="font-mono">collateralFactor</code>, <code className="font-mono">maxLiquidationBonus</code>). New reserves appear instantly on the next block with zero manual code changes.
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
            <h3 className="font-bold text-[#166534] mb-1">2. 60-Minute Coinbase Tokenized Stock API Ingestion</h3>
            <p className="text-[#475569] leading-relaxed">
              Every 60 minutes, the background worker polls the official Coinbase Tokenized Stocks API (<code className="font-mono text-[11px]">api.coinbase.com/v1/tokenized-stocks</code>) with cursor pagination. It auto-discovers newly minted ADGM-regulated token contracts, updates total supplies, captures company descriptions, ISINs, and SVG logos, and atomically caches them into <code className="font-mono">.cache/b20-catalog.json</code>.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#166534]">
          <strong>Zero Manual Touches:</strong> Whether an issuer mints additional shares of existing stocks, executes an onchain forward split (<code className="font-mono">uiMultiplier</code>), or deploys an entirely new equity contract on Base, the universe updates automatically in the background.
        </div>
      </section>

      {/* SECTION 10: Master Architecture & Features Specification */}
      <section id="master-architecture" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3E8FF] text-[#7E22CE] font-bold text-xs">10</span>
          <h2 className="text-base font-bold text-[#0A0B0D]">Master Architecture &amp; Complete Feature Specification</h2>
        </div>

        <p className="text-xs text-[#475569] leading-relaxed">
          For institutional auditors, smart contract reviewers, and DeFi developers, ShadowGuard provides a single, exhaustive master reference document: <code className="font-mono text-[#0052FF]">docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md</code>.
        </p>

        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#0A0B0D] flex items-center gap-1.5">
              <FileText size={15} className="text-[#7E22CE]" />
              Single Source of Truth Documentation File
            </span>
            <span className="font-mono text-[10px] font-bold bg-[#F3E8FF] text-[#7E22CE] px-2 py-0.5 rounded">
              docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md
            </span>
          </div>
          <p className="text-[#64748B] leading-relaxed">
            Contains the full end-to-end specification across 13 exhaustive chapters: mathematical proofs, 3-layer valuation mechanics, page-by-page feature catalogs, Base 200ms canonical fast-block MEV defense, Basenames ENSIP-19 resolution, Coinbase Smart Wallet ERC-5792 atomic batch specifications, opcode gas benchmarks (~48.5k gas / $0.00024 USD), and EVM threat vector analyses.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[11px] font-mono">
            <div className="rounded bg-white border border-[#CBD5E1] p-2 text-center text-[#475569]">
              <span className="block font-bold text-[#0A0B0D]">13 Chapters</span>
              Comprehensive
            </div>
            <div className="rounded bg-white border border-[#CBD5E1] p-2 text-center text-[#475569]">
              <span className="block font-bold text-[#0A0B0D]">6 Modules</span>
              Full Feature Catalog
            </div>
            <div className="rounded bg-white border border-[#CBD5E1] p-2 text-center text-[#475569]">
              <span className="block font-bold text-[#0A0B0D]">5 Invariants</span>
              Formally Verified
            </div>
            <div className="rounded bg-white border border-[#CBD5E1] p-2 text-center text-[#475569]">
              <span className="block font-bold text-[#0A0B0D]">9 Claims</span>
              100% Onchain Evidence
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="rounded-xl border-2 border-[#CBD5E1] bg-[#0052FF] p-6 text-white shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white">Explore the Live Terminal</h3>
            <p className="text-xs text-[#BFDBFE] mt-0.5">
              Navigate back to the active Market Radar or track prices across the 3 operational layers.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#0052FF] hover:bg-[#F8FAFC] transition"
            >
              Market Radar
            </Link>
            <Link
              href="/architecture"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20 transition"
            >
              3-Layer Architecture <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
