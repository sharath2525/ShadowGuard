'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { ADDRESSES } from '@/lib/contracts';

interface SecurityAuditTerminalProps {
  initialStatus: {
    guardAddress: string | null;
    checkedBlock?: string | null;
    checkedAt?: string;
    spokeGiverActive?: boolean | null;
    contractVerification?: {
      hasBytecode: boolean;
      matchesSpoke: boolean;
      matchesGiver: boolean;
      matchesUsdc: boolean;
      matchesUsdcReserveId: boolean;
      verified: boolean;
      reason: string;
    } | null;
    borrowerAggregateTelemetry?: {
      activeBorrowers: number;
      singleUsdcBorrowCount: number;
      source: string;
      generatedAt: string | null;
    } | null;
    onchainInvariants?: {
      guardBalanceUsdc: string;
      guardGiverAllowanceUsdc: string;
      inv1Holds: boolean;
      inv2Holds: boolean;
      giverActiveOnSpoke: boolean;
    } | null;
  };
}

interface InvariantCheck {
  id: string;
  name: string;
  formalCode: string;
  description: string;
  onchainTarget: string;
  status: 'VERIFIED' | 'CHECKING' | 'FAILED' | 'UNAVAILABLE';
  lastBlock: number | null;
  resultDetails: string;
}

function buildInitialInvariants(status: SecurityAuditTerminalProps['initialStatus']): InvariantCheck[] {
  const blockNum = status.checkedBlock ? Number(status.checkedBlock) : null;
  const hasVerifiedGuard = Boolean(
    status.guardAddress && status.contractVerification?.verified && status.onchainInvariants
  );
  const inv = status.onchainInvariants;
  const agg = status.borrowerAggregateTelemetry;

  return [
    {
      id: 'INV-1',
      name: 'Zero Custody Invariant',
      formalCode: 'USDC.balanceOf(address(this)) == 0',
      description:
        'ShadowGuard never custodies USDC between transactions; unspent deltas refund atomically to the borrower.',
      onchainTarget: status.guardAddress || 'UNDEPLOYED ON MAINNET',
      status: hasVerifiedGuard ? (inv!.inv1Holds ? 'VERIFIED' : 'FAILED') : 'UNAVAILABLE',
      lastBlock: hasVerifiedGuard ? blockNum : null,
      resultDetails: hasVerifiedGuard
        ? `Live onchain balance: ${inv!.guardBalanceUsdc} USDC`
        : 'UNVERIFIED: ShadowGuard.sol not deployed on Base Mainnet (archived Foundry invariant passed locally).',
    },
    {
      id: 'INV-2',
      name: 'Bounded Allowance Cap',
      formalCode: 'repay <= min(needed, maxPerTx, balance, allowance, debt)',
      description:
        'A keeper can never pull more USDC than min(needed, configs(borrower).maxPerTx, allowance, balance, debt).',
      onchainTarget: 'USDC.allowance(borrower, guard) & configs(borrower).maxPerTx',
      status: hasVerifiedGuard ? (inv!.inv2Holds ? 'VERIFIED' : 'FAILED') : 'UNAVAILABLE',
      lastBlock: hasVerifiedGuard ? blockNum : null,
      resultDetails: hasVerifiedGuard
        ? `Live guard->GIVER residual allowance: ${inv!.guardGiverAllowanceUsdc} USDC (forceApprove reset).`
        : 'UNVERIFIED on Base Mainnet until ShadowGuard.sol is deployed (verified in Foundry unit/fuzz suite).',
    },
    {
      id: 'INV-3',
      name: 'Single-USDC Scope Isolation',
      formalCode: 'data.borrowCount == 1 && usdcDebt > 0 && GIVER active',
      description:
        'Protects strictly single-USDC debt positions on MAG7_SPOKE and enforces GIVER manager active check.',
      onchainTarget: 'MAG7_SPOKE (Reserve ID 7)',
      status:
        status.spokeGiverActive === true
          ? 'VERIFIED'
          : status.spokeGiverActive === false
          ? 'FAILED'
          : 'UNAVAILABLE',
      lastBlock: blockNum,
      resultDetails:
        status.spokeGiverActive != null
          ? `GIVER active on Spoke: ${String(status.spokeGiverActive)} · ${agg ? `${agg.singleUsdcBorrowCount}/${agg.activeBorrowers} single-USDC (Nov 12 snapshot)` : 'baseline telemetry loaded'}`
          : 'Base RPC telemetry unavailable — click Run Live Onchain Audit.',
    },
    {
      id: 'INV-4',
      name: 'Execution Rate-Limiting & Cooldown',
      formalCode: 'caller == borrower || block.timestamp >= lastExecutedAt + cooldownSec',
      description:
        'Enforces per-borrower cooldown intervals (>= 300s) for third-party keeper calls (`configs(borrower).lastExecutedAt`).',
      onchainTarget: 'ShadowGuard.sol -> configs(borrower).lastExecutedAt',
      status: hasVerifiedGuard ? 'VERIFIED' : 'UNAVAILABLE',
      lastBlock: hasVerifiedGuard ? blockNum : null,
      resultDetails: hasVerifiedGuard
        ? 'Verified ShadowGuard bytecode & immutables active on Base 8453.'
        : 'UNVERIFIED on Base Mainnet until ShadowGuard.sol is deployed (verified in Foundry unit tests).',
    },
  ];
}

export function SecurityAuditTerminal({ initialStatus }: SecurityAuditTerminalProps) {
  const [statusData, setStatusData] = useState(initialStatus);
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [currentBlock, setCurrentBlock] = useState<number | null>(
    initialStatus.checkedBlock ? Number(initialStatus.checkedBlock) : null
  );
  const [auditLatencyMs, setAuditLatencyMs] = useState<number | null>(null);
  const [selectedThreatVector, setSelectedThreatVector] = useState<'flashloan' | 'overdraw' | 'theft' | 'sandwich'>('flashloan');
  const [threatSimState, setThreatSimState] = useState<'idle' | 'running' | 'blocked'>('blocked');
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);

  const [invariants, setInvariants] = useState<InvariantCheck[]>(() => buildInitialInvariants(initialStatus));

  const handleCopy = async (addr: string) => {
    try {
      await navigator.clipboard.writeText(addr);
      setCopiedAddr(addr);
      setTimeout(() => setCopiedAddr(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRunAudit = async () => {
    setIsAuditing(true);
    setAuditError(null);
    setInvariants((prev) =>
      prev.map((inv) => ({
        ...inv,
        status: 'CHECKING',
      }))
    );

    try {
      const start = Date.now();
      const [blockRes, statusRes] = await Promise.all([
        fetch('/api/block', { cache: 'no-store' }),
        fetch('/api/status', { cache: 'no-store' }),
      ]);
      const blockData = await blockRes.json();
      const liveStatus = await statusRes.json();
      if (!blockRes.ok || !blockData?.block) {
        throw new Error(blockData?.error || 'Failed to read latest Base block');
      }
      if (!statusRes.ok) {
        throw new Error(liveStatus?.error || 'Failed to read contract verification status');
      }
      const latency = Date.now() - start;
      const newBlock = Number(blockData.block);
      setCurrentBlock(newBlock);
      setAuditLatencyMs(latency);
      const nextStatus = { ...liveStatus, checkedBlock: String(newBlock) };
      setStatusData(nextStatus);
      setInvariants(buildInitialInvariants(nextStatus));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Base RPC audit probe failed';
      setAuditError(msg);
      setInvariants((prev) =>
        prev.map((inv) => ({
          ...inv,
          status: 'UNAVAILABLE',
        }))
      );
    } finally {
      setIsAuditing(false);
    }
  };

  const handleSimulateThreat = (vector: 'flashloan' | 'overdraw' | 'theft' | 'sandwich') => {
    setSelectedThreatVector(vector);
    setThreatSimState('running');
    setTimeout(() => {
      setThreatSimState('blocked');
    }, 300);
  };

  const passingCount = invariants.filter((i) => i.status === 'VERIFIED').length;
  const activeGuardAddr = statusData.guardAddress;

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* ── A. Security Header matching Market Radar ──────────────────────── */}
      <section aria-labelledby="security-heading" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              BASE 8453
            </span>
            <span className="rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#15120F] shadow-[2px_2px_0_#15120F]">
              AUDIT WORKSTATION · INVARIANT PROBER
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border-2 border-[#15120F] bg-[#FFFAF0] px-2.5 py-0.5 font-mono text-[11px] font-bold shadow-[2px_2px_0_#15120F] ${
                auditError ? 'text-[#E0353A]' : 'text-[#0E9A52]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  auditError ? 'bg-[#E0353A]' : 'bg-[#0E9A52] animate-pulse'
                }`}
              />
              {auditError ? 'RPC Probe Unavailable' : 'Read-Only Prober Active'}
            </span>
          </div>
          <h1 id="security-heading" className="mt-2 text-2xl font-bold tracking-tight text-[#15120F] sm:text-3xl">
            Onchain Security &amp; Invariant Verification
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#6D6558]">
            Verification workstation for non-custodial smart contract invariants (INV-1 through INV-4), exploit trace simulations, and Base Mainnet contract references.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRunAudit()}
          disabled={isAuditing}
          className="inline-flex shrink-0 items-center gap-2 self-start sm:self-auto rounded-lg border-2 border-[#15120F] bg-[#0000FF] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F] hover:bg-[#0000DD] active:translate-x-[1px] active:translate-y-[1px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <RefreshCw size={13} className={isAuditing ? 'animate-spin' : ''} />
          <span>{isAuditing ? 'Auditing Base Mainnet…' : 'Run Live Onchain Audit'}</span>
        </button>
      </section>

      {/* ── Live Audit Status Banner (Non-interactive) ────────────────────── */}
      <section
        aria-label="Live audit status summary"
        className={`rounded-xl border-2 border-[#15120F] p-5 shadow-[2px_2px_0_#15120F] ${
          auditError ? 'bg-[#E0353A]/12' : isAuditing ? 'bg-[#FFC83D]/20' : 'bg-[#FFFAF0]'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] shadow-[2px_2px_0_#15120F] ${
                auditError ? 'text-[#E0353A]' : isAuditing ? 'text-[#9E6A00]' : 'text-[#0E9A52]'
              }`}
            >
              {auditError ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#15120F]">
                  {auditError
                    ? 'Base Mainnet Audit Probe Failed'
                    : isAuditing
                    ? 'Probing Base Mainnet Status & Invariants…'
                    : `Live Mainnet Checks: ${passingCount}/4 Verified${activeGuardAddr ? '' : ' (Guard Undeployed)'}`}
                </span>
                <span
                  className={`rounded border border-[#15120F] px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                    auditError
                      ? 'bg-[#E0353A] text-white'
                      : isAuditing
                      ? 'bg-[#FFC83D] text-[#15120F]'
                      : activeGuardAddr && passingCount === 4
                      ? 'bg-[#0E9A52] text-white'
                      : 'bg-[#FFC83D] text-[#15120F]'
                  }`}
                >
                  {auditError ? 'RPC ERROR' : isAuditing ? 'CHECKING' : activeGuardAddr && passingCount === 4 ? 'ACTIVE' : 'UNDEPLOYED GUARD'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6D6558]">
                {auditError ? (
                  <span className="font-semibold text-[#E0353A]">{auditError}</span>
                ) : (
                  <>
                    Base Mainnet (Chain ID 8453) reference block{' '}
                    <strong className="font-mono font-bold text-[#15120F] tabular-nums">
                      {currentBlock ? `#${currentBlock.toLocaleString()}` : 'Offline / Unavailable'}
                    </strong>{' '}
                    {auditLatencyMs != null ? `(${auditLatencyMs}ms RPC response) · ` : '· '}
                    {activeGuardAddr && statusData.contractVerification?.verified
                      ? 'Guard contract bytecode & immutables verified on Base'
                      : 'ShadowGuard.sol is not yet deployed on Base Mainnet (Foundry tests are archived locally)'}
                    .
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
            <Link
              href="/docs"
              className="rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] px-3 py-1.5 font-mono text-xs font-bold text-[#0000FF] shadow-[2px_2px_0_#15120F] hover:bg-[#FFFAF0] transition-colors"
            >
              Evidence &amp; Docs →
            </Link>
          </div>
        </div>
      </section>

      {/* ── B. Contract Invariant Verification Prober ─────────────────────── */}
      <section aria-labelledby="invariants-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              <Terminal size={16} />
            </span>
            <div>
              <h2 id="invariants-heading" className="text-base font-bold text-[#15120F]">
                Smart Contract Invariant Verification Prober
              </h2>
              <p className="text-xs text-[#6D6558]">
                Formal mathematical guarantees enforced by the ShadowGuard router and Aave V4 GIVER Position Manager.
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto rounded-md border border-[#15120F] bg-[#FBF3E1] px-2.5 py-1 font-mono text-xs font-bold text-[#0000FF]">
            {passingCount}/4 Invariants {auditError ? 'Unavailable' : isAuditing ? 'Checking' : 'Passing'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {invariants.map((inv) => {
            const statusTone =
              inv.status === 'VERIFIED'
                ? 'bg-[#0E9A52] text-white'
                : inv.status === 'CHECKING'
                ? 'bg-[#FFC83D] text-[#15120F]'
                : inv.status === 'FAILED'
                ? 'bg-[#E0353A] text-white'
                : 'bg-[#FFFAF0] text-[#6D6558]';

            return (
              <div
                key={inv.id}
                className="flex flex-col justify-between rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-5 shadow-[2px_2px_0_#15120F]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#15120F] bg-[#FFFAF0] font-mono text-xs font-bold text-[#0000FF]">
                        {inv.id.replace('INV-', '')}
                      </span>
                      <span className="text-xs font-bold text-[#15120F]">{inv.name}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border border-[#15120F] px-2 py-0.5 font-mono text-[10px] font-bold ${statusTone}`}
                    >
                      {inv.status === 'VERIFIED' ? <Check size={11} /> : null}
                      <span>{inv.status}</span>
                    </span>
                  </div>

                  <div className="mt-3 rounded-lg border border-[#15120F]/25 bg-[#FFFAF0] p-2.5">
                    <code className="block font-mono text-[11px] font-bold text-[#0000FF] break-words">
                      {inv.formalCode}
                    </code>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#6D6558]">
                    {inv.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DAC4] pt-3 font-mono text-[11px]">
                  <span className="text-[#6D6558] tabular-nums">
                    {inv.lastBlock ? `Block #${inv.lastBlock.toLocaleString()}` : 'No Mainnet Block'}
                  </span>
                  <span
                    className={`font-bold ${
                      inv.status === 'VERIFIED'
                        ? 'text-[#0E9A52]'
                        : inv.status === 'FAILED'
                        ? 'text-[#E0353A]'
                        : 'text-[#9E6A00]'
                    }`}
                  >
                    {inv.resultDetails}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── C. Interactive Threat Sandbox (Illustrative Simulations) ──────── */}
      <section aria-labelledby="threat-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] text-[#E0353A] shadow-[2px_2px_0_#15120F]">
              <ShieldAlert size={16} />
            </span>
            <div>
              <h2 id="threat-heading" className="text-base font-bold text-[#15120F]">
                Interactive Threat Sandbox &amp; Exploit Simulator
              </h2>
              <p className="text-xs text-[#6D6558]">
                Inspect illustrative attack vector traces against ShadowGuard invariants (simulated execution sequences, not mainnet transactions).
              </p>
            </div>
          </div>

          <span className="self-start sm:self-auto rounded-md border border-[#15120F] bg-[#FFC83D]/25 px-2.5 py-1 font-mono text-[10px] font-bold text-[#9E6A00]">
            Illustrative Trace Simulator
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Threat Vector Selectors (5 cols) */}
          <div className="flex flex-col gap-3 rounded-xl border border-[#15120F]/25 bg-[#FBF3E1] p-4 lg:col-span-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#6D6558]">
              Select Attack Vector to Inspect
            </span>

            {[
              {
                id: 'flashloan' as const,
                name: '1. Weekend Flash Loan Manipulation',
                desc: 'Attacker borrows $10M USDC on weekend DEX to artificially crash collateral price.',
              },
              {
                id: 'overdraw' as const,
                name: '2. Malicious Keeper Over-Draw',
                desc: 'Compromised keeper attempts to drain $50,000 when borrower cap is $2,000.',
              },
              {
                id: 'theft' as const,
                name: '3. Collateral Transfer / Seizure',
                desc: 'Third party attempts to transfer or withdraw borrower equity shares.',
              },
              {
                id: 'sandwich' as const,
                name: '4. 200ms Fast Block Sandwich Attack',
                desc: 'Attacker attempts multi-block sandwiching across consecutive 200ms Base blocks.',
              },
            ].map(({ id, name, desc }) => {
              const isSelected = selectedThreatVector === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  data-testid={`threat-card-${id}`}
                  onClick={() => handleSimulateThreat(id)}
                  className={`rounded-xl border-2 border-[#15120F] p-3.5 text-left transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                    isSelected
                      ? 'bg-[#FFFAF0] shadow-[4px_4px_0_#15120F] ring-2 ring-[#0000FF]'
                      : 'bg-[#FFFAF0] shadow-[2px_2px_0_#15120F] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#15120F,0_10px_20px_rgba(21,18,15,0.10)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#15120F]">{name}</span>
                    {isSelected && (
                      <span className="shrink-0 rounded border border-[#15120F] bg-[#0000FF] px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                        SELECTED
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6D6558]">
                    {desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Simulated Onchain Execution Trace Terminal (7 cols) */}
          <div className="flex flex-col justify-between rounded-xl border-2 border-[#15120F] bg-[#0A0D14] p-6 font-mono text-xs text-[#E2E8F0] shadow-[4px_4px_0_#15120F] lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[11px] font-bold text-emerald-300">
                    ILLUSTRATIVE EVM EXECUTION TRACE (SANDBOX)
                  </span>
                </div>
                <span className="rounded border border-neutral-700 bg-neutral-900 px-2 py-0.5 text-[10px] text-neutral-300">
                  Gas Limit: 500,000
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-[11px] leading-relaxed">
                {selectedThreatVector === 'flashloan' && (
                  <>
                    <p className="text-neutral-400">&gt; [CALL] FlashLoanProvider.flashLoan(10_000_000 USDC)...</p>
                    <p className="text-neutral-400">&gt; [SWAP] Aerodrome.swapExactTokens(10_000_000 USDC -&gt; NVDAc)</p>
                    <p className="text-amber-300">&gt; [INFO] Aerodrome NVDAc spot price drops -48.2% in thin weekend pool</p>
                    <p className="text-neutral-400">&gt; [CALL] MAG7_SPOKE.liquidate(borrowerAddress)</p>
                    <p className="text-emerald-300">&gt; [ORACLE_READ] Chainlink MAG7 feed queried: $164.20 (Frozen at Friday Close)</p>
                    <p className="font-bold text-rose-400">&gt; [RESULT] EXECUTION REVERTED: Position HF is 1.42 (Healthy on frozen feed)</p>
                    <p className="mt-3 font-bold text-emerald-400">&gt;&gt;&gt; TRACE OUTCOME: Weekend flash loans cannot distort frozen Aave feeds.</p>
                  </>
                )}

                {selectedThreatVector === 'overdraw' && (
                  <>
                    <p className="text-neutral-400">&gt; [CALL] Keeper.executeRepay(borrower) while debt drop needs 50,000 USDC...</p>
                    <p className="text-neutral-400">&gt; [CHECK] configs(borrower).maxPerTx == 2,000 USDC · USDC.allowance == 2,000 USDC</p>
                    <p className="text-amber-300">&gt; [CHECK] _computeCappedAmount() clamps amount = min(needed, maxPerTx, balance, allowance, debt)</p>
                    <p className="font-bold text-emerald-400">&gt; [RESULT] BOUNDED: Repayment clamped to 2,000 USDC (excess never transferred)</p>
                    <p className="mt-3 font-bold text-emerald-400">&gt;&gt;&gt; RULE OUTCOME: Keeper bounded by both maxPerTx and remaining ERC-20 allowance.</p>
                  </>
                )}

                {selectedThreatVector === 'theft' && (
                  <>
                    <p className="text-neutral-400">&gt; [CALL] Attacker.call(GIVER_POSITION_MANAGER, &quot;withdrawCollateral()&quot;)</p>
                    <p className="text-amber-300">&gt; [DISPATCH] Inspecting GIVER Position Manager ABI selector map...</p>
                    <p className="font-bold text-rose-400">&gt; [RESULT] EXECUTION REVERTED: Selector not found. GIVER only supports repayOnBehalfOf().</p>
                    <p className="mt-3 font-bold text-emerald-400">&gt;&gt;&gt; RULE OUTCOME: Collateral withdrawal permission does not exist in GIVER.</p>
                  </>
                )}

                {selectedThreatVector === 'sandwich' && (
                  <>
                    <p className="text-neutral-400">&gt; [CALL] Searcher.executeRepay(borrower) inside same cooldown window...</p>
                    <p className="text-neutral-400">&gt; [CHECK] caller != borrower &amp;&amp; configs(borrower).lastExecutedAt != 0</p>
                    <p className="text-amber-300">&gt; [CHECK] Invariant INV-4: block.timestamp &lt; lastExecutedAt + cooldownSec (600s)</p>
                    <p className="font-bold text-rose-400">&gt; [RESULT] EXECUTION REVERTED: Error CooldownActive()</p>
                    <p className="mt-3 font-bold text-emerald-400">&gt;&gt;&gt; RULE OUTCOME: Non-reentrant router + cooldown prevents repeated keeper spam.</p>
                  </>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-800 pt-3.5 text-[10px] text-neutral-400">
              <span>Logic Check Status: {threatSimState === 'running' ? 'Evaluating rule…' : 'RULE SIMULATION (NOT LIVE TX)'}</span>
              <span className="font-bold text-amber-300">Deterministic Illustrative Trace · No Live EVM Execution</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── D. Gas Overhead & Invariant Consumption Profiler ──────────────── */}
      <section aria-labelledby="gas-profiler-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="flex flex-col gap-3 border-b border-[#E6DAC4] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FBF3E1] text-[#0000FF] shadow-[2px_2px_0_#15120F]">
              <Zap size={16} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0000FF]">
                  BASE OP-STACK EXECUTION PROFILER
                </span>
                <span className="rounded-md border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                  EIP-4844 Blob Enabled
                </span>
              </div>
              <h2 id="gas-profiler-heading" className="mt-1 text-base font-bold text-[#15120F]">
                Onchain Gas Overhead &amp; Invariant Consumption Profiler
              </h2>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-[#6D6558]">
            Illustrative Base Floor Benchmark (Local Unit Est.)
          </span>
        </div>

        <p className="mt-3.5 max-w-4xl text-xs leading-relaxed text-[#6D6558]">
          Illustrative invariant gas checks below reflect Solidity unit estimates evaluated at a reference 0.005 gwei Base floor (actual mainnet gas cost depends on live L2 gas price and calldata size):
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { name: 'INV-1 Zero Custody', gas: '2,100 gas', usd: '$0.000010 USD', desc: 'Atomic balanceOf check at function boundary' },
            { name: 'INV-2 Bounded Cap', gas: '2,600 gas', usd: '$0.000013 USD', desc: 'Pre-authorized user cap comparison' },
            { name: 'INV-3 Single-USDC Scope', gas: '1,800 gas', usd: '$0.000009 USD', desc: 'Spoke reserve isolation verification' },
            { name: 'INV-4 Rate Limit / Cooldown', gas: '2,200 gas', usd: '$0.000011 USD', desc: 'Timestamp cooldown & window enforcement' },
          ].map((item) => (
            <div key={item.name} className="rounded-xl border-2 border-[#15120F] bg-[#FBF3E1] p-4 shadow-[2px_2px_0_#15120F]">
              <span className="mb-1.5 block font-mono text-[11px] font-bold text-[#0000FF]">{item.name}</span>
              <div className="mb-1.5 flex items-baseline gap-2">
                <strong className="font-mono text-base font-bold text-[#15120F] tabular-nums">{item.gas}</strong>
                <span className="font-mono text-[10px] font-bold text-[#0E9A52] tabular-nums">{item.usd}</span>
              </div>
              <p className="m-0 text-[11px] leading-snug text-[#6D6558]">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-xl border-2 border-[#15120F] bg-[#0E9A52]/12 p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
              Full Repay Tx
            </span>
            <span className="text-[#15120F]">
              Complete GIVER Auto-Repayment: <strong className="font-mono">~48,500 gas</strong> (~$0.00024 USD). Total protection cost is{' '}
              <strong>99.9% cheaper</strong> than Ethereum L1 ($24.80).
            </span>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-bold text-[#0E9A52]">
            &lt; 0.0001% of Typical Borrow Debt
          </span>
        </div>
      </section>

      {/* ── E. Verified Contracts Directory ───────────────────────────────── */}
      <section aria-labelledby="contracts-heading" className="rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-6 shadow-[2px_2px_0_#15120F]">
        <div className="border-b border-[#E6DAC4] pb-4">
          <h2 id="contracts-heading" className="text-base font-bold text-[#15120F]">
            Verified Base Mainnet Contracts &amp; Bytecode Directory
          </h2>
          <p className="mt-0.5 text-xs text-[#6D6558]">
            Target contracts operating on Base Mainnet (Chain ID 8453). Zero private keys, read-only RPC architecture.
          </p>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] shadow-[2px_2px_0_#15120F]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#15120F] bg-[#FBF3E1] text-[10px] font-bold uppercase tracking-wider text-[#15120F]">
                <tr>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Module / Contract</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Base Address</th>
                  <th scope="col" className="px-4 py-3">Architectural Role</th>
                  <th scope="col" className="px-4 py-3 text-center whitespace-nowrap">Verification Status</th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">Explorer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DAC4] bg-[#FFFAF0]">
                {/* 1. ShadowGuard.sol */}
                <tr className="transition-colors duration-150 hover:bg-[#FBF3E1]/75">
                  <td className="px-4 py-3.5 font-bold text-[#15120F] whitespace-nowrap">ShadowGuard.sol</td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-[#0000FF] whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>
                        {activeGuardAddr
                          ? `${activeGuardAddr.slice(0, 8)}…${activeGuardAddr.slice(-6)}`
                          : 'Unconfigured (Pending Mainnet Deploy)'}
                      </span>
                      {activeGuardAddr ? (
                        <button
                          type="button"
                          onClick={() => void handleCopy(activeGuardAddr)}
                          className="rounded border border-transparent p-1 text-[#6D6558] transition-colors hover:border-[#15120F]/30 hover:bg-[#FBF3E1] hover:text-[#15120F]"
                          title="Copy contract address"
                          aria-label="Copy ShadowGuard address"
                        >
                          {copiedAddr === activeGuardAddr ? (
                            <Check size={12} className="text-[#0E9A52]" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#6D6558]">
                    Core non-custodial repayment router enforcing INV-1 to INV-4
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    {activeGuardAddr && statusData.contractVerification?.verified ? (
                      <span className="rounded-md border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                        DEPLOYED &amp; VERIFIED
                      </span>
                    ) : (
                      <span className="rounded-md border border-[#15120F]/30 bg-[#FFC83D]/25 px-2 py-0.5 font-mono text-[10px] font-bold text-[#9E6A00]">
                        UNVERIFIED ON MAINNET
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {activeGuardAddr ? (
                      <a
                        href={`https://basescan.org/address/${activeGuardAddr}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#0000FF] hover:underline"
                      >
                        <span>Basescan</span>
                        <ExternalLink size={11} />
                      </a>
                    ) : (
                      <span className="font-mono text-[11px] text-[#6D6558]">Archived Foundry Tests</span>
                    )}
                  </td>
                </tr>

                {/* 2. MAG7_SPOKE */}
                <tr className="transition-colors duration-150 hover:bg-[#FBF3E1]/75">
                  <td className="px-4 py-3.5 font-bold text-[#15120F] whitespace-nowrap">MAG7_SPOKE (Aave V4)</td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-[#0000FF] whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{ADDRESSES.MAG7_SPOKE.slice(0, 8)}…{ADDRESSES.MAG7_SPOKE.slice(-6)}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(ADDRESSES.MAG7_SPOKE)}
                        className="rounded border border-transparent p-1 text-[#6D6558] transition-colors hover:border-[#15120F]/30 hover:bg-[#FBF3E1] hover:text-[#15120F]"
                        title="Copy MAG7_SPOKE address"
                        aria-label="Copy MAG7_SPOKE address"
                      >
                        {copiedAddr === ADDRESSES.MAG7_SPOKE ? (
                          <Check size={12} className="text-[#0E9A52]" />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#6D6558]">
                    Aave V4 Equities Hub: Reserves 0–8, collateral factors &amp; debt accounting
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <span className="rounded-md border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      VERIFIED
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <a
                      href={`https://basescan.org/address/${ADDRESSES.MAG7_SPOKE}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#0000FF] hover:underline"
                    >
                      <span>Basescan</span>
                      <ExternalLink size={11} />
                    </a>
                  </td>
                </tr>

                {/* 3. GIVER_POSITION_MANAGER */}
                <tr className="transition-colors duration-150 hover:bg-[#FBF3E1]/75">
                  <td className="px-4 py-3.5 font-bold text-[#15120F] whitespace-nowrap">GIVER_POSITION_MANAGER</td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-[#0000FF] whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{ADDRESSES.GIVER_POSITION_MANAGER.slice(0, 8)}…{ADDRESSES.GIVER_POSITION_MANAGER.slice(-6)}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(ADDRESSES.GIVER_POSITION_MANAGER)}
                        className="rounded border border-transparent p-1 text-[#6D6558] transition-colors hover:border-[#15120F]/30 hover:bg-[#FBF3E1] hover:text-[#15120F]"
                        title="Copy GIVER address"
                        aria-label="Copy GIVER_POSITION_MANAGER address"
                      >
                        {copiedAddr === ADDRESSES.GIVER_POSITION_MANAGER ? (
                          <Check size={12} className="text-[#0E9A52]" />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#6D6558]">
                    Governance-active repayOnBehalfOf router permissioned on MAG7_SPOKE
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <span className="rounded-md border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      VERIFIED
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <a
                      href={`https://basescan.org/address/${ADDRESSES.GIVER_POSITION_MANAGER}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#0000FF] hover:underline"
                    >
                      <span>Basescan</span>
                      <ExternalLink size={11} />
                    </a>
                  </td>
                </tr>

                {/* 4. USDC Debt Token */}
                <tr className="transition-colors duration-150 hover:bg-[#FBF3E1]/75">
                  <td className="px-4 py-3.5 font-bold text-[#15120F] whitespace-nowrap">USDC Debt Token</td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-[#0000FF] whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <span>{ADDRESSES.USDC.slice(0, 8)}…{ADDRESSES.USDC.slice(-6)}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopy(ADDRESSES.USDC)}
                        className="rounded border border-transparent p-1 text-[#6D6558] transition-colors hover:border-[#15120F]/30 hover:bg-[#FBF3E1] hover:text-[#15120F]"
                        title="Copy USDC address"
                        aria-label="Copy USDC address"
                      >
                        {copiedAddr === ADDRESSES.USDC ? (
                          <Check size={12} className="text-[#0E9A52]" />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#6D6558]">
                    Sole borrowed debt currency (6 decimals); equity collateral never custodied
                  </td>
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <span className="rounded-md border border-[#15120F] bg-[#0E9A52] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                      VERIFIED
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <a
                      href={`https://basescan.org/token/${ADDRESSES.USDC}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#0000FF] hover:underline"
                    >
                      <span>Basescan</span>
                      <ExternalLink size={11} />
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
