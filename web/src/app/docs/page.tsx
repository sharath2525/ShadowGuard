import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  Shield,
  ShieldAlert,
} from 'lucide-react';
import { AlexWalkthroughGuide } from '@/components/AlexWalkthroughGuide';

export const dynamic = 'force-dynamic';

export default function DocsPage() {
  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* ── Header matching Market Radar ──────────────────────────────────── */}
      <section aria-labelledby="docs-heading" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              BASE 8453
            </span>
            <span className="rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#15120F] shadow-[2px_2px_0_#15120F]">
              PROTOCOL WHITEPAPER · SPECIFICATIONS · EVIDENCE
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E9A52] shadow-[2px_2px_0_#15120F]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0E9A52]" />
              9 Onchain Claims Verified
            </span>
          </div>
          <h1 id="docs-heading" className="mt-2 text-2xl font-bold tracking-tight text-[#15120F] sm:text-3xl">
            ShadowGuard Protocol Documentation
          </h1>
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-[#6D6558]">
            Comprehensive technical reference, mathematical formulations, threat modeling, and empirical onchain evidence for non-custodial tokenized equity liquidation protection on Base.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <a
            href="#alex-guide"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-3.5 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
          >
            <BookOpen size={14} />
            <span>Interactive Alex Guide ↓</span>
          </a>
          <Link
            href="/security"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-3.5 py-2 text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F] hover:bg-[#FBF3E1] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]"
          >
            <Shield size={14} className="text-[#0000FF]" />
            <span>Security Workstation →</span>
          </Link>
        </div>
      </section>

      {/* ── Quick Jump Document Outline ───────────────────────────────────── */}
      <section aria-label="Document Outline" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-5 shadow-[2px_2px_0_#15120F]">
        <div className="mb-4 flex items-center gap-2 border-b border-[#E6DAC4] pb-3">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            <BookOpen size={14} />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-[#15120F]">Document Outline</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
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
            { href: '#alex-guide', label: '11. Interactive Guide: Alex Story & Math', accent: 'blue' },
          ].map(({ href, label, accent }) => (
            <a
              key={href}
              href={href}
              data-testid={`docs-nav-${href.slice(1)}`}
              className={`group flex items-center justify-between rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] px-3.5 py-2.5 font-bold shadow-[2px_2px_0_#15120F] transition-all duration-200 ease-out hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                accent === 'green'
                  ? 'text-[#0E9A52]'
                  : accent === 'blue'
                  ? 'text-[#0000FF]'
                  : 'text-[#15120F]'
              }`}
            >
              <span>{label}</span>
              <ArrowRight
                size={13}
                className="shrink-0 opacity-70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
              />
            </a>
          ))}
        </div>
      </section>

      {/* ── SECTION 1: Problem Statement ──────────────────────────────────── */}
      <section
        id="problem-statement"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            1
          </span>
          <h2 className="text-base font-bold text-[#15120F]">
            Problem Statement: The 24/7 vs. 24/5 Liquidation Asymmetry
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#6D6558]">
          Decentralized money markets like Aave V4 on Base enable permissionless borrowing against tokenized real-world equities, such as Coinbase ADGM-regulated B20 stock tokens (
          <code className="rounded border border-[#15120F]/25 bg-[#FBF3E1] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
            NVDAc
          </code>
          ,{' '}
          <code className="rounded border border-[#15120F]/25 bg-[#FBF3E1] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
            AAPLc
          </code>
          ,{' '}
          <code className="rounded border border-[#15120F]/25 bg-[#FBF3E1] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
            TSLAc
          </code>
          ). However, traditional US equities clear strictly on Wall Street market hours (Monday 9:30 AM to Friday 4:00 PM ET).
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5 rounded-xl border-2 border-[#15120F] bg-[#FFC83D]/20 p-5 text-xs shadow-[2px_2px_0_#15120F]">
            <h3 className="font-bold text-[#9E6A00]">The Weekend Oracle Pause</h3>
            <p className="leading-relaxed text-[#15120F]">
              To prevent flash-loan manipulation on thin weekend decentralized exchange (DEX) pools, Aave V4 relies on institutional Chainlink feeds that freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET. For 61.5 hours every weekend, collateral valuations are frozen.
            </p>
          </div>
          <div className="space-y-1.5 rounded-xl border-2 border-[#15120F] bg-[#E0353A]/10 p-5 text-xs shadow-[2px_2px_0_#15120F]">
            <h3 className="font-bold text-[#E0353A]">The Monday Opening Cliff</h3>
            <p className="leading-relaxed text-[#15120F]">
              When macro news, geopolitical crises, or Sunday earnings reports break over the weekend, Aerodrome DEX prices reprice immediately (-8% to -20%). When Wall Street opens on Monday, Chainlink updates the oracle in a <strong>single block</strong>, triggering instant liquidation cascades across borrowers with Health Factors below 1.30.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-4 text-xs leading-relaxed text-[#15120F]">
          <strong>Empirical Scope on Base (Nov 12, 2026 Snapshot):</strong> On Aave V4{' '}
          <code className="rounded border border-[#15120F]/25 bg-[#FFFAF0] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
            MAG7_SPOKE (0x1790…7B8D)
          </code>
          , <strong>308 single-USDC borrowers</strong> held <strong className="font-mono tabular-nums">$7,070,866.47 USDC</strong> in Reserve 7 debt against tokenized stock collateral, with <strong>62 accounts below HF 1.30</strong>.
        </div>
      </section>

      {/* ── SECTION 2: Mathematics ────────────────────────────────────────── */}
      <section
        id="mathematics"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            2
          </span>
          <h2 className="text-base font-bold text-[#15120F]">
            Mathematical Formulations &amp; Liquidator Economics
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#6D6558]">
          ShadowGuard models borrower solvency using exact onchain Aave V4 Spoke collateral factors and ERC-8056 share multipliers.
        </p>

        <div className="space-y-3">
          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5 text-xs">
            <p className="font-bold text-[#15120F]">Equation 1: Account Health Factor (HF)</p>
            <p className="rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] p-3 font-mono font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              HF = ( Σ [ Collateral_i × Price_i × Multiplier_i × CF_i ] ) / Total_USDC_Debt
            </p>
            <p className="leading-relaxed text-[#6D6558]">
              Where <code className="font-mono font-bold text-[#15120F]">CF_i</code> is the collateral liquidation threshold (e.g. 70% for NVDAc, 78% for AAPLc), and{' '}
              <code className="font-mono font-bold text-[#15120F]">Multiplier_i</code> is the ERC-8056 corporate action coefficient.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5 text-xs">
            <p className="font-bold text-[#15120F]">Equation 2: Maximum Survivable Price Gap (ΔP_max)</p>
            <p className="rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] p-3 font-mono font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              ΔP_max = 1 - (1.00 / HF_current)
            </p>
            <p className="leading-relaxed text-[#6D6558]">
              For example, a borrower with HF 1.15 is liquidated if collateral drops by more than{' '}
              <code className="font-mono font-bold text-[#15120F]">1 - (1/1.15) = 13.04%</code>. A -14% weekend gap triggers immediate liquidation.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5 text-xs">
            <p className="font-bold text-[#15120F]">Equation 3: Required USDC Defense Buffer (D_repay)</p>
            <p className="rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] p-3 font-mono font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              D_repay = Total_Debt - [ (Collateral_shocked × CF) / HF_target ]
            </p>
            <p className="leading-relaxed text-[#6D6558]">
              The automated GIVER router repays exactly <code className="font-mono font-bold text-[#15120F]">D_repay</code> up to the borrower&apos;s authorized cap, restoring HF above{' '}
              <code className="font-mono font-bold text-[#15120F]">HF_target</code> (typically 1.20) in the very first block of Monday open.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 3: Smart Contract Invariants ──────────────────────────── */}
      <section
        id="smart-contracts"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            3
          </span>
          <h2 className="text-base font-bold text-[#15120F]">Smart Contract Security Invariants</h2>
        </div>
        <p className="text-xs leading-relaxed text-[#6D6558]">
          ShadowGuard is architected as an un-custodied router. It operates with zero escrow and cannot seize, transfer, or redirect borrower collateral.
        </p>

        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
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
            <div
              key={title}
              className="space-y-2.5 rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-5 shadow-[2px_2px_0_#15120F]"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-[#0E9A52]" />
                <span className="font-mono font-bold text-[#0E9A52]">{title}</span>
              </div>
              <code className="block rounded-lg border border-[#15120F]/25 bg-[#FFFAF0] p-2.5 font-mono text-xs font-bold text-[#15120F]">
                {code}
              </code>
              <p className="leading-relaxed text-[#15120F]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── SECTION 4: 3-Layer Breakdown ──────────────────────────────────── */}
      <section
        id="layers-breakdown"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            4
          </span>
          <h2 className="text-base font-bold text-[#15120F]">
            The 3-Layer System Breakdown &amp; Architecture Flow
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#6D6558]">
          Tokenized equities require navigating three distinct layers of financial architecture. Below is the structural flow diagram and comparative matrix.
        </p>

        {/* Embedded Vector Diagram in Docs */}
        <div className="space-y-3 overflow-hidden rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-4 shadow-[2px_2px_0_#15120F]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6DAC4] pb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#15120F]">
              System Architecture Diagram
            </span>
            <div className="flex items-center gap-2">
              <a
                href="/architecture-3-layer.svg"
                download="shadowguard-3-layer-architecture.svg"
                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-1 text-[11px] font-bold text-[#15120F] shadow-[1px_1px_0_#15120F] hover:bg-[#F5EEDB] active:translate-x-[1px] active:translate-y-[1px] transition-all"
              >
                <Download size={12} /> SVG
              </a>
              <a
                href="/architecture-3-layer.png"
                download="shadowguard-3-layer-architecture.png"
                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-2.5 py-1 text-[11px] font-bold text-white shadow-[1px_1px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all"
              >
                <Download size={12} /> PNG
              </a>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/architecture-3-layer.svg"
            alt="ShadowGuard 3-Layer Tokenized Stock Architecture Diagram"
            className="h-auto w-full rounded-lg border border-[#15120F]/20 bg-white p-1"
          />
        </div>

        <div className="space-y-3 text-xs">
          <div className="space-y-1 rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-4 shadow-[2px_2px_0_#15120F]">
            <span className="font-bold text-[#0000FF]">Layer 1: Onchain Token Layer (Base L2 · 24/7/365)</span>
            <p className="leading-relaxed text-[#6D6558]">
              Standard Base ERC-20 tokens (
              <code className="rounded border border-[#15120F]/25 bg-[#FFFAF0] px-1.5 py-0.5 font-mono font-bold text-[#15120F]">
                NVDAc
              </code>
              ,{' '}
              <code className="rounded border border-[#15120F]/25 bg-[#FFFAF0] px-1.5 py-0.5 font-mono font-bold text-[#15120F]">
                AAPLc
              </code>
              ,{' '}
              <code className="rounded border border-[#15120F]/25 bg-[#FFFAF0] px-1.5 py-0.5 font-mono font-bold text-[#15120F]">
                TSLAc
              </code>
              ). Traded on Aerodrome DEX AMM pools. Blocks confirm every 2 seconds. Liquidity is continuous, enabling weekend price discovery, but depth is thin ($10k-$50k) during off-hours.
            </p>
          </div>
          <div className="space-y-1 rounded-xl border-2 border-[#15120F] bg-[#FFC83D]/20 p-4 shadow-[2px_2px_0_#15120F]">
            <span className="font-bold text-[#9E6A00]">Layer 2: Regulated Equity Custody (ADGM / TradFi · 24/5)</span>
            <p className="leading-relaxed text-[#15120F]">
              Underlying B20 stock tokens follow Coinbase ADGM-regulated issuance rules backed by custodial US equity settlement cycles. Primary equity trading halts outside Wall Street hours, weekends, and US holidays, creating price-discovery gaps versus 24/7 AMMs.
            </p>
          </div>
          <div className="space-y-1 rounded-xl border-2 border-[#15120F] bg-[#E0353A]/10 p-4 shadow-[2px_2px_0_#15120F]">
            <span className="font-bold text-[#E0353A]">Layer 3: Money Market Lending &amp; Oracles (Aave V4 Spoke · 24/5 Frozen)</span>
            <p className="leading-relaxed text-[#15120F]">
              Aave V4 Spoke smart contract. Institutional Chainlink feeds intentionally freeze prices at Friday 8:00 PM ET until Monday 9:30 AM ET to prevent weekend flash loan attacks. Collateral valuations remain static until the market reopens.
            </p>
          </div>
        </div>

        {/* 7-Dimension Comparison Matrix */}
        <div className="mt-4 overflow-hidden rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#15120F] bg-[#FBF3E1] text-[10px] font-bold uppercase tracking-wider text-[#15120F]">
                <tr>
                  <th scope="col" className="px-3.5 py-3">Dimension</th>
                  <th scope="col" className="px-3.5 py-3 text-[#0000FF]">Layer 1: Onchain Token</th>
                  <th scope="col" className="px-3.5 py-3 text-[#9E6A00]">Layer 2: TradFi Custody</th>
                  <th scope="col" className="px-3.5 py-3 text-[#E0353A]">Layer 3: Lending Oracle</th>
                  <th scope="col" className="bg-[#0E9A52]/10 px-3.5 py-3 text-[#0E9A52]">ShadowGuard Solution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DAC4] bg-[#FFFAF0] text-[11px]">
                {[
                  ['Hours', '24/7/365 Non-stop', 'Mon–Fri 9:30 AM – 4 PM ET', 'Frozen Fri 8 PM – Mon 9:30 AM', '24/7 Off-hours monitoring'],
                  ['Venue', 'Aerodrome DEX (Base)', 'NASDAQ / NYSE / DTCC', 'Aave V4 Spoke contract', 'GIVER Router'],
                  ['Asset', 'Coinbase B20 (ERC-8056)', 'Underlying equity exposure', 'Collateral securing debt', 'USDC repayment buffer'],
                  ['Pricing', 'AMM pool swaps (x · y = k)', 'Order book continuous auction', 'Chainlink aggregated VWAP', 'Live Spread Radar'],
                  ['Flash Loan', 'High in shallow pools', 'Zero', 'Immune (feeds frozen)', 'Zero custody risk'],
                  ['Monday Open', 'Arbitrageurs balance DEX', 'Opening gap cross', '1-block oracle snap', 'Bounded keeper repay'],
                ].map(([dim, l1, l2, l3, sg]) => (
                  <tr key={dim} className="transition-colors duration-150 hover:bg-[#FBF3E1]/75">
                    <td className="px-3.5 py-3 font-bold text-[#15120F]">{dim}</td>
                    <td className="px-3.5 py-3 text-[#6D6558]">{l1}</td>
                    <td className="px-3.5 py-3 text-[#6D6558]">{l2}</td>
                    <td className="px-3.5 py-3 text-[#6D6558]">{l3}</td>
                    <td className="bg-[#0E9A52]/10 px-3.5 py-3 font-bold text-[#0E9A52]">{sg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── SECTION 5: Defensive Tooling Suite ────────────────────────────── */}
      <section
        id="feature-suite"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            5
          </span>
          <h2 className="text-base font-bold text-[#15120F]">Defensive Tooling Suite &amp; Risk Simulators</h2>
        </div>
        <p className="text-xs leading-relaxed text-[#6D6558]">
          ShadowGuard combines onchain telemetry, off-hours early-warning systems, and non-custodial execution primitives to protect tokenized stock borrowers across Base.
        </p>

        <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
          {/* Tool 1 */}
          <Link
            href="/architecture"
            className="group space-y-2 rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-5 shadow-[2px_2px_0_#15120F] transition-all duration-200 ease-out hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-[#15120F]">
                <Activity size={15} className="text-[#0000FF]" />
                1. 24/7 vs. 24/5 Stock Price Terminal
              </span>
              <span className="rounded border border-[#15120F] bg-[#FFFAF0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0000FF]">
                /architecture
              </span>
            </div>
            <p className="leading-relaxed text-[#6D6558]">
              Real-time exchange terminal comparing continuous Aerodrome AMM pool pricing (Layer 1) against Wall Street Friday close (Layer 2) and frozen Aave Spoke oracles (Layer 3). Displays live spread divergence percentages with visual alert badges.
            </p>
          </Link>

          {/* Tool 2 */}
          <Link
            href="/"
            className="group space-y-2 rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-5 shadow-[2px_2px_0_#15120F] transition-all duration-200 ease-out hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-[#15120F]">
                <ShieldAlert size={15} className="text-[#9E6A00]" />
                2. Off-Hours Spread Radar (Early Warning)
              </span>
              <span className="rounded border border-[#15120F] bg-[#FFFAF0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9E6A00]">
                Radar View
              </span>
            </div>
            <p className="leading-relaxed text-[#6D6558]">
              Detects weekend DEX sell-offs when Wall Street is closed. Flags dangerous deviations where weekend DEX prices dive &gt;5% below Friday&apos;s official close, giving borrowers hours of advance warning before the Monday 9:30 AM ET opening bell.
            </p>
          </Link>

          {/* Tool 3 */}
          <Link
            href="/spreads"
            className="group space-y-2 rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-5 shadow-[2px_2px_0_#15120F] transition-all duration-200 ease-out hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-[#15120F]">
                <Layers size={15} className="text-[#0E9A52]" />
                3. Multi-Asset Portfolio Stress Tester
              </span>
              <span className="rounded border border-[#15120F] bg-[#FFFAF0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0E9A52]">
                Interactive
              </span>
            </div>
            <p className="leading-relaxed text-[#6D6558]">
              Enables borrowers to configure multi-collateral positions (e.g. 50 NVDAc + 20 TSLAc + $8,000 debt) and stress-test them against historical macro shocks: August 2024 Yen Carry Trade (-8.5%), January 2025 DeepSeek AI shock (-14.2%), and 1987 Black Monday (-22.6%).
            </p>
          </Link>

          {/* Tool 4 */}
          <Link
            href="/guard"
            className="group space-y-2 rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-5 shadow-[2px_2px_0_#15120F] transition-all duration-200 ease-out hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-[#15120F]">
                <Shield size={15} className="text-[#0000FF]" />
                4. 1-Click Shield Presets
              </span>
              <span className="rounded border border-[#15120F] bg-[#FFFAF0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0000FF]">
                /guard
              </span>
            </div>
            <p className="leading-relaxed text-[#6D6558]">
              Instant risk-profile configuration: Conservative Armor (triggers at HF &lt; 1.35), Standard Defense (triggers at HF &lt; 1.20), and Degenerate Edge (triggers at HF &lt; 1.08). Automatically computes exact allowance caps and defense buffers without manual arithmetic.
            </p>
          </Link>
        </div>
      </section>

      {/* ── SECTION 6: Empirical Evidence ─────────────────────────────────── */}
      <section
        id="empirical-evidence"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            6
          </span>
          <h2 className="text-base font-bold text-[#15120F]">
            Empirical Onchain Evidence &amp; Verification Claims
          </h2>
        </div>
        <p className="text-xs leading-relaxed text-[#6D6558]">
          In strict compliance with the project operating rules, every number and claim is verified directly against Base onchain RPC reads. Verified claims point to raw JSON evidence files on disk.
        </p>

        <div className="overflow-hidden rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#15120F] bg-[#FBF3E1] text-[10px] font-bold uppercase tracking-wider text-[#15120F]">
                <tr>
                  <th scope="col" className="px-3.5 py-3">Claim ID</th>
                  <th scope="col" className="px-3.5 py-3">Verified Fact</th>
                  <th scope="col" className="px-3.5 py-3">Base Onchain Source</th>
                  <th scope="col" className="px-3.5 py-3">Evidence File</th>
                  <th scope="col" className="px-3.5 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DAC4] bg-[#FFFAF0] font-mono text-[11px]">
                {[
                  ['C-01', 'Aave V4 USDC Debt: $7,070,866.47 (Nov 12)', 'MAG7_SPOKE Reserve 7', 'gate1-summary.json'],
                  ['C-02', 'Active Single-USDC Borrowers: 308 (Nov 12)', 'Spoke Account Telemetry', 'gate1-summary.json'],
                  ['C-03', 'High-Risk Accounts (HF < 1.30): 62 (Nov 12)', 'Health Factor Histogram', 'gate1-summary.json'],
                  ['C-04', 'Chainlink 24/5 Feeds Confirmed', 'Spoke Oracle Contracts', 'gate1-summary.json'],
                  ['C-08', 'Aerodrome Off-Hours DEX Liquidity Confirmed', 'Aerodrome Pool Queries', 'gate3-dex-liquidity.json'],
                ].map(([id, fact, src, file]) => (
                  <tr key={id} className="transition-colors duration-150 hover:bg-[#FBF3E1]/75">
                    <td className="px-3.5 py-3 font-bold text-[#0000FF]">{id}</td>
                    <td className="px-3.5 py-3 font-sans font-bold text-[#15120F]">{fact}</td>
                    <td className="px-3.5 py-3 text-[#6D6558]">{src}</td>
                    <td className="px-3.5 py-3 text-[#6D6558]">{file}</td>
                    <td className="px-3.5 py-3 text-center">
                      <span className="inline-flex items-center rounded-md border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                        VERIFIED
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── SECTION 7: FAQ ────────────────────────────────────────────────── */}
      <section
        id="faq"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            7
          </span>
          <h2 className="text-base font-bold text-[#15120F]">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3 text-xs">
          <div className="space-y-1.5 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#15120F]">Why doesn&apos;t Aave V4 use DEX prices directly?</h3>
            <p className="leading-relaxed text-[#6D6558]">
              DEX liquidity on weekends is thin ($10,000–$50,000). If Aave V4 used DEX prices, an attacker could borrow $100k, dump the thin DEX pool, and trigger malicious liquidations against honest borrowers via flash loans. Freezing Chainlink feeds prevents this exploit.
            </p>
          </div>
          <div className="space-y-1.5 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#15120F]">Can ShadowGuard steal my USDC or collateral?</h3>
            <p className="leading-relaxed text-[#6D6558]">
              No. ShadowGuard uses the non-custodial GIVER router. The router only executes debt repayment directly into your Aave Spoke position. It has zero token custody, cannot transfer funds to third parties, and is strictly bounded by your pre-authorized allowance cap.
            </p>
          </div>
          <div className="space-y-1.5 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#15120F]">What if the Monday opening gap does not drop my HF below my threshold?</h3>
            <p className="leading-relaxed text-[#6D6558]">
              The automated keeper only fires if your simulated or live Health Factor drops below your configured threshold (e.g. 1.20). If the market opens flat or moves up, zero transactions are executed and zero gas is spent.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 8: Base Ecosystem Architecture ────────────────────────── */}
      <section
        id="base-native-architecture"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            8
          </span>
          <h2 className="text-base font-bold text-[#15120F]">
            Base Ecosystem Architecture: 200ms Canonical Blocks, Basenames &amp; Smart Wallets
          </h2>
        </div>

        <p className="text-xs leading-relaxed text-[#6D6558]">
          ShadowGuard is architected specifically to exploit the structural advantages of <strong className="text-[#15120F]">Base (Chain ID 8453)</strong>. Automated liquidation defense against traditional market gap events is economically and latency-wise infeasible on Ethereum L1, but natively optimized on Base.
        </p>

        <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#0000FF]">1. Canonical Sub-Second Block Speed (Illustrative Ordering)</h3>
            <p className="leading-relaxed text-[#6D6558]">
              Fast Base block production helps keepers react rapidly around market opens, though exact transaction ordering (e.g., illustrative T+40ms scenarios) is never guaranteed against competing searchers. When triggered onchain, GIVER repays debt within user bounds instead of allowing the 5.5%–6.5% Spoke liquidation bonus.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#0000FF]">2. EIP-4844 Low L2 Keeper Gas (Estimated)</h3>
            <p className="leading-relaxed text-[#6D6558]">
              Onchain execution costs depend on live Base base fees and calldata blobs (see live gas readout on Market Radar). Local unit estimates indicate low-six-figure/sub-100k gas usage (~85k–110k gas depending on Spoke state), remaining orders of magnitude below Ethereum L1 gas costs.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#0000FF]">3. Native Basenames L2Resolver</h3>
            <p className="leading-relaxed text-[#6D6558]">
              Borrower identity on Base resolves natively through the official Basenames L2Resolver contract (
              <code className="rounded border border-[#15120F]/25 bg-[#FFFAF0] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
                0xC6d566A56A1aFf6508b41f6c90ff131615583BCD
              </code>
              ). Users can inspect loan health directly via human-readable <code className="font-mono font-bold text-[#15120F]">name.base.eth</code> identifiers.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#0000FF]">4. Coinbase Smart Wallet &amp; EIP-5792 Capability Detection</h3>
            <p className="leading-relaxed text-[#6D6558]">
              When connected with an EIP-5792 atomic-capable smart wallet (Coinbase Smart Wallet), onboarding bundles GIVER authorization, USDC allowance, and GuardConfig via <code className="font-mono font-bold text-[#15120F]">wallet_sendCalls</code> (paymaster sponsorship only if configured); standard EOA wallets step through 3 transparent signatures.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 9: Autonomous Token Discovery ─────────────────────────── */}
      <section
        id="token-discovery"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0E9A52] shadow-[1px_1px_0_#15120F]">
            9
          </span>
          <h2 className="text-base font-bold text-[#15120F]">
            Autonomous Token Discovery &amp; Ingestion Engine (60m Dynamic Sync)
          </h2>
        </div>

        <p className="text-xs leading-relaxed text-[#6D6558]">
          ShadowGuard eliminates the need for manual token registration or contract deployment updates through a dual-source autonomous background indexing pipeline implemented in{' '}
          <code className="rounded border border-[#15120F]/25 bg-[#FBF3E1] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
            worker/index.ts
          </code>
          .
        </p>

        <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#0E9A52]">1. Onchain Aave V4 Spoke Dynamic Discovery</h3>
            <p className="leading-relaxed text-[#6D6558]">
              The worker and server data layers read <code className="font-mono font-bold text-[#15120F]">MAG7_SPOKE.getReserveCount()</code> directly from Base Mainnet. Whenever Aave governance lists a new tokenized equity reserve (e.g., reserve 9 or 10), the loop dynamically queries underlying contract addresses, Chainlink oracle feeds, and risk parameters (<code className="font-mono font-bold text-[#15120F]">collateralFactor</code>, <code className="font-mono font-bold text-[#15120F]">maxLiquidationBonus</code>). New reserves appear instantly on the next block with zero manual code changes.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5">
            <h3 className="font-bold text-[#0E9A52]">2. 60-Minute Coinbase Tokenized Stock API Ingestion</h3>
            <p className="leading-relaxed text-[#6D6558]">
              Every 60 minutes, the background worker polls the official Coinbase Tokenized Stocks API (<code className="font-mono text-[11px] font-bold text-[#15120F]">api.coinbase.com/v1/tokenized-stocks</code>) with cursor pagination. It auto-discovers newly minted ADGM-regulated token contracts, updates total supplies, captures company descriptions, ISINs, and SVG logos, and atomically caches them into <code className="font-mono font-bold text-[#15120F]">.cache/b20-catalog.json</code>.
            </p>
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#15120F] bg-[#0E9A52]/10 p-4 text-xs leading-relaxed text-[#15120F]">
          <strong className="text-[#0E9A52]">Zero Manual Touches:</strong> Whether an issuer mints additional shares of existing stocks, executes an onchain forward split (<code className="font-mono font-bold">uiMultiplier</code>), or deploys an entirely new equity contract on Base, the universe updates automatically in the background.
        </div>
      </section>

      {/* ── SECTION 10: Master Architecture & Features ────────────────────── */}
      <section
        id="master-architecture"
        className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E6DAC4] pb-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] font-mono text-xs font-bold text-[#0000FF] shadow-[1px_1px_0_#15120F]">
            10
          </span>
          <h2 className="text-base font-bold text-[#15120F]">
            Master Architecture &amp; Complete Feature Specification
          </h2>
        </div>

        <p className="text-xs leading-relaxed text-[#6D6558]">
          For institutional auditors, smart contract reviewers, and DeFi developers, ShadowGuard provides a single, exhaustive master reference document:{' '}
          <code className="rounded border border-[#15120F]/25 bg-[#FBF3E1] px-1.5 py-0.5 font-mono font-bold text-[#0000FF]">
            docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md
          </code>
          .
        </p>

        <div className="space-y-4 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-5 text-xs">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-1.5 font-bold text-[#15120F]">
              <FileText size={15} className="text-[#0000FF]" />
              Single Source of Truth Documentation File
            </span>
            <span className="self-start sm:self-auto rounded-md border border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0000FF]">
              docs/COMPLETE_ARCHITECTURE_AND_FEATURES.md
            </span>
          </div>
          <p className="leading-relaxed text-[#6D6558]">
            Contains architectural design notes covering mathematical models, 3-layer valuation mechanics, page-by-page feature inventories, Basenames ENSIP-19 resolution, EIP-5792 call specifications, and threat vector analyses (note: <code className="font-mono">ShadowGuard.sol</code> mainnet deployment &amp; external audit remain pending).
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-1 font-mono text-[11px] sm:grid-cols-4">
            {[
              ['10 Chapters', 'Web Docs'],
              ['6 Pages', 'Full UI Coverage'],
              ['3 Fuzz + 4 Checks', 'Invariants (Local)'],
              ['9 Claims', 'Evidence Matrix'],
            ].map(([val, sub]) => (
              <div
                key={val}
                className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-3 text-center shadow-[2px_2px_0_#15120F]"
              >
                <span className="block text-sm font-bold text-[#15120F]">{val}</span>
                <span className="font-sans text-[11px] text-[#6D6558]">{sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 11: Interactive Walkthrough Guide (Alex Example) ──────── */}
      <AlexWalkthroughGuide />

      {/* ── CTA Footer ────────────────────────────────────────────────────── */}
      <section className="rounded-xl border-2 border-[#15120F] bg-[#0000FF] p-6 text-white shadow-[4px_4px_0_#15120F]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Explore the Live Terminal</h3>
            <p className="mt-0.5 text-xs text-blue-100">
              Navigate back to the active Market Radar or track prices across the 3 operational layers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-4 py-2 text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] hover:bg-[#FBF3E1] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Market Radar
            </Link>
            <Link
              href="/architecture"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] px-4 py-2 text-xs font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F] hover:bg-white active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              3-Layer Architecture <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
