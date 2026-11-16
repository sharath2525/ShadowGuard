'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  ExternalLink,
  Layers,
  Lock,
  Radio,
  Shield,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';

export function LayerArchitectureView() {
  const [activeLayerTab, setActiveLayerTab] = useState<'matrix' | 'layer1' | 'layer2' | 'layer3'>('matrix');

  const marketStatus = useMemo(() => {
    try {
      const now = new Date();
      const estString = now.toLocaleString('en-US', { timeZone: 'America/New_York' });
      const estDate = new Date(estString);
      const day = estDate.getDay();
      const hours = estDate.getHours();
      const minutes = estDate.getMinutes();
      const timeInMinutes = hours * 60 + minutes;

      const isWeekend = day === 0 || day === 6;
      const isRegularHours = !isWeekend && timeInMinutes >= 570 && timeInMinutes < 960;
      const isPreMarket = !isWeekend && timeInMinutes >= 240 && timeInMinutes < 570;
      const isAfterHours = !isWeekend && timeInMinutes >= 960 && timeInMinutes < 1200;

      return {
        isWeekend,
        isRegularHours,
        isPreMarket,
        isAfterHours,
        estTimeFormatted: estDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) + ' ET',
        dayName: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day],
      };
    } catch {
      return {
        isWeekend: false,
        isRegularHours: true,
        isPreMarket: false,
        isAfterHours: false,
        estTimeFormatted: '12:00 PM ET',
        dayName: 'Weekday',
      };
    }
  }, []);

  return (
    <section aria-labelledby="asymmetry-heading" className="rounded-xl border-2 border-[#CBD5E1] bg-white p-6 shadow-xs">
      {/* Header & Live Market Clock Bar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-[#E2E8F0] pb-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#0052FF] ring-4 ring-[#EBF2FF]/60">
            <Layers size={20} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 id="asymmetry-heading" className="text-base font-bold text-[#0A0B0D]">
                Why Tokenized Stocks Need Gap Defense: The 3-Layer Reality
              </h2>
              <span className="rounded bg-[#0052FF] px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                24/7 vs 24/5
              </span>
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">
              The fundamental structural asymmetry between continuous onchain tokens, institutional custody, and money market oracles.
            </p>
          </div>
        </div>

        {/* Live Dynamic Status Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Layer 1 Status */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[#BFDBFE] bg-[#EBF2FF] px-2.5 py-1 text-[11px] font-medium text-[#1E40AF]">
            <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-pulse" />
            <span>Layer 1: <strong>24/7/365 Onchain Active</strong></span>
          </div>

          {/* Layer 2 Status */}
          <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
            marketStatus.isRegularHours
              ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
              : marketStatus.isWeekend
              ? 'border-[#FECDD3] bg-[#FFE4E6] text-[#9F1239]'
              : 'border-[#FEF08A] bg-[#FEF9C3] text-[#854D0E]'
          }`}>
            <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : marketStatus.isWeekend ? 'bg-[#EF4444]' : 'bg-[#EAB308]'}`} />
            <span>Layer 2: <strong>{marketStatus.isRegularHours ? 'TradFi Regular Open' : marketStatus.isWeekend ? 'TradFi Weekend Frozen' : 'TradFi Closed (After-Hours)'}</strong> ({marketStatus.estTimeFormatted})</span>
          </div>

          {/* Layer 3 Status */}
          <div className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
            marketStatus.isRegularHours
              ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]'
              : 'border-[#FED7AA] bg-[#FFEDD5] text-[#9A3412]'
          }`}>
            <span className={`h-2 w-2 rounded-full ${marketStatus.isRegularHours ? 'bg-[#22C55E]' : 'bg-[#F97316]'}`} />
            <span>Layer 3: <strong>{marketStatus.isRegularHours ? 'Spoke Oracle Updating' : 'Spoke Oracle Frozen at Friday Close'}</strong></span>
          </div>
        </div>
      </div>

      {/* Tab Selection Switcher */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-[#F1F5F9] pb-3">
        <button
          type="button"
          onClick={() => setActiveLayerTab('matrix')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            activeLayerTab === 'matrix'
              ? 'bg-[#0052FF] text-white shadow-xs'
              : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
          }`}
        >
          📊 All 3 Layers Comparison Matrix
        </button>
        <button
          type="button"
          onClick={() => setActiveLayerTab('layer1')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            activeLayerTab === 'layer1'
              ? 'bg-[#0052FF] text-white shadow-xs'
              : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
          }`}
        >
          🟢 Layer 1: Onchain Token (24/7/365)
        </button>
        <button
          type="button"
          onClick={() => setActiveLayerTab('layer2')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            activeLayerTab === 'layer2'
              ? 'bg-[#0052FF] text-white shadow-xs'
              : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
          }`}
        >
          🟡 Layer 2: Institutional Custody (24/5)
        </button>
        <button
          type="button"
          onClick={() => setActiveLayerTab('layer3')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            activeLayerTab === 'layer3'
              ? 'bg-[#0052FF] text-white shadow-xs'
              : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0A0B0D]'
          }`}
        >
          🔴 Layer 3: Aave V4 & Oracles (24/5 Frozen)
        </button>
      </div>

      {/* Tab 1: Comprehensive Comparison Matrix */}
      {activeLayerTab === 'matrix' && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-4 py-3">Architectural Dimension</th>
                <th className="px-4 py-3 text-[#0052FF]">Layer 1: Onchain Token (Base)</th>
                <th className="px-4 py-3 text-[#D97706]">Layer 2: TradFi Custody (Wall St)</th>
                <th className="px-4 py-3 text-[#DC2626]">Layer 3: Lending Oracle (Aave V4)</th>
                <th className="px-4 py-3 text-[#16A34A] bg-[#F0FDF4]">ShadowGuard Gap Solution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Trading Hours</td>
                <td className="px-4 py-3 font-medium text-[#1E40AF]">24/7/365 Non-stop (blocks every ~2s)</td>
                <td className="px-4 py-3 text-[#475569]">Mon–Fri 9:30 AM – 4:00 PM ET (Closed weekends)</td>
                <td className="px-4 py-3 text-[#475569]">Frozen Friday 8:00 PM – Monday 9:30 AM ET</td>
                <td className="px-4 py-3 font-medium text-[#166534] bg-[#F0FDF4]">24/7 Off-hours autonomous monitoring</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Primary Venue</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">Aerodrome DEX / Uniswap V3 (Base)</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">NASDAQ / NYSE / DTCC Clearing</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#475569]">Aave V4 MAG7_SPOKE Contract</td>
                <td className="px-4 py-3 font-mono text-[11px] text-[#166534] bg-[#F0FDF4]">Non-custodial GIVER Router</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Asset Form</td>
                <td className="px-4 py-3 text-[#475569]">ERC-20 token wrapper (e.g. NVDAc)</td>
                <td className="px-4 py-3 text-[#475569]">Physical shares held in Swiss bank vaults</td>
                <td className="px-4 py-3 text-[#475569]">Collateral balance securing USDC borrow</td>
                <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">Pre-authorized borrower USDC safety allowance</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Pricing Engine</td>
                <td className="px-4 py-3 text-[#475569]">Constant product AMM swaps (x · y = k)</td>
                <td className="px-4 py-3 text-[#475569]">Continuous limit order book auctions</td>
                <td className="px-4 py-3 text-[#475569]">Chainlink offchain aggregated VWAP feeds</td>
                <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">Real-time DEX vs. Oracle Spread Radar</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Flash Loan Exploit Risk</td>
                <td className="px-4 py-3 text-[#DC2626]">High in shallow weekend pools ($10k-$50k)</td>
                <td className="px-4 py-3 text-[#475569]">Zero (TradFi lacks atomic composition)</td>
                <td className="px-4 py-3 text-[#16A34A] font-medium">Immune (frozen feeds ignore DEX swings)</td>
                <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">0% exploit risk (Keeper cannot steal funds)</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Weekend Price Volatility</td>
                <td className="px-4 py-3 text-[#0052FF] font-medium">Trades freely; drops -8% to -20% on news</td>
                <td className="px-4 py-3 text-[#475569]">Zero trades recorded (Settlement paused)</td>
                <td className="px-4 py-3 text-[#D97706] font-medium">Artificially flat at Friday closing price</td>
                <td className="px-4 py-3 text-[#166534] bg-[#F0FDF4]">Calculates weekend gap deficit &amp; alerts</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#0A0B0D] bg-[#F8FAFC]">Monday 9:30 AM ET Open</td>
                <td className="px-4 py-3 text-[#475569]">Arbitrageurs align DEX price to Wall St</td>
                <td className="px-4 py-3 text-[#475569]">Opening cross auctions establish new gap price</td>
                <td className="px-4 py-3 text-[#DC2626] font-bold">Oracles snap in 1 block → Liquidation cascade!</td>
                <td className="px-4 py-3 font-bold text-[#166534] bg-[#F0FDF4]">Auto-repays debt in opening block (No penalty)</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Layer 1 Deep Dive */}
      {activeLayerTab === 'layer1' && (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#EBF2FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0052FF]">
              CONTINUOUS EXECUTION
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">24/7/365 Onchain Tokens</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              Backed Finance bTokens (like <strong>NVDAc</strong>, <strong>AAPLc</strong>, <strong>TSLAc</strong>) are standard Base ERC-20 tokens. They can be transferred, traded, deposited, and borrowed at 3:00 AM on Sunday with standard 2-second Base block finality.
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#EBF2FF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0052FF]">
              WEEKEND PRICE DISCOVERY
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Aerodrome DEX Pools</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              When weekend geopolitical events or Sunday earnings leaks occur, global crypto participants trade immediately on Aerodrome DEX. Prices move in real time, establishing a weekend fair value hours before traditional brokerages open.
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#DC2626]">
              THE LIQUIDITY CATCH
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Shallow Weekend Depth</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              Off-hours DEX pools hold $10,000–$50,000 in liquidity. While sufficient for retail price discovery, this shallow depth means money markets like Aave V4 cannot use DEX pools directly without risking catastrophic flash loan manipulation.
            </p>
          </div>
        </div>
      )}

      {/* Tab 3: Layer 2 Deep Dive */}
      {activeLayerTab === 'layer2' && (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D97706]">
              LEGAL BACKING
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">1:1 Physical Equities</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              Each tokenized stock is 100% asset-backed by real underlying shares deposited in Swiss banking institutions (e.g. InCore Bank, Maerki Baumann &amp; Co). Tracked by official Swiss ISINs and ADGM identifiers.
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D97706]">
              SETTLEMENT INFRASTRUCTURE
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">DTCC &amp; T+1 Clearing</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              Real stock shares trade on NASDAQ and NYSE and settle through the Depository Trust &amp; Clearing Corporation (DTCC). Trading strictly halts at Friday 4:00 PM ET (extended till 8:00 PM ET) and stays closed all weekend.
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#FEF3C7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D97706]">
              OPERATIONAL BOUNDARY
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">No Weekend Mint / Redeem</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              Because custodian banks and brokerages are closed over the weekend, no new physical shares can be created or redeemed. Token supply is functionally static from Friday 8:00 PM ET until Monday 9:30 AM ET.
            </p>
          </div>
        </div>
      )}

      {/* Tab 4: Layer 3 Deep Dive */}
      {activeLayerTab === 'layer3' && (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
              PROTOCOL SAFETY
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Why Aave Freezes Feeds</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              Aave V4 deliberately relies on institutional Chainlink feeds rather than onchain DEX pools. Freezing prices at Friday 8:00 PM ET completely eliminates the threat of weekend flash loan attacks draining the Spoke lending pool.
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#DC2626]">
              THE VULNERABILITY
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">$7.07M USDC Debt at Risk</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              Across 308 active Spoke accounts, 62 borrowers sit with Health Factors below 1.30. Because oracles are frozen over the weekend, borrowers cannot see that off-hours macro news has wiped out their margin buffer.
            </p>
          </div>
          <div className="rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-4">
            <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono text-[10px] font-bold text-[#DC2626]">
              THE MONDAY CLIFF
            </span>
            <h3 className="mt-2 text-sm font-bold text-[#0A0B0D]">Single-Block Liquidation</h3>
            <p className="mt-1 text-xs text-[#475569] leading-relaxed">
              At Monday 9:30 AM ET, Chainlink updates the oracle in one atomic block. If NVDA opens -14% down, borrowers instantly transition from HF 1.25 to HF 0.94, leaving MEV liquidation bots to seize collateral with 5–10% penalties.
            </p>
          </div>
        </div>
      )}

      {/* The ShadowGuard Resolution Callout */}
      <div className="mt-5 rounded-xl border-2 border-[#BFDBFE] bg-[#EBF2FF] p-4 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0052FF] text-white shrink-0 mt-0.5">
              <Shield size={16} />
            </span>
            <div>
              <h4 className="text-sm font-bold text-[#1E3A8A]">
                How ShadowGuard Bridges 24/7 Crypto Agility with 24/5 Institutional Equities
              </h4>
              <p className="mt-1 text-xs text-[#1E40AF] leading-relaxed">
                While TradFi clearing (Layer 2) and Aave oracles (Layer 3) sleep over the weekend, ShadowGuard monitors 24/7 Aerodrome DEX pools (Layer 1). If a divergence develops, our non-custodial automated keeper prepares pre-authorized USDC debt repayments (via the GIVER router) to fire in the <em>very first block</em> of Monday market open, restoring the borrower&apos;s Health Factor above 1.20 before external MEV liquidation bots can strike.
              </p>
            </div>
          </div>
          <Link
            href="/guard"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0052FF] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#0045D8] transition shrink-0"
          >
            Configure 1-Click Guard <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
}
