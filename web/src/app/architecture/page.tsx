import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Download,
  ExternalLink,
  Layers,
  Shield,
  Sparkles,
} from 'lucide-react';
import { LayerArchitectureView } from '@/components/LayerArchitectureView';
import { getRadarData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default async function ArchitecturePage() {
  const data = await getRadarData();

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <section aria-labelledby="arch-page-heading" className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-[#0052FF] animate-pulse" />
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0052FF]">
            SYSTEM DESIGN · 24/7 VS 24/5 ASYMMETRY · AAVE V4
          </p>
        </div>
        <h1
          id="arch-page-heading"
          className="text-2xl font-bold tracking-tight text-[#0A0B0D] sm:text-3xl"
        >
          The 3-Layer Tokenized Stock Architecture
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#475569]">
          Track live stock prices across all three operational layers: <strong>Layer 1</strong> (24/7/365 Onchain DEX), <strong>Layer 2</strong> (24/5 Wall St Custody), and <strong>Layer 3</strong> (24/5 Frozen Aave Oracles).
        </p>
      </section>

      {/* Visual Architecture Diagram Card */}
      <section
        aria-labelledby="diagram-heading"
        className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 id="diagram-heading" className="text-base font-bold text-[#0A0B0D]">
              System Architecture &amp; Liquidation Defense Flow
            </h2>
            <p className="text-xs text-[#64748B]">
              Visual structural flow connecting 24/7 decentralized DEX liquidity, 24/5 institutional custody, and the ShadowGuard non-custodial bridge.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/architecture-3-layer.svg"
              download="shadowguard-3-layer-architecture.svg"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0A0B0D] hover:bg-[#E2E8F0] transition"
            >
              <Download size={14} />
              <span>Download Vector SVG</span>
            </a>
            <a
              href="/architecture-3-layer.svg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0052FF] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0045D8] transition"
            >
              <ExternalLink size={14} />
              <span>Open Fullscreen</span>
            </a>
          </div>
        </div>

        {/* Embedded Vector Diagram */}
        <div className="mt-5 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 sm:p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/architecture-3-layer.svg"
            alt="ShadowGuard 3-Layer Tokenized Stock Architecture Diagram"
            className="w-full h-auto rounded-lg shadow-2xs"
          />
        </div>
      </section>

      {/* Interactive 3-Layer Live Market Matrix & Stock Price Tracker */}
      <LayerArchitectureView stocks={data.allBaseStocks} reserves={data.reserves} />

      {/* Key Onchain Metrics Summary */}
      <section aria-labelledby="specs-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="specs-heading" className="text-base font-bold text-[#0A0B0D]">
              Onchain Base Architecture Telemetry
            </h2>
            <p className="text-xs text-[#64748B]">
              Direct empirical metrics from Base MAG7 Spoke contract (0x9fb5...AFc5).
            </p>
          </div>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0052FF] hover:underline"
          >
            <BookOpen size={14} />
            <span>Read Full Documentation &amp; Whitepaper →</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-white p-4">
            <p className="font-mono text-[10px] font-bold text-[#64748B] uppercase">Lending Spoke</p>
            <p className="mt-1 text-base font-bold text-[#0A0B0D]">Aave V4 Base</p>
            <p className="mt-1 text-xs text-[#475569]">Spoke Pool on Chain 8453</p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-white p-4">
            <p className="font-mono text-[10px] font-bold text-[#64748B] uppercase">Protected Debt</p>
            <p className="mt-1 text-base font-bold text-[#0052FF]">$7,070,866.47 USDC</p>
            <p className="mt-1 text-xs text-[#475569]">308 single-USDC borrowers</p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-white p-4">
            <p className="font-mono text-[10px] font-bold text-[#DC2626] uppercase">Vulnerable Accounts</p>
            <p className="mt-1 text-base font-bold text-[#DC2626]">62 Accounts (HF &lt; 1.30)</p>
            <p className="mt-1 text-xs text-[#475569]">Exposed to Monday open gap</p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-white p-4">
            <p className="font-mono text-[10px] font-bold text-[#16A34A] uppercase">Defense Mechanism</p>
            <p className="mt-1 text-base font-bold text-[#16A34A]">Non-Custodial GIVER</p>
            <p className="mt-1 text-xs text-[#475569]">Pre-authorized allowance cap only</p>
          </div>
        </div>
      </section>

      {/* Action Footer Callout */}
      <section className="rounded-xl border-2 border-[#CBD5E1] bg-[#0A0B0D] p-6 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">Need in-depth formulas, invariants, and evidence logs?</h3>
            <p className="text-xs text-[#94A3B8]">
              We have moved all full documentation, math proofs, threat models, and FAQ to the dedicated Protocol Documentation.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
            >
              <BookOpen size={14} /> Open Docs
            </Link>
            <Link
              href="/guard"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0052FF] px-4 py-2 text-xs font-bold text-white hover:bg-[#0045D8] transition"
            >
              Configure Guard Console <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
