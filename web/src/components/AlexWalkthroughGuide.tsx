'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  SlidersHorizontal,
} from 'lucide-react';

interface StoryStep {
  loc: string;
  title: string;
  act: string;
  mechanics: string;
  risk: string;
}

const STORY_STEPS: StoryStep[] = [
  {
    loc: 'Start',
    title: 'Alex wants a safer loan',
    act: 'Alex holds a Base wallet and plans to use tokenized stocks as borrowing collateral.',
    mechanics: 'ShadowGuard helps Alex analyze risk and automate bounded repayments. Aave V4—not ShadowGuard—issues and holds the loan.',
    risk: 'No wallet permissions or token allowances have been granted yet.',
  },
  {
    loc: 'Market Radar (/)',
    title: 'Find NVDAc',
    act: 'Alex searches NVDAc, verifies its Base ERC-20 contract address, and checks the Aave Spoke collateral badge.',
    mechanics: 'Screener tabs, sector filters, contract copy buttons, and Aerodrome links surface active reserves across 498 Coinbase B20 tokens.',
    risk: 'A cataloged token does not guarantee deep secondary DEX liquidity on every ticker.',
  },
  {
    loc: 'Price Terminal (/architecture)',
    title: 'Compare the three price layers',
    act: 'Alex compares Layer 1 (24/7 Aerodrome DEX), Layer 2 (TradFi NYSE spot/close), and Layer 3 (Aave Chainlink oracle).',
    mechanics: 'Live DEX pools update continuously 24/7, while regulated TradFi venues and Chainlink 24/5 feeds pause outside US market hours.',
    risk: 'Tokens without a live Base liquidity pool clearly display No DEX pool rather than fabricating prices.',
  },
  {
    loc: 'Outside ShadowGuard (DEX)',
    title: 'Acquire tokenized shares',
    act: 'In this simplified illustration, Alex buys 100 NVDAc at $200 each ($20,000 total collateral value).',
    mechanics: 'Purchasing shares occurs externally on a DEX or supported issuance venue, outside ShadowGuard.',
    risk: 'DEX slippage, swap fees, and B20 asset terms apply on the underlying venue.',
  },
  {
    loc: 'Outside ShadowGuard (Aave V4)',
    title: 'Supply collateral to Aave',
    act: 'Alex supplies the 100 NVDAc tokens into Aave V4 MAG7_SPOKE.',
    mechanics: 'Aave records the collateral position onchain; ShadowGuard only reads it via public RPC.',
    risk: 'Supplying collateral on Aave grants Aave position custody—separate from authorizing ShadowGuard.',
  },
  {
    loc: 'Outside ShadowGuard (Aave V4)',
    title: 'Borrow 10,000 USDC',
    act: 'Alex borrows 10,000 USDC (Reserve 7), keeps 3,000 USDC idle in his wallet as a reserve buffer, and uses 7,000 USDC elsewhere. Simplified starting HF = 1.40.',
    mechanics: 'At a 70% collateral factor: ($20,000 * 0.70) / $10,000 debt = 1.40 Health Factor. Borrow interest accrues over time.',
    risk: 'Any collateral valuation drop toward 1.00 HF exposes Alex to a 5.5%–6.5% liquidation bonus penalty.',
  },
  {
    loc: 'Market Radar (/)',
    title: 'Inspect without connecting',
    act: 'Alex pastes his Base address or .base.eth Basename into Private Position Self-Check.',
    mechanics: 'ShadowGuard calls read-only Base Mainnet RPC and Basenames L2Resolver to display debt, wallet USDC, and current HF.',
    risk: 'Public address lookup never requires a signature or transaction.',
  },
  {
    loc: 'Market Radar (/)',
    title: 'Run a -25% stress test',
    act: 'Alex drags the shock slider to -25%: modeled NVDAc falls from $200 to $150, dropping simplified HF from 1.40 to 1.05.',
    mechanics: 'Both Single-Asset and Multi-Asset crash simulators run client-side against reserve collateral factors.',
    risk: 'Simulation outputs illustrate mathematical outcomes—not a forecast or guaranteed rescue.',
  },
  {
    loc: 'Gap Log (/spreads)',
    title: 'Study historical crashes & VaR',
    act: 'Alex explores the Historical Crash Replayer, 5-year empirical VaR engine (n=1,575 weekends), and live spread timeline.',
    mechanics: 'Empirical exceedance probabilities and real Aave reserve liquidation bonuses (5.5% NVDAc / 6.5% SPCXc) ground risk sizing.',
    risk: 'Past market gaps cannot guarantee upper bounds on extreme future corporate or macro shocks.',
  },
  {
    loc: 'Guard Console (/guard)',
    title: 'Connect his wallet',
    act: 'Alex clicks Connect Wallet (Coinbase Wallet SDK or injected browser wallet) and confirms his connected address.',
    mechanics: 'Connecting reads public wallet state only; no spending permissions or contract calls happen automatically.',
    risk: 'Always verify URL, chain ID, and connected address before continuing.',
  },
  {
    loc: 'Guard Console (/guard)',
    title: 'Verify Chain 8453 & account match',
    act: 'ShadowGuard checks that wallet network = Base Mainnet (8453), connected address = inspected borrower, and guard bytecode matches.',
    mechanics: 'Write buttons stay locked automatically if on a wrong network, inspecting another address, or when ShadowGuard.sol is undeployed.',
    risk: 'Never bypass account-match safety or sign permissions while viewing someone else’s loan.',
  },
  {
    loc: 'Guard Console (/guard)',
    title: 'Read previewRepay & safety receipt',
    act: 'Alex checks his live Spoke debt, idle wallet USDC, reason code (0..9), and the Pre-Signing Approval Safety Receipt.',
    mechanics: 'The safety receipt displays verified spender Basescan links, cumulative allowance vs. maxPerTx, and emergency bypass rules.',
    risk: 'Preview eligibility is point-in-time; a live keeper tx depends on deployed guard rules and chain state.',
  },
  {
    loc: 'Guard Console (/guard)',
    title: 'Configure risk rules',
    act: 'Alex sets Target HF = 1.20, Emergency Trigger HF = 1.10, maxPerTx = 1,500 USDC, 10-minute cooldown, and checks safetyConfirmed.',
    mechanics: 'ShadowGuard computes needed USDC upward (ceil) clamped cleanly to min(needed, maxPerTx, balance, allowance, debt).',
    risk: 'Setting an emergency trigger allows execution outside weekend windows whenever HF falls below Emergency HF.',
  },
  {
    loc: 'Wallet TX 1',
    title: 'Authorize GIVER (repay-only)',
    act: 'Alex approves Aave’s governance-active GIVER_POSITION_MANAGER on MAG7_SPOKE (when ShadowGuard is live-deployed).',
    mechanics: 'GIVER is scoped strictly to repayOnBehalfOf on Reserve 7 USDC—zero permission to borrow or withdraw stock collateral.',
    risk: 'Confirm the MAG7_SPOKE target and GIVER spender address directly in your wallet prompt.',
  },
  {
    loc: 'Wallet TX 2',
    title: 'Approve finite 2,500 USDC cap',
    act: 'Alex executes USDC.approve(ShadowGuard, 2500e6). Zero USDC moves at approval time.',
    mechanics: 'ShadowGuard enforces finite bounded allowances (never unlimited MaxUint256) and never requests approvals on stock tokens.',
    risk: 'A 2,500 USDC allowance is an aggregate ceiling across executions—distinct from the 1,500 USDC per-transaction cap.',
  },
  {
    loc: 'Wallet TX 3',
    title: 'Save rule via setConfig',
    act: 'Alex saves his weekly/holiday window, cooldown, maxPerTx, Target HF, and Emergency Trigger HF inside ShadowGuard.sol.',
    mechanics: 'Rules reside per-msg.sender onchain inside the immutable, zero-fee ShadowGuard contract.',
    risk: 'All Guard Console write controls remain intentionally disabled when SHADOW_GUARD_ADDRESS is undeployed.',
  },
  {
    loc: 'Smart Wallet vs EOA',
    title: 'EIP-5792 batch or 3-step EOA',
    act: 'If Alex uses a Base Smart Wallet with EIP-5792 atomicBatch capability, Steps 1–3 batch via sendCallsAsync; EOAs sign 3 separate TXs.',
    mechanics: 'Guard Console inspects live wagmi useCapabilities({ chainId: 8453 }) rather than mislabeling sequential TXs as atomic.',
    risk: 'Gas sponsorship applies only if a connected smart wallet independently provides a verified paymaster.',
  },
  {
    loc: 'Weekend Monitoring',
    title: 'Watch the weekend gap',
    act: 'On Saturday, Aerodrome NVDAc trades around $150 while frozen Aave Chainlink still reads $200.',
    mechanics: 'The worker daemon (worker/index.ts) logs live spread snapshots and monitors configured borrowers every 60 seconds.',
    risk: 'During normal weekend windows, Chainlink stays frozen until Wall Street reopens.',
  },
  {
    loc: 'Aave Opening Reprice',
    title: 'Oracle snaps at Monday open',
    act: 'When US equity trading opens, Chainlink updates NVDAc to $150 in one update; Alex’s modeled HF drops to 1.05.',
    mechanics: 'Because 1.05 < Target HF (1.20) while still >= 1.00, the loan enters ShadowGuard’s pre-liquidation protection zone.',
    risk: 'If the initial opening gap immediately pushes HF below 1.00, liquidators compete directly in the same slot.',
  },
  {
    loc: 'ShadowGuard Execution',
    title: 'Execute bounded USDC repayment',
    act: 'The keeper (or any permissionless caller) invokes executeRepay(Alex) under ERC-8021 Base Builder Code attribution.',
    mechanics: 'ShadowGuard updates lastExecutedAt first (CEI), pulls 1,250 USDC, approves GIVER for 1,250 USDC, repays Aave debt, and zeros GIVER allowance.',
    risk: 'Keeper uptime, gas ceilings, and transaction inclusion cannot be mathematically guaranteed.',
  },
  {
    loc: 'Post-Repay Balances',
    title: 'Verify updated position',
    act: 'Following an illustrative 1,250 USDC repayment: Aave debt falls to 8,750 USDC, wallet drops to 1,750 USDC, and HF rises to 1.20.',
    mechanics: 'Remaining USDC allowance drops to 1,250 USDC. Unspent surplus during clamping stays safely in Alex’s wallet.',
    risk: 'Future eligible windows or emergencies could draw from the remaining 1,250 USDC allowance if Alex remains below trigger HF.',
  },
  {
    loc: 'Security (/security)',
    title: 'Verify contract & tx receipts',
    act: 'Alex opens Security to confirm live /api/status bytecode checks, INV-1..INV-4 readings, and Basescan receipts.',
    mechanics: 'Audit cards stay UNVERIFIED/UNDEPLOYED whenever guardAddress is null, distinguishing real RPC state from Threat Sandbox rule simulations.',
    risk: 'Always verify deployed contract addresses and onchain transaction hashes rather than relying on UI badges alone.',
  },
  {
    loc: 'Docs (/docs)',
    title: 'Audit math & system boundaries',
    act: 'Alex reviews exact Solidity ceil formulas, 3-layer architecture diagrams, and quarantined prototype notices.',
    mechanics: 'Experimental modules (FlashRepay, AutomationAdapter, MorphoBlueAdapter) are explicitly isolated from deployment scripts and UI writes.',
    risk: 'Understand every documented limitation before funding live contracts.',
  },
  {
    loc: 'Guard Console (/guard)',
    title: 'Pause window via Skip',
    act: 'If Alex prefers manual management ahead of an upcoming weekend, he clicks Skip Scheduled Window (48h).',
    mechanics: 'Calls skipNextWindow() so scheduled repayments hold off until skipUntil expires.',
    risk: 'Pausing scheduled windows leaves active Emergency Trigger rules and USDC allowance intact unless separately lowered or revoked.',
  },
  {
    loc: 'Guard Console (/guard)',
    title: 'Disable & independently revoke',
    act: 'Alex executes Full Revoke (3 TXs) or clicks individual 1-step controls: Disable Guard, Zero USDC Allowance, Revoke GIVER.',
    mechanics: 'Each step updates onchain state cleanly and reports exact partial progress if any signature is canceled.',
    risk: 'Disconnecting from the browser UI never revokes ERC-20 allowances or Aave GIVER authorization—you must submit the revocation TXs.',
  },
  {
    loc: 'Outside ShadowGuard (Aave V4)',
    title: 'Close loan cleanly',
    act: 'When Alex finishes borrowing, he repays remaining USDC debt + interest on Aave V4 and withdraws his NVDAc collateral.',
    mechanics: 'Aave V4 settles collateral withdrawal once all debt is cleared.',
    risk: 'Keep revocation confirmed before leaving idle USDC in an account.',
  },
];

const WHAT_IF_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'Wrong network selected',
    a: 'Guard Console blocks writes unless wallet Chain ID === 8453 (Base Mainnet). Click Switch to Base in the header first.',
  },
  {
    q: 'Inspecting another borrower’s loan',
    a: 'Public read-only inspection is allowed, but Guard Console automatically blocks signing write TXs whenever connected wallet != inspected address.',
  },
  {
    q: 'Wallet holds 0 USDC',
    a: 'No repayment can be pulled; Coverage Capacity shows $0.00 and previewRepay returns zero executable amount. Quarantined FlashRepay is disabled.',
  },
  {
    q: 'Wallet holds only 400 USDC',
    a: 'At most 400 USDC can execute, clamping repayment short of the 1.20 Target HF if needed USDC exceeds wallet balance.',
  },
  {
    q: 'NVDAc drops 30% on opening bell',
    a: 'Simplified HF falls to 0.98 (< 1.00) before repayment can run—already liquidatable. ShadowGuard cannot guarantee rescue against instant < 1.00 gaps.',
  },
  {
    q: 'Keeper worker is offline',
    a: 'Because executeRepay() is permissionless, Alex or any caller can still run it manually from Guard Console—or Alex can repay directly on Aave.',
  },
  {
    q: 'USDC allowance is exhausted',
    a: 'ShadowGuard cannot transfer more than remaining USDC allowance without a new explicit user approve() transaction.',
  },
  {
    q: 'Multiple triggers happen over time',
    a: 'Each call respects maxPerTx (1,500 USDC) and cooldown, but repeated executions across intervals can spend up to the remaining 2,500 USDC allowance.',
  },
  {
    q: 'Emergency Trigger HF fires mid-week',
    a: 'Emergency Trigger overrides skipUntil and weekly schedules by design, pulling bounded wallet USDC immediately if HF < Emergency HF.',
  },
  {
    q: 'Chainlink feed is still frozen',
    a: 'Off-hours Aerodrome DEX movement warns you early without changing Aave HF yet; verify oracle timestamp freshness on Market Radar.',
  },
  {
    q: 'Unverified or wrong contract shown',
    a: 'Never sign. Guard Console checks bytecode and SPOKE/GIVER/USDC immutables on Chain 8453 before enabling any approval or rule save.',
  },
  {
    q: 'Gasless paymaster batching expected',
    a: 'Only trust batch execution when your connected Coinbase Smart Wallet actively reports EIP-5792 atomicBatch capabilities on Base 8453.',
  },
  {
    q: 'Telegram / Discord webhook alerts requested',
    a: 'Outbound alert storage/delivery is intentionally disabled (POST /api/alerts returns HTTP 501) to prevent unauthenticated webhook/PII leaks.',
  },
  {
    q: 'Checking if a deployment is genuinely verified',
    a: 'Inspect Security (/security): verified status requires a live non-null SHADOW_GUARD_ADDRESS with matching Base bytecode and real block/TX receipts.',
  },
  {
    q: 'Holiday schedule preset selected',
    a: 'Session clocks enforce full 2026–2027 NYSE/NASDAQ holidays and early closes; one-shot holiday windows in Step 3 require future Unix timestamps.',
  },
  {
    q: 'Accessing from a restricted jurisdiction',
    a: '/guard, /api/keeper/*, and /api/simulate/* enforce HTTP 451 geofencing on US and restricted regions via verified CDN edge headers.',
  },
];

export function AlexWalkthroughGuide() {
  const [stepIndex, setStepIndex] = useState(0);
  const [dropPct, setDropPct] = useState(25);

  const activeStep = STORY_STEPS[stepIndex];

  const calc = useMemo(() => {
    const initialColl = 20_000;
    const initialDebt = 10_000;
    const initialWallet = 3_000;
    const initialAllow = 2_500;
    const maxPerTx = 1_500;
    const targetHf = 1.2;
    const ltv = 0.7;

    const coll = initialColl * (1 - dropPct / 100);
    const weightedColl = coll * ltv;
    const hfBefore = weightedColl / initialDebt;
    const needed = Math.max(0, initialDebt - weightedColl / targetHf);
    const executable = Math.min(needed, maxPerTx, initialAllow, initialWallet);

    const newDebt = initialDebt - executable;
    const newWallet = initialWallet - executable;
    const newAllow = initialAllow - executable;
    const hfAfter = newDebt > 0 ? weightedColl / newDebt : 99.99;

    const caveat =
      dropPct >= 30
        ? 'HF is below 1.00 before repayment (0.98 at -30%). Liquidation can execute ahead of protection.'
        : executable < needed
        ? `Bounded caps ($1,500 per-tx / $2,500 allowance) limit repayment below the full $${needed.toFixed(0)} needed for 1.20 HF.`
        : 'Assumes deployed, authorized guard + eligible window + successful keeper execution. Zero real funds moved.';

    return {
      coll,
      hfBefore,
      needed,
      executable,
      newDebt,
      newWallet,
      newAllow,
      hfAfter,
      caveat,
    };
  }, [dropPct]);

  const fmtUsd = (n: number) =>
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(n);

  return (
    <section
      id="alex-guide"
      className="space-y-6 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]"
    >
      {/* Header Banner */}
      <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-[#15120F] bg-[#0000FF] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
              <BookOpen size={11} />
              Interactive Guide
            </span>
            <span className="rounded-md border border-[#15120F] bg-[#FFC83D]/25 px-2 py-0.5 font-mono text-[10px] font-bold text-[#9E6A00]">
              Illustrative Walkthrough (Zero Real TXs)
            </span>
          </div>
          <h2 className="text-lg font-extrabold tracking-tight text-[#15120F]">
            Alex’s Complete ShadowGuard Journey (26 Steps)
          </h2>
          <p className="max-w-3xl text-xs leading-relaxed text-[#6D6558]">
            Follow one complete example borrower from buying NVDAc and borrowing USDC on Aave V4 through setting bounded permissions, simulating a -25% weekend drop, executing a capped repayment, and revoking access cleanly.
          </p>
        </div>
      </div>

      {/* Illustrative Starting Position KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'NVDAc Collateral', value: '$20,000', sub: '100 NVDAc @ $200 (Illustrative)' },
          { label: 'Aave V4 Debt', value: '10,000 USDC', sub: 'Reserve 7 Single-USDC Borrow' },
          { label: 'Wallet Idle Reserve', value: '3,000 USDC', sub: 'Available for Guard Pull' },
          { label: 'Starting Loan HF', value: '1.40', sub: 'At 70% Simplified Factor' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-3.5 shadow-[2px_2px_0_#15120F]"
          >
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
              {item.label}
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-[#15120F] tabular-nums">
              {item.value}
            </div>
            <div className="mt-0.5 text-[11px] text-[#6D6558]">{item.sub}</div>
          </div>
        ))}
      </div>

      {/* 26-Step Interactive Story Reader */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          aria-label="Walkthrough Steps"
          className="flex gap-1.5 overflow-x-auto rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-2 lg:col-span-4 lg:max-h-[390px] lg:flex-col lg:overflow-y-auto"
        >
          {STORY_STEPS.map((s, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={s.title}
                type="button"
                onClick={() => setStepIndex(idx)}
                className={`flex shrink-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] lg:w-full ${
                  active
                    ? 'border-[#15120F] bg-[#0000FF] font-bold text-white shadow-[2px_2px_0_#15120F]'
                    : 'border-transparent bg-[#FFFAF0] font-semibold text-[#6D6558] hover:border-[#15120F]/30 hover:text-[#15120F]'
                }`}
              >
                <span className={`font-mono text-[10px] ${active ? 'text-blue-100' : 'text-[#8E8473]'}`}>
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            );
          })}
        </div>

        <article className="flex flex-col justify-between rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] shadow-[3px_3px_0_#15120F] lg:col-span-8">
          <div>
            <div className="border-b-2 border-[#15120F] bg-[#FFFAF0] px-5 py-4 rounded-t-[10px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0000FF]">
                  STEP {String(stepIndex + 1).padStart(2, '0')} OF {STORY_STEPS.length}
                </span>
                <span className="rounded-md border border-[#15120F] bg-[#FBF3E1] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15120F]">
                  {activeStep.loc}
                </span>
              </div>
              <h3 className="mt-1.5 text-lg font-extrabold tracking-tight text-[#15120F]">
                {activeStep.title}
              </h3>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
                  What Alex Does
                </div>
                <p className="mt-1 text-sm font-bold leading-relaxed text-[#15120F]">
                  {activeStep.act}
                </p>
              </div>
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
                  How ShadowGuard Handles It
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#6D6558]">
                  {activeStep.mechanics}
                </p>
              </div>
              <div className="flex items-start gap-2 rounded-lg border-2 border-[#15120F] bg-[#FFC83D]/20 p-3 text-xs text-[#15120F]">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[#9E6A00]" />
                <div>
                  <strong className="text-[#9E6A00]">Risk &amp; Safety Boundary:</strong>{' '}
                  <span>{activeStep.risk}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t-2 border-[#15120F] bg-[#FFFAF0] px-5 py-3 rounded-b-[10px]">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] px-3 py-1.5 text-xs font-bold text-[#15120F] shadow-[2px_2px_0_#15120F] hover:bg-[#FBF3E1] active:translate-x-[1px] active:translate-y-[1px] disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>
            <span className="font-mono text-xs font-bold text-[#6D6558]">
              {stepIndex + 1} / {STORY_STEPS.length}
            </span>
            <button
              type="button"
              onClick={() => setStepIndex((i) => (i + 1) % STORY_STEPS.length)}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-3.5 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px]"
            >
              <span>{stepIndex === STORY_STEPS.length - 1 ? 'Restart Story' : 'Next Step'}</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </article>
      </div>

      {/* Interactive Slider Calculator */}
      <div className="space-y-4 rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-5 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0000FF]">
              <SlidersHorizontal size={12} />
              Interactive Math Check
            </div>
            <h3 className="text-base font-extrabold text-[#15120F]">
              A $2,500 USDC Allowance Is NOT a $2,500 Payment
            </h3>
          </div>
          <span className="self-start rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-3 py-1 font-mono text-sm font-extrabold text-white shadow-[2px_2px_0_#15120F] tabular-nums">
            Drop: -{dropPct}%
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={40}
          step={1}
          value={dropPct}
          onChange={(e) => setDropPct(Number(e.target.value))}
          aria-label="Illustrative NVDAc price drop percentage"
          className="w-full cursor-pointer accent-[#0000FF]"
        />

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-lg border border-[#15120F] bg-[#FFFAF0] p-3">
            <span className="block text-[10px] font-bold uppercase text-[#6D6558]">Shocked Collateral</span>
            <strong className="mt-0.5 block font-mono text-lg text-[#15120F] tabular-nums">
              ${fmtUsd(calc.coll)}
            </strong>
          </div>
          <div className="rounded-lg border border-[#15120F] bg-[#FFFAF0] p-3">
            <span className="block text-[10px] font-bold uppercase text-[#6D6558]">HF Before Repay</span>
            <strong
              className={`mt-0.5 block font-mono text-lg tabular-nums ${
                calc.hfBefore < 1 ? 'text-[#E0353A]' : calc.hfBefore < 1.2 ? 'text-[#9E6A00]' : 'text-[#0E9A52]'
              }`}
            >
              {calc.hfBefore.toFixed(3)}
            </strong>
          </div>
          <div className="rounded-lg border border-[#15120F] bg-[#FFFAF0] p-3">
            <span className="block text-[10px] font-bold uppercase text-[#6D6558]">Needed for 1.20 HF</span>
            <strong className="mt-0.5 block font-mono text-lg text-[#15120F] tabular-nums">
              ${fmtUsd(calc.needed)}
            </strong>
          </div>
          <div className="rounded-lg border border-[#15120F] bg-[#FFFAF0] p-3">
            <span className="block text-[10px] font-bold uppercase text-[#6D6558]">Capped Repay Pull</span>
            <strong className="mt-0.5 block font-mono text-lg text-[#0000FF] tabular-nums">
              ${fmtUsd(calc.executable)}
            </strong>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
          <div className="space-y-1 rounded-lg border border-[#15120F] bg-[#FFFAF0] p-4">
            <div className="font-bold text-[#15120F]">After Hypothetical Successful Repayment</div>
            <div className="flex justify-between font-mono text-[#6D6558]">
              <span>Remaining Aave Debt:</span>
              <strong className="text-[#15120F] tabular-nums">{fmtUsd(calc.newDebt)} USDC</strong>
            </div>
            <div className="flex justify-between font-mono text-[#6D6558]">
              <span>Wallet Balance Left:</span>
              <strong className="text-[#15120F] tabular-nums">{fmtUsd(calc.newWallet)} USDC</strong>
            </div>
            <div className="flex justify-between font-mono text-[#6D6558]">
              <span>Allowance Left:</span>
              <strong className="text-[#15120F] tabular-nums">{fmtUsd(calc.newAllow)} USDC</strong>
            </div>
            <div className="flex justify-between font-mono text-[#6D6558]">
              <span>Projected New HF:</span>
              <strong className="text-[#0E9A52] tabular-nums">{calc.hfAfter.toFixed(3)}</strong>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-lg border border-[#15120F] bg-[#FFFAF0] p-4">
            <div>
              <div className="font-bold text-[#15120F]">Alex’s Configured Caps</div>
              <p className="mt-1 text-[11px] text-[#6D6558]">
                Approval: <strong className="text-[#15120F]">2,500 USDC</strong> · Per-TX Cap:{' '}
                <strong className="text-[#15120F]">1,500 USDC</strong> · Wallet:{' '}
                <strong className="text-[#15120F]">3,000 USDC</strong> · Target HF:{' '}
                <strong className="text-[#15120F]">1.20</strong>
              </p>
            </div>
            <p className="mt-2 rounded border border-[#15120F]/20 bg-[#FBF3E1] p-2 text-[11px] font-medium text-[#6D6558]">
              {calc.caveat}
            </p>
          </div>
        </div>
      </div>

      {/* 16 Edge-Case & Safety Questions */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle size={15} className="text-[#0000FF]" />
          <h3 className="text-sm font-extrabold text-[#15120F]">
            What If Something Goes Wrong? (16 Edge Cases)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {WHAT_IF_ITEMS.map((item) => (
            <details
              key={item.q}
              className="rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] p-3 text-xs shadow-[1px_1px_0_#15120F]"
            >
              <summary className="cursor-pointer font-bold text-[#15120F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF]">
                {item.q}
              </summary>
              <p className="mt-2 border-t border-[#E6DAC4] pt-2 leading-relaxed text-[#6D6558]">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
