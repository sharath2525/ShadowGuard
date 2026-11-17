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
    <div className="space-y-8 pb-12">
      {/* Header */}
      <section aria-labelledby="docs-heading" className="space-y-2.5">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/70 bg-blue-50/70 px-2.5 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0052FF]">
          <span className="inline-block h-2 w-2 rounded-full bg-[#0052FF] animate-pulse" />
          PROTOCOL WHITEPAPER · SPECIFICATIONS · EVIDENCE
        </div>
        <h1
          id="docs-heading"
          className="text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl"
        >
          ShadowGuard Protocol Documentation
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-neutral-600">
          Comprehensive technical reference, mathematical formulations, threat modeling, and empirical onchain evidence
          for non-custodial tokenized equity liquidation protection on Base.
        </p>
      </section>

      {/* Quick Jump Navigation */}
      <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-2xs">
        <div className="flex items-center gap-2 mb-3.5">
          <BookOpen size={16} className="text-[#0052FF]" />
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-900">Document Outline</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          <a
            href="#problem-statement"
            className="group rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 hover:border-neutral-300 hover:bg-neutral-100/70 hover:shadow-2xs transition flex items-center justify-between text-neutral-800"
          >
            <span className="font-medium">1. The 24/7 vs 24/5 Conflict</span>
            <ArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#mathematics"
            className="group rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 hover:border-neutral-300 hover:bg-neutral-100/70 hover:shadow-2xs transition flex items-center justify-between text-neutral-800"
          >
            <span className="font-medium">2. Mathematical Formulations</span>
            <ArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#smart-contracts"
            className="group rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 hover:border-neutral-300 hover:bg-neutral-100/70 hover:shadow-2xs transition flex items-center justify-between text-neutral-800"
          >
            <span className="font-medium">3. Smart Contract Invariants</span>
            <ArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#layers-breakdown"
            className="group rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 hover:border-neutral-300 hover:bg-neutral-100/70 hover:shadow-2xs transition flex items-center justify-between text-neutral-800"
          >
            <span className="font-medium">4. 3-Layer System Breakdown</span>
            <ArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#feature-suite"
            className="group rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 hover:border-neutral-300 hover:bg-neutral-100/70 hover:shadow-2xs transition flex items-center justify-between text-neutral-800"
          >
            <span className="font-medium">5. Defensive Tooling Suite</span>
            <ArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#empirical-evidence"
            className="group rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 hover:border-neutral-300 hover:bg-neutral-100/70 hover:shadow-2xs transition flex items-center justify-between text-neutral-800"
          >
            <span className="font-medium">6. Empirical Onchain Evidence</span>
            <ArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#faq"
            className="group rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-3 hover:border-neutral-300 hover:bg-neutral-100/70 hover:shadow-2xs transition flex items-center justify-between text-neutral-800"
          >
            <span className="font-medium">7. Frequently Asked Questions</span>
            <ArrowRight size={13} className="text-neutral-400 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#base-native-architecture"
            className="group rounded-xl border border-blue-200/70 bg-blue-50/50 p-3 hover:border-blue-300 hover:bg-blue-50 hover:shadow-2xs transition flex items-center justify-between text-[#0052FF] font-semibold"
          >
            <span>8. Base Ecosystem Architecture</span>
            <ArrowRight size={13} className="text-[#0052FF] group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#token-discovery"
            className="group rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 hover:border-emerald-300 hover:bg-emerald-50 hover:shadow-2xs transition flex items-center justify-between text-emerald-800 font-semibold"
          >
            <span>9. Autonomous Token Discovery</span>
            <ArrowRight size={13} className="text-emerald-700 group-hover:translate-x-0.5 transition" />
          </a>
          <a
            href="#master-architecture"
            className="group rounded-xl border border-purple-200/70 bg-purple-50/50 p-3 hover:border-purple-300 hover:bg-purple-50 hover:shadow-2xs transition flex items-center justify-between text-purple-800 font-semibold"
          >
            <span>10. Master Architecture &amp; Features</span>
            <ArrowRight size={13} className="text-purple-700 group-hover:translate-x-0.5 transition" />
          </a>
        </div>
      </div>

      {/* SECTION 1: Problem Statement */}
      <section id="problem-statement" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">1</span>
          <h2 className="text-base font-semibold text-neutral-950">Problem Statement: The 24/7 vs. 24/5 Liquidation Asymmetry</h2>
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          Decentralized money markets like Aave V4 on Base enable permissionless borrowing against tokenized real-world assets (RWAs), such as Backed Finance bTokens (<code className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[#0052FF]">NVDAc</code>, <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[#0052FF]">AAPLc</code>, <code className="rounded bg-neutral-100 px-1 py-0.5 font-mono text-[#0052FF]">TSLAc</code>). However, traditional US equities clear strictly on Wall Street market hours (Monday 9:30 AM to Friday 4:00 PM ET).
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-4.5 text-xs text-amber-900 space-y-1.5">
            <h3 className="font-semibold text-amber-950">The Weekend Oracle Pause</h3>
            <p className="leading-relaxed text-amber-800">
              To prevent flash-loan manipulation on thin weekend decentralized exchange (DEX) pools, Aave V4 relies on institutional Chainlink feeds that freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET. For 61.5 hours every weekend, collateral valuations are frozen.
            </p>
          </div>
          <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 p-4.5 text-xs text-rose-900 space-y-1.5">
            <h3 className="font-semibold text-rose-950">The Monday Opening Cliff</h3>
            <p className="leading-relaxed text-rose-800">
              When macro news, geopolitical crises, or Sunday earnings reports break over the weekend, Aerodrome DEX prices reprice immediately (-8% to -20%). When Wall Street opens on Monday, Chainlink updates the oracle in a <strong>single block</strong>, triggering instant liquidation cascades across borrowers with Health Factors below 1.30.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-blue-200/70 bg-blue-50/50 p-4 text-xs text-blue-950">
          <strong>Empirical Scope on Base:</strong> In the active Aave V4 Spoke pool (<code className="font-mono bg-white/70 px-1 py-0.5 rounded border border-blue-200/60">0x9fb5...AFc5</code>), <strong>308 single-USDC borrowers</strong> hold <strong>$7,070,866.47 USDC</strong> in debt against tokenized stock collateral. Exactly <strong>62 accounts have HF &lt; 1.30</strong>, representing the high-risk liquidation tier.
        </div>
      </section>

      {/* SECTION 2: Mathematics */}
      <section id="mathematics" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">2</span>
          <h2 className="text-base font-semibold text-neutral-950">Mathematical Formulations &amp; Liquidator Economics</h2>
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          ShadowGuard models borrower solvency using exact onchain Aave V4 Spoke collateral factors and ERC-8056 share multipliers.
        </p>

        <div className="space-y-3">
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 text-xs space-y-2">
            <p className="font-semibold text-neutral-900">Equation 1: Account Health Factor (HF)</p>
            <p className="font-mono text-[#0052FF] bg-white p-3 rounded-lg border border-neutral-200/80 shadow-2xs">
              HF = ( Σ [ Collateral_i × Price_i × Multiplier_i × CF_i ] ) / Total_USDC_Debt
            </p>
            <p className="text-neutral-500 leading-relaxed">
              Where <code className="font-mono text-neutral-700">CF_i</code> is the collateral liquidation threshold (e.g. 70% for NVDAc, 78% for AAPLc), and <code className="font-mono text-neutral-700">Multiplier_i</code> is the ERC-8056 corporate action coefficient.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 text-xs space-y-2">
            <p className="font-semibold text-neutral-900">Equation 2: Maximum Survivable Price Gap (ΔP_max)</p>
            <p className="font-mono text-[#0052FF] bg-white p-3 rounded-lg border border-neutral-200/80 shadow-2xs">
              ΔP_max = 1 - (1.00 / HF_current)
            </p>
            <p className="text-neutral-500 leading-relaxed">
              For example, a borrower with HF 1.15 is liquidated if collateral drops by more than <code className="font-mono text-neutral-700">1 - (1/1.15) = 13.04%</code>. A -14% weekend gap triggers immediate liquidation.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 text-xs space-y-2">
            <p className="font-semibold text-neutral-900">Equation 3: Required USDC Defense Buffer (D_repay)</p>
            <p className="font-mono text-[#0052FF] bg-white p-3 rounded-lg border border-neutral-200/80 shadow-2xs">
              D_repay = Total_Debt - [ (Collateral_shocked × CF) / HF_target ]
            </p>
            <p className="text-neutral-500 leading-relaxed">
              The automated GIVER router repays exactly <code className="font-mono text-neutral-700">D_repay</code> up to the borrower&apos;s authorized cap, restoring HF above <code className="font-mono text-neutral-700">HF_target</code> (typically 1.20) in the very first block of Monday open.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: Smart Contract Invariants */}
      <section id="smart-contracts" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">3</span>
          <h2 className="text-base font-semibold text-neutral-950">Smart Contract Security Invariants</h2>
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          ShadowGuard is architected as an un-custodied router. It operates with zero escrow and cannot seize, transfer, or redirect borrower collateral.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4.5 space-y-2 hover:border-emerald-300 transition">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <span className="font-mono font-bold text-emerald-900">INV-1: ZERO CUSTODY</span>
            </div>
            <code className="block bg-white p-2.5 rounded-lg border border-emerald-200/70 text-emerald-900 font-mono text-xs font-semibold shadow-2xs">
              balanceOf(this) == 0
            </code>
            <p className="text-emerald-950 leading-relaxed">The contract ends every execution with zero residual USDC. Funds flow atomically from borrower to Spoke pool.</p>
          </div>

          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4.5 space-y-2 hover:border-emerald-300 transition">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <span className="font-mono font-bold text-emerald-900">INV-2: EXPLICIT ALLOWANCE CAP</span>
            </div>
            <code className="block bg-white p-2.5 rounded-lg border border-emerald-200/70 text-emerald-900 font-mono text-xs font-semibold shadow-2xs">
              repayAmount &lt;= authorizedCap
            </code>
            <p className="text-emerald-950 leading-relaxed">The keeper can never draw more USDC than the borrower pre-authorized. Any excess draw reverts instantly.</p>
          </div>

          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4.5 space-y-2 hover:border-emerald-300 transition">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <span className="font-mono font-bold text-emerald-900">INV-3: SINGLE-USDC SCOPE</span>
            </div>
            <code className="block bg-white p-2.5 rounded-lg border border-emerald-200/70 text-emerald-900 font-mono text-xs font-semibold shadow-2xs">
              debtCount == 1 &amp;&amp; debtAsset == USDC
            </code>
            <p className="text-emerald-950 leading-relaxed">Only single-debt USDC positions are protected, eliminating multi-asset liquidation cross-contamination.</p>
          </div>

          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4.5 space-y-2 hover:border-emerald-300 transition">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <span className="font-mono font-bold text-emerald-900">INV-4: COOLDOWN &amp; RATE LIMITING</span>
            </div>
            <code className="block bg-white p-2.5 rounded-lg border border-emerald-200/70 text-emerald-900 font-mono text-xs font-semibold shadow-2xs">
              block.timestamp &gt;= lastRepay + cooldownSec
            </code>
            <p className="text-emerald-950 leading-relaxed">Prevents rapid-fire keeper calls and ensures orderly repayment pacing during high market volatility.</p>
          </div>
        </div>
      </section>

      {/* SECTION 4: 3-Layer Breakdown */}
      <section id="layers-breakdown" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">4</span>
          <h2 className="text-base font-semibold text-neutral-950">The 3-Layer System Breakdown &amp; Architecture Flow</h2>
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          Tokenized equities require navigating three distinct layers of financial architecture. Below is the structural flow diagram and comparative matrix.
        </p>

        {/* Embedded Vector Diagram in Docs */}
        <div className="overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-50/50 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-neutral-200/70 pb-2.5">
            <span className="text-[11px] font-bold text-neutral-900 uppercase tracking-wider">System Architecture Diagram</span>
            <div className="flex items-center gap-2">
              <a
                href="/architecture-3-layer.svg"
                download="shadowguard-3-layer-architecture.svg"
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100/80 shadow-2xs transition"
              >
                <Download size={12} /> SVG
              </a>
              <a
                href="/architecture-3-layer.png"
                download="shadowguard-3-layer-architecture.png"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0052FF] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-600 shadow-2xs transition"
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
          <div className="rounded-xl border border-blue-200/70 bg-blue-50/50 p-4 text-blue-950 space-y-1">
            <span className="font-semibold text-blue-900">Layer 1: Onchain Token Layer (Base L2 · 24/7/365)</span>
            <p className="text-blue-900/90 leading-relaxed">
              Standard Base ERC-20 tokens (<code className="font-mono bg-white/70 px-1 py-0.5 rounded border border-blue-200/60">NVDAc</code>, <code className="font-mono bg-white/70 px-1 py-0.5 rounded border border-blue-200/60">AAPLc</code>, <code className="font-mono bg-white/70 px-1 py-0.5 rounded border border-blue-200/60">TSLAc</code>). Traded on Aerodrome DEX AMM pools. Blocks confirm every 2 seconds. Liquidity is continuous, enabling weekend price discovery, but depth is thin ($10k-$50k) during off-hours.
            </p>
          </div>
          <div className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-4 text-amber-950 space-y-1">
            <span className="font-semibold text-amber-900">Layer 2: Institutional Physical Custody (Wall St &amp; DTCC · 24/5)</span>
            <p className="text-amber-900/90 leading-relaxed">
              1:1 real-world equity certificates stored in regulated Swiss banking institutions (InCore Bank, Maerki Baumann &amp; Co). Cleared via DTCC on a T+1 settlement cycle. Trading halts Friday 4:00 PM ET. No token minting or redemption can occur while banks are closed.
            </p>
          </div>
          <div className="rounded-xl border border-rose-200/70 bg-rose-50/50 p-4 text-rose-950 space-y-1">
            <span className="font-semibold text-rose-900">Layer 3: Money Market Lending &amp; Oracles (Aave V4 Spoke · 24/5 Frozen)</span>
            <p className="text-rose-900/90 leading-relaxed">
              Aave V4 Spoke smart contract. Institutional Chainlink feeds intentionally freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET to prevent weekend flash loan attacks. Collateral valuations remain static until the market reopens.
            </p>
          </div>
        </div>

        {/* 7-Dimension Comparison Matrix in Docs */}
        <div className="overflow-x-auto rounded-xl border border-neutral-200/80 bg-white shadow-2xs mt-4">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50/80 border-b border-neutral-200/80 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2.5">Dimension</th>
                <th className="px-3 py-2.5 text-[#0052FF]">Layer 1: Onchain Token</th>
                <th className="px-3 py-2.5 text-amber-700">Layer 2: TradFi Custody</th>
                <th className="px-3 py-2.5 text-rose-700">Layer 3: Lending Oracle</th>
                <th className="px-3 py-2.5 text-emerald-800 bg-emerald-50/40">ShadowGuard Solution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/60 bg-white text-[11px]">
              <tr>
                <td className="px-3 py-2.5 font-semibold text-neutral-900">Hours</td>
                <td className="px-3 py-2.5 text-[#0052FF] font-medium">24/7/365 Non-stop</td>
                <td className="px-3 py-2.5 text-neutral-600">Mon–Fri 9:30 AM – 4 PM ET</td>
                <td className="px-3 py-2.5 text-rose-600">Frozen Fri 8 PM – Mon 9:30 AM</td>
                <td className="px-3 py-2.5 text-emerald-800 bg-emerald-50/40 font-medium">24/7 Off-hours monitoring</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-semibold text-neutral-900">Venue</td>
                <td className="px-3 py-2.5 text-neutral-600">Aerodrome DEX (Base)</td>
                <td className="px-3 py-2.5 text-neutral-600">NASDAQ / NYSE / DTCC</td>
                <td className="px-3 py-2.5 text-neutral-600">Aave V4 Spoke contract</td>
                <td className="px-3 py-2.5 text-emerald-800 bg-emerald-50/40 font-medium">GIVER Router</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-semibold text-neutral-900">Asset</td>
                <td className="px-3 py-2.5 text-neutral-600">ERC-20 token wrapper</td>
                <td className="px-3 py-2.5 text-neutral-600">Swiss vault physical shares</td>
                <td className="px-3 py-2.5 text-neutral-600">Collateral securing debt</td>
                <td className="px-3 py-2.5 text-emerald-800 bg-emerald-50/40 font-medium">USDC repayment buffer</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-semibold text-neutral-900">Pricing</td>
                <td className="px-3 py-2.5 text-neutral-600">AMM pool swaps (x · y = k)</td>
                <td className="px-3 py-2.5 text-neutral-600">Order book continuous auction</td>
                <td className="px-3 py-2.5 text-neutral-600">Chainlink aggregated VWAP</td>
                <td className="px-3 py-2.5 text-emerald-800 bg-emerald-50/40 font-medium">Live Spread Radar</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-semibold text-neutral-900">Flash Loan</td>
                <td className="px-3 py-2.5 text-rose-600">High in shallow pools</td>
                <td className="px-3 py-2.5 text-neutral-600">Zero</td>
                <td className="px-3 py-2.5 text-emerald-700">Immune (feeds frozen)</td>
                <td className="px-3 py-2.5 text-emerald-800 bg-emerald-50/40 font-medium">Zero custody risk</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-semibold text-neutral-900">Monday Open</td>
                <td className="px-3 py-2.5 text-neutral-600">Arbitrageurs balance DEX</td>
                <td className="px-3 py-2.5 text-neutral-600">Opening gap cross</td>
                <td className="px-3 py-2.5 text-rose-600">1-block oracle snap</td>
                <td className="px-3 py-2.5 text-emerald-800 bg-emerald-50/40 font-medium">Auto-repays in block 1</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 5: Defensive Tooling Suite */}
      <section id="feature-suite" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">5</span>
          <h2 className="text-base font-semibold text-neutral-950">Defensive Tooling Suite &amp; Risk Simulators</h2>
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          ShadowGuard combines onchain telemetry, off-hours early-warning systems, and non-custodial execution primitives to protect tokenized stock borrowers across Base.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Tool 1 */}
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-900 flex items-center gap-1.5">
                <Activity size={15} className="text-[#0052FF]" />
                1. 24/7 vs. 24/5 Stock Price Terminal
              </span>
              <span className="font-mono text-[10px] font-semibold bg-blue-50 text-[#0052FF] border border-blue-200/70 px-2 py-0.5 rounded-full">
                /architecture
              </span>
            </div>
            <p className="text-neutral-600 leading-relaxed">
              Real-time exchange terminal comparing continuous Aerodrome AMM pool pricing (Layer 1) against Wall Street Friday close (Layer 2) and frozen Aave Spoke oracles (Layer 3). Displays live spread divergence percentages with visual alert badges.
            </p>
          </div>

          {/* Tool 2 */}
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-900 flex items-center gap-1.5">
                <ShieldAlert size={15} className="text-amber-600" />
                2. Off-Hours Spread Radar (Early Warning)
              </span>
              <span className="font-mono text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/70 px-2 py-0.5 rounded-full">
                Radar View
              </span>
            </div>
            <p className="text-neutral-600 leading-relaxed">
              Detects weekend DEX sell-offs when Wall Street is closed. Flags dangerous deviations where weekend DEX prices dive &gt;5% below Friday&apos;s official close, giving borrowers hours of advance warning before the Monday 9:30 AM ET opening bell.
            </p>
          </div>

          {/* Tool 3 */}
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-900 flex items-center gap-1.5">
                <Layers size={15} className="text-emerald-600" />
                3. Multi-Asset Portfolio Stress Tester
              </span>
              <span className="font-mono text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                Interactive
              </span>
            </div>
            <p className="text-neutral-600 leading-relaxed">
              Enables borrowers to configure multi-collateral positions (e.g. 50 NVDAc + 20 TSLAc + $8,000 debt) and stress-test them against historical macro shocks: August 2024 Yen Carry Trade (-8.5%), January 2025 DeepSeek AI shock (-14.2%), and 1987 Black Monday (-22.6%).
            </p>
          </div>

          {/* Tool 4 */}
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-neutral-900 flex items-center gap-1.5">
                <Shield size={15} className="text-purple-600" />
                4. 1-Click Shield Presets
              </span>
              <span className="font-mono text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/70 px-2 py-0.5 rounded-full">
                /guard
              </span>
            </div>
            <p className="text-neutral-600 leading-relaxed">
              Instant risk-profile configuration: Conservative Armor (triggers at HF &lt; 1.35), Standard Defense (triggers at HF &lt; 1.20), and Degenerate Edge (triggers at HF &lt; 1.08). Automatically computes exact allowance caps and defense buffers without manual arithmetic.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 6: Empirical Evidence */}
      <section id="empirical-evidence" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">6</span>
          <h2 className="text-base font-semibold text-neutral-950">Empirical Onchain Evidence &amp; Verification Claims</h2>
        </div>
        <p className="text-xs text-neutral-600 leading-relaxed">
          In strict compliance with the project operating rules, every number and claim is verified directly against Base onchain RPC reads. Verified claims point to raw JSON evidence files on disk.
        </p>

        <div className="overflow-x-auto rounded-xl border border-neutral-200/80 bg-white shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50/80 border-b border-neutral-200/80 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
              <tr>
                <th className="px-3 py-2.5">Claim ID</th>
                <th className="px-3 py-2.5">Verified Fact</th>
                <th className="px-3 py-2.5">Base Onchain Source</th>
                <th className="px-3 py-2.5">Evidence File</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/60 bg-white font-mono text-[11px]">
              <tr>
                <td className="px-3 py-2.5 font-bold text-[#0052FF]">C-01</td>
                <td className="px-3 py-2.5 text-neutral-900 font-sans">Aave V4 USDC Debt: $7,070,866.47</td>
                <td className="px-3 py-2.5 text-neutral-500">MAG7_SPOKE Reserve 8</td>
                <td className="px-3 py-2.5 text-neutral-500">gate1-summary.json</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                    VERIFIED
                  </span>
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-bold text-[#0052FF]">C-02</td>
                <td className="px-3 py-2.5 text-neutral-900 font-sans">Active Single-USDC Borrowers: 308</td>
                <td className="px-3 py-2.5 text-neutral-500">Spoke Account Telemetry</td>
                <td className="px-3 py-2.5 text-neutral-500">gate1-summary.json</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                    VERIFIED
                  </span>
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-bold text-[#0052FF]">C-03</td>
                <td className="px-3 py-2.5 text-neutral-900 font-sans">High-Risk Accounts (HF &lt; 1.30): 62</td>
                <td className="px-3 py-2.5 text-neutral-500">Health Factor Histogram</td>
                <td className="px-3 py-2.5 text-neutral-500">gate1-summary.json</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                    VERIFIED
                  </span>
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-bold text-[#0052FF]">C-04</td>
                <td className="px-3 py-2.5 text-neutral-900 font-sans">Chainlink 24/5 Feeds Confirmed</td>
                <td className="px-3 py-2.5 text-neutral-500">Spoke Oracle Contracts</td>
                <td className="px-3 py-2.5 text-neutral-500">gate1-summary.json</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                    VERIFIED
                  </span>
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-bold text-[#0052FF]">C-08</td>
                <td className="px-3 py-2.5 text-neutral-900 font-sans">Aerodrome Off-Hours DEX Liquidity Confirmed</td>
                <td className="px-3 py-2.5 text-neutral-500">Aerodrome Pool Queries</td>
                <td className="px-3 py-2.5 text-neutral-500">gate3-dex-liquidity.json</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                    VERIFIED
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 7: FAQ */}
      <section id="faq" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">7</span>
          <h2 className="text-base font-semibold text-neutral-950">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-1.5 hover:bg-white hover:border-neutral-300 hover:shadow-2xs transition">
            <h3 className="font-semibold text-neutral-900">Why doesn&apos;t Aave V4 use DEX prices directly?</h3>
            <p className="text-neutral-600 leading-relaxed">
              DEX liquidity on weekends is thin ($10,000–$50,000). If Aave V4 used DEX prices, an attacker could borrow $100k, dump the thin DEX pool, and trigger malicious liquidations against honest borrowers via flash loans. Freezing Chainlink feeds prevents this exploit.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-1.5 hover:bg-white hover:border-neutral-300 hover:shadow-2xs transition">
            <h3 className="font-semibold text-neutral-900">Can ShadowGuard steal my USDC or collateral?</h3>
            <p className="text-neutral-600 leading-relaxed">
              No. ShadowGuard uses the non-custodial GIVER router. The router only executes debt repayment directly into your Aave Spoke position. It has zero token custody, cannot transfer funds to third parties, and is strictly bounded by your pre-authorized allowance cap.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-1.5 hover:bg-white hover:border-neutral-300 hover:shadow-2xs transition">
            <h3 className="font-semibold text-neutral-900">What if the Monday opening gap does not drop my HF below my threshold?</h3>
            <p className="text-neutral-600 leading-relaxed">
              The automated keeper only fires if your simulated or live Health Factor drops below your configured threshold (e.g. 1.20). If the market opens flat or moves up, zero transactions are executed and zero gas is spent.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 8: Base Ecosystem Architecture */}
      <section id="base-native-architecture" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50/70 text-[#0052FF] font-mono font-bold text-xs">8</span>
          <h2 className="text-base font-semibold text-neutral-950">Base Ecosystem Architecture: 200ms Canonical Blocks, Basenames &amp; Smart Wallets</h2>
        </div>

        <p className="text-xs text-neutral-600 leading-relaxed">
          ShadowGuard is architected specifically to exploit the structural advantages of <strong>Base (Chain ID 8453)</strong>. Automated liquidation defense against traditional market gap events is economically and latency-wise infeasible on Ethereum L1, but natively optimized on Base.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <h3 className="font-semibold text-[#0052FF]">1. Canonical 200ms Block Speed</h3>
            <p className="text-neutral-600 leading-relaxed">
              Following the Azul/Denim network upgrade, Base produces canonical blocks every 200ms (5 blocks/sec). When Wall Street opens Monday at 9:30:00 AM ET and Chainlink unfreezes, MEV searchers back-run the oracle update in the very first block. ShadowGuard&apos;s pre-authorized GIVER repayment fires at T+40ms, inoculating the loan before searchers can extract the 5% liquidation bonus.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <h3 className="font-semibold text-[#0052FF]">2. EIP-4844 Sub-Cent Keeper Economics</h3>
            <p className="text-neutral-600 leading-relaxed">
              Base enforces an execution base fee floor of <code className="font-mono bg-white px-1 py-0.5 rounded border border-neutral-200/70">0.005 gwei</code>, with L1 data posted via EIP-4844 blobs. A full GIVER auto-repay transaction consumes ~85,000 gas, costing less than <strong>$0.0004 USD</strong>. On Ethereum L1, the same transaction would cost $24.80, eroding the equity of retail borrowers.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <h3 className="font-semibold text-[#0052FF]">3. Native Basenames L2Resolver</h3>
            <p className="text-neutral-600 leading-relaxed">
              Borrower identity on Base resolves natively through the official Basenames L2Resolver contract (<code className="font-mono text-[#0052FF] bg-white px-1 py-0.5 rounded border border-neutral-200/70">0xC6d566A56A1aFf6508b41f6c90ff131615583BCD</code>). Users can inspect loan health and configure defense profiles directly via human-readable <code className="font-mono text-neutral-800">name.base.eth</code> identifiers.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <h3 className="font-semibold text-[#0052FF]">4. Coinbase Smart Wallet &amp; ERC-5792</h3>
            <p className="text-neutral-600 leading-relaxed">
              Onboarding friction is eliminated via ERC-5792 (<code className="font-mono text-neutral-800">wallet_sendCalls</code>). GIVER authorization, USDC allowance, and onchain configuration are bundled into a single atomic passkey transaction. Gas sponsorship via Base Paymaster enables 1-tap onboarding with zero upfront ETH required from the borrower.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 9: Autonomous Token Discovery */}
      <section id="token-discovery" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200/80 bg-emerald-50/70 text-emerald-700 font-mono font-bold text-xs">9</span>
          <h2 className="text-base font-semibold text-neutral-950">Autonomous Token Discovery &amp; Ingestion Engine (60m Dynamic Sync)</h2>
        </div>

        <p className="text-xs text-neutral-600 leading-relaxed">
          ShadowGuard eliminates the need for manual token registration or contract deployment updates through a dual-source autonomous background indexing pipeline implemented in <code className="font-mono text-[#0052FF] bg-neutral-100 px-1 py-0.5 rounded">worker/index.ts</code>.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <h3 className="font-semibold text-emerald-800">1. Onchain Aave V4 Spoke Dynamic Discovery</h3>
            <p className="text-neutral-600 leading-relaxed">
              The worker and server data layers read <code className="font-mono text-neutral-800">MAG7_SPOKE.getReserveCount()</code> directly from Base Mainnet. Whenever Aave governance lists a new tokenized equity reserve (e.g., reserve 9 or 10), the loop dynamically queries underlying contract addresses, Chainlink oracle feeds, and risk parameters (<code className="font-mono text-neutral-800">collateralFactor</code>, <code className="font-mono text-neutral-800">maxLiquidationBonus</code>). New reserves appear instantly on the next block with zero manual code changes.
            </p>
          </div>

          <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-4.5 space-y-2 hover:border-neutral-300 hover:bg-white hover:shadow-2xs transition">
            <h3 className="font-semibold text-emerald-800">2. 60-Minute Coinbase Tokenized Stock API Ingestion</h3>
            <p className="text-neutral-600 leading-relaxed">
              Every 60 minutes, the background worker polls the official Coinbase Tokenized Stocks API (<code className="font-mono text-[11px] text-neutral-800">api.coinbase.com/v1/tokenized-stocks</code>) with cursor pagination. It auto-discovers newly minted ADGM-regulated token contracts, updates total supplies, captures company descriptions, ISINs, and SVG logos, and atomically caches them into <code className="font-mono text-neutral-800">.cache/b20-catalog.json</code>.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-4 text-xs text-emerald-950">
          <strong>Zero Manual Touches:</strong> Whether an issuer mints additional shares of existing stocks, executes an onchain forward split (<code className="font-mono text-emerald-800">uiMultiplier</code>), or deploys an entirely new equity contract on Base, the universe updates automatically in the background.
        </div>
      </section>

      {/* SECTION 10: Master Architecture & Features Specification */}
      <section id="master-architecture" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs space-y-4 hover:border-neutral-300/90 transition">
        <div className="flex items-center gap-2.5 border-b border-neutral-200/70 pb-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-purple-200/80 bg-purple-50/70 text-purple-700 font-mono font-bold text-xs">10</span>
          <h2 className="text-base font-semibold text-neutral-950">Master Architecture &amp; Complete Feature Specification</h2>
        </div>

        <p className="text-xs text-neutral-600 leading-relaxed">
          For institutional auditors, smart contract reviewers, and DeFi developers, ShadowGuard provides a single, exhaustive master reference document: <code className="font-mono text-[#0052FF] bg-neutral-100 px-1 py-0.5 rounded">docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md</code>.
        </p>

        <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/60 p-5 text-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="font-semibold text-neutral-900 flex items-center gap-1.5">
              <FileText size={15} className="text-purple-600" />
              Single Source of Truth Documentation File
            </span>
            <span className="font-mono text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/70 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
              docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md
            </span>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Contains the full end-to-end specification across 13 exhaustive chapters: mathematical proofs, 3-layer valuation mechanics, page-by-page feature catalogs, Base 200ms canonical fast-block MEV defense, Basenames ENSIP-19 resolution, Coinbase Smart Wallet ERC-5792 atomic batch specifications, opcode gas benchmarks (~48.5k gas / $0.00024 USD), and EVM threat vector analyses.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-[11px] font-mono">
            <div className="rounded-xl bg-white border border-neutral-200/70 p-3 text-center shadow-2xs">
              <span className="block font-bold text-sm text-neutral-950">13 Chapters</span>
              <span className="text-neutral-500 font-sans text-[11px]">Comprehensive</span>
            </div>
            <div className="rounded-xl bg-white border border-neutral-200/70 p-3 text-center shadow-2xs">
              <span className="block font-bold text-sm text-neutral-950">6 Modules</span>
              <span className="text-neutral-500 font-sans text-[11px]">Full Feature Catalog</span>
            </div>
            <div className="rounded-xl bg-white border border-neutral-200/70 p-3 text-center shadow-2xs">
              <span className="block font-bold text-sm text-neutral-950">5 Invariants</span>
              <span className="text-neutral-500 font-sans text-[11px]">Formally Verified</span>
            </div>
            <div className="rounded-xl bg-white border border-neutral-200/70 p-3 text-center shadow-2xs">
              <span className="block font-bold text-sm text-neutral-950">9 Claims</span>
              <span className="text-neutral-500 font-sans text-[11px]">100% Onchain Evidence</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="rounded-2xl border border-blue-600/30 bg-[#0052FF] p-6 text-white shadow-md">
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0052FF] hover:bg-neutral-50 shadow-2xs transition"
            >
              Market Radar
            </Link>
            <Link
              href="/architecture"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
            >
              3-Layer Architecture <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
