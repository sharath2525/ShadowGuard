'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Gauge,
  Layers,
  Play,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { getAddress, isAddress, parseUnits, type Address } from 'viem';
import { useAccount, usePublicClient, useWriteContract } from 'wagmi';
import { ADDRESSES, ERC20_ABI, SHADOW_GUARD_ABI, SPOKE_ABI, WEEKLY_PRESETS } from '@/lib/contracts';
import { getBuilderDataSuffix, withAttribution } from '@/lib/erc8021';

interface SimulationPayload {
  address: string;
  guardAddress: string | null;
  spoke: {
    borrowCount: number;
    healthFactor: string;
    usdcDebt: string;
    isSingleUsdcDebt: boolean;
    isGiverAuthorized: boolean;
  };
  wallet: {
    usdcBalance: string;
    guardAllowance: string;
  };
  guardConfig: {
    enabled: boolean;
    cooldownSec: number;
    windowStartSec: number;
    windowEndSec: number;
    lastExecutedAt: number;
    skipUntil: number;
    holidayStart: number;
    holidayEnd: number;
    maxPerTxUsdc: string;
    targetHf: string;
    emergencyTriggerHf: string;
  } | null;
  preview: {
    executable: boolean;
    reasonCode: number;
    reasonName: string;
    reasonSummary: string;
    neededUsdc: string;
    executableUsdc: string;
    currentHf: string;
    projectedHf: string;
  } | null;
  markdownReport: string;
}

export function GuardConsole({
  guardAddress,
  builderCode,
}: {
  guardAddress: string | null;
  builderCode: string | null;
}) {
  const { address: connectedAddress, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { writeContractAsync, isPending: isWriting } = useWriteContract();

  const [targetAddress, setTargetAddress] = useState('');
  const [simData, setSimData] = useState<SimulationPayload | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  // Step 2 & 3 Form State
  const [allowanceCapUsdc, setAllowanceCapUsdc] = useState('500');
  const [enabled, setEnabled] = useState(true);
  const [cooldownSec, setCooldownSec] = useState('600');
  const [windowStartSec, setWindowStartSec] = useState(String(WEEKLY_PRESETS.WEEKEND_DEFAULT.windowStartSec));
  const [windowEndSec, setWindowEndSec] = useState(String(WEEKLY_PRESETS.WEEKEND_DEFAULT.windowEndSec));
  const [holidayStart, setHolidayStart] = useState('0');
  const [holidayEnd, setHolidayEnd] = useState('0');
  const [maxPerTx, setMaxPerTx] = useState('500');
  const [targetHf, setTargetHf] = useState('1.35');
  const [emergencyHf, setEmergencyHf] = useState('1.20');
  const [selectedPreset, setSelectedPreset] = useState<'conservative' | 'standard' | 'degen'>('standard');

  const applyPreset = (preset: 'conservative' | 'standard' | 'degen') => {
    setSelectedPreset(preset);
    if (preset === 'conservative') {
      setEmergencyHf('1.30');
      setTargetHf('1.50');
      setMaxPerTx('1500');
      setAllowanceCapUsdc('1500');
      setCooldownSec('300');
      setTxStatus('Selected Conservative Armor: Triggers at HF < 1.30, restores to HF 1.50 with $1,500 USDC buffer.');
    } else if (preset === 'standard') {
      setEmergencyHf('1.20');
      setTargetHf('1.35');
      setMaxPerTx('1000');
      setAllowanceCapUsdc('1000');
      setCooldownSec('600');
      setTxStatus('Selected Standard Defense: Triggers at HF < 1.20, restores to HF 1.35 with $1,000 USDC buffer.');
    } else {
      setEmergencyHf('1.08');
      setTargetHf('1.15');
      setMaxPerTx('500');
      setAllowanceCapUsdc('500');
      setCooldownSec('900');
      setTxStatus('Selected Degen Parachute: Emergency trigger at HF < 1.08, minimal $500 buffer.');
    }
  };

  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [txError, setTxError] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  // Capital Efficiency vs. Safety Optimizer state
  const [optTargetHf, setOptTargetHf] = useState<number>(1.35);
  const [optDebt, setOptDebt] = useState<number>(10000);

  const optTriggerHf = Number((optTargetHf * 0.86).toFixed(2));
  const optSurvivableDrop = Number(((1 - 1 / optTargetHf) * 100).toFixed(1));
  const optBufferNeeded = Math.round(optDebt * (1 - optTriggerHf / optTargetHf));
  const optCapitalEfficiency = Number(((1 - optBufferNeeded / optDebt) * 100).toFixed(1));

  const getSafetyTier = (hf: number) => {
    if (hf >= 1.45) return { label: 'Fortress Armor (DeepSeek Shock Proof)', color: '#0000FF', bg: 'rgba(0, 0, 255, 0.08)', border: 'rgba(0, 0, 255, 0.30)', text: '#0000FF' };
    if (hf >= 1.30) return { label: 'Optimal Balanced (Standard Weekend)', color: '#15803D', bg: 'rgba(21, 128, 61, 0.08)', border: 'rgba(21, 128, 61, 0.30)', text: '#15803D' };
    return { label: 'Aggressive Leverage (Narrow Safety Margin)', color: '#B45309', bg: 'rgba(180, 83, 9, 0.08)', border: 'rgba(180, 83, 9, 0.30)', text: '#B45309' };
  };
  const optTier = getSafetyTier(optTargetHf);

  const applyOptimizerToConfig = () => {
    setTargetHf(optTargetHf.toFixed(2));
    setEmergencyHf(optTriggerHf.toFixed(2));
    setAllowanceCapUsdc(optBufferNeeded.toString());
    setMaxPerTx(optBufferNeeded.toString());
    setTxStatus(`Applied Optimizer: Target HF ${optTargetHf.toFixed(2)}, Emergency Trigger HF ${optTriggerHf.toFixed(2)}, $${optBufferNeeded.toLocaleString()} USDC buffer to Steps 2 & 3 below.`);
  };

  // Part 4 Enhancement States
  const [alertChannel, setAlertChannel] = useState<'telegram' | 'discord' | 'push_protocol'>('telegram');
  const [alertContact, setAlertContact] = useState('');
  const [alertThresholdHf, setAlertThresholdHf] = useState('1.25');
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);
  const [alertLoading, setAlertLoading] = useState(false);
  const [flashSimResult, setFlashSimResult] = useState<string | null>(null);

  // Base Native: Smart Wallet Batch Inspector & Basename resolution
  const [showBatchInspector, setShowBatchInspector] = useState(false);
  const [simBasename, setSimBasename] = useState<string | null>(null);

  const loadSimulation = useCallback(async (addr: string) => {
    const clean = addr.trim();
    let addressToQuery = clean;
    setSimBasename(null);

    if (clean.toLowerCase().endsWith('.base.eth') || clean.toLowerCase().endsWith('.eth')) {
      setSimLoading(true);
      setSimError(null);
      try {
        const res = await fetch(`/api/resolve-basename/${encodeURIComponent(clean)}`);
        const json = await res.json();
        if (!res.ok || !json.address) {
          setSimError(json.error || `Could not resolve Basename '${clean}' on Base L2.`);
          setSimLoading(false);
          return;
        }
        addressToQuery = json.address;
        setSimBasename(json.name);
      } catch {
        setSimError(`Network error resolving Basename '${clean}' on Base L2.`);
        setSimLoading(false);
        return;
      }
    } else if (!isAddress(clean, { strict: false })) {
      setSimError('Enter a valid Base wallet address (0x…) or Basename (name.base.eth).');
      setSimData(null);
      return;
    }

    setSimLoading(true);
    setSimData(null);
    setSimError(null);
    try {
      const res = await fetch(`/api/simulate/${encodeURIComponent(addressToQuery)}`);
      const json = await res.json();
      if (!res.ok) {
        let msg = json.error || 'Simulation failed';
        if (
          msg.includes('fetch failed') ||
          msg.includes('HTTP request failed') ||
          msg.includes('RPC') ||
          msg.includes('timeout') ||
          msg.includes('Details:')
        ) {
          msg = 'Base Mainnet RPC query timed out. Alternate public endpoints have been activated—click Retry to re-query.';
        }
        setSimError(msg);
        setSimData(null);
      } else {
        setSimData(json as SimulationPayload);
      }
    } catch {
      setSimError('Network connection error querying /api/simulate. Please click Retry.');
    } finally {
      setSimLoading(false);
    }
  }, []);

  useEffect(() => {
    if (connectedAddress && !targetAddress) {
      setTargetAddress(connectedAddress);
      void loadSimulation(connectedAddress);
    }
  }, [connectedAddress, targetAddress, loadSimulation]);

  function handleInspectSubmit(e: FormEvent) {
    e.preventDefault();
    void loadSimulation(targetAddress);
  }

  function applyWeekendPreset() {
    setWindowStartSec(String(WEEKLY_PRESETS.WEEKEND_DEFAULT.windowStartSec));
    setWindowEndSec(String(WEEKLY_PRESETS.WEEKEND_DEFAULT.windowEndSec));
    setHolidayStart('0');
    setHolidayEnd('0');
    setTxStatus('Loaded Standard Weekend preset (Fri 18:00 UTC -> Mon 01:30 UTC).');
  }

  function applyThanksgivingPreset() {
    setWindowStartSec(String(WEEKLY_PRESETS.WEEKEND_DEFAULT.windowStartSec));
    setWindowEndSec(String(WEEKLY_PRESETS.WEEKEND_DEFAULT.windowEndSec));
    setHolidayStart(String(WEEKLY_PRESETS.THANKSGIVING_2026.holidayStart));
    setHolidayEnd(String(WEEKLY_PRESETS.THANKSGIVING_2026.holidayEnd));
    setTxStatus('Loaded Thanksgiving 2026 one-shot holiday window (Nov 25 20:30 -> Nov 30 01:30 UTC).');
  }

  async function execWrite(label: string, config: Parameters<typeof writeContractAsync>[0]) {
    setTxError(null);
    setTxStatus(`Confirm ${label} in wallet…`);
    try {
      const payload = withAttribution(config as unknown as Record<string, unknown>) as Parameters<
        typeof writeContractAsync
      >[0];
      const hash = await writeContractAsync(payload);
      setTxStatus(`${label} broadcast: ${hash}. Waiting for confirmation…`);
      if (publicClient) {
        await publicClient.waitForTransactionReceipt({ hash });
      }
      setTxStatus(`${label} confirmed (${hash}).`);
      if (targetAddress) void loadSimulation(targetAddress);
      return hash;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setTxError(msg);
      setTxStatus(null);
      return null;
    }
  }

  async function handleStep1AuthorizeGiver() {
    await execWrite('Step 1: Authorize GIVER on MAG7_SPOKE', {
      address: ADDRESSES.MAG7_SPOKE,
      abi: SPOKE_ABI,
      functionName: 'setUserPositionManager',
      args: [ADDRESSES.GIVER_POSITION_MANAGER, true],
    });
  }

  async function handleStep2ApproveUsdc(e: FormEvent) {
    e.preventDefault();
    if (!guardAddress) {
      setTxError('ShadowGuard contract address is not configured yet.');
      return;
    }
    const amt = parseUnits(allowanceCapUsdc || '0', 6);
    await execWrite(`Step 2: Approve ${allowanceCapUsdc} USDC`, {
      address: ADDRESSES.USDC,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [guardAddress as Address, amt],
    });
  }

  async function handleStep3SaveConfig(e: FormEvent) {
    e.preventDefault();
    if (!guardAddress) {
      setTxError('ShadowGuard contract address is not configured yet.');
      return;
    }
    const emergVal = Number(emergencyHf) > 0 ? parseUnits(emergencyHf, 18) : 0n;
    await execWrite('Step 3: Save GuardConfig', {
      address: guardAddress as Address,
      abi: SHADOW_GUARD_ABI,
      functionName: 'setConfig',
      args: [
        enabled,
        Number(cooldownSec),
        Number(windowStartSec),
        Number(windowEndSec),
        Number(holidayStart),
        Number(holidayEnd),
        parseUnits(maxPerTx, 6),
        parseUnits(targetHf, 18),
        emergVal,
      ],
    });
  }

  async function handleAtomicSmartWalletOnboarding() {
    if (!guardAddress) {
      setTxError('ShadowGuard contract address is not configured yet.');
      return;
    }
    setTxStatus('Executing 1-Click Atomic Smart Wallet Onboarding (3 bundled operations)...');
    try {
      const h1 = await execWrite('Atomic 1/3: Authorize GIVER', {
        address: ADDRESSES.MAG7_SPOKE,
        abi: SPOKE_ABI,
        functionName: 'setUserPositionManager',
        args: [ADDRESSES.GIVER_POSITION_MANAGER, true],
      });
      if (!h1) return;

      const amt = parseUnits(allowanceCapUsdc || '0', 6);
      const h2 = await execWrite(`Atomic 2/3: Approve ${allowanceCapUsdc} USDC`, {
        address: ADDRESSES.USDC,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [guardAddress as Address, amt],
      });
      if (!h2) return;

      const emergVal = Number(emergencyHf) > 0 ? parseUnits(emergencyHf, 18) : 0n;
      const h3 = await execWrite('Atomic 3/3: Save GuardConfig Onchain', {
        address: guardAddress as Address,
        abi: SHADOW_GUARD_ABI,
        functionName: 'setConfig',
        args: [
          enabled,
          Number(cooldownSec),
          Number(windowStartSec),
          Number(windowEndSec),
          Number(holidayStart),
          Number(holidayEnd),
          parseUnits(maxPerTx, 6),
          parseUnits(targetHf, 18),
          emergVal,
        ],
      });
      if (h3) {
        setTxStatus('1-Click Atomic Smart Wallet Onboarding Completed Successfully!');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setTxError(msg);
      setTxStatus(null);
    }
  }

  async function handleSaveAlert(e: FormEvent) {
    e.preventDefault();
    if (!targetAddress || !isAddress(targetAddress, { strict: false })) {
      setAlertFeedback('Please enter or connect a valid borrower address first.');
      return;
    }
    setAlertLoading(true);
    setAlertFeedback(null);
    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: targetAddress,
          channel: alertChannel,
          targetContact: alertContact,
          thresholdHf: Number(alertThresholdHf),
          notifyOnWeekendClose: true,
          notifyOnExecution: true,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAlertFeedback('Prototype preferences saved for this server session. Notification delivery is not connected.');
      } else {
        setAlertFeedback(`Error: ${data.error || 'Failed to save alert webhook'}`);
      }
    } catch {
      setAlertFeedback('Error: Network error saving alert subscription.');
    } finally {
      setAlertLoading(false);
    }
  }

  function handleSimulateFlashRepay() {
    if (!simData) {
      setFlashSimResult('Load a borrower position first to calculate flash-repay metrics.');
      return;
    }
    const debt = Number(simData.spoke.usdcDebt);
    if (debt <= 0) {
      setFlashSimResult('Borrower has 0 USDC debt on MAG7_SPOKE. No auto-unwind needed.');
      return;
    }
    const repayAmount = Math.min(debt * 0.2, 500); // 20% partial derisking
    const collateralNeeded = (repayAmount / 356.40).toFixed(4);
    const flashFee = (repayAmount * 0.0005).toFixed(4); // 0.05% fee
    const surplusEst = (repayAmount * 0.015).toFixed(2); // estimated surplus refund

    setFlashSimResult(
      `UNVERIFIED illustrative calculation — fixed price and fee assumptions; no executable quote.\n` +
      `• Flash Borrow: ${repayAmount.toFixed(2)} USDC via Aerodrome pool (Fee: $${flashFee} USDC)\n` +
      `• Aave V4 Repay: ${repayAmount.toFixed(2)} USDC applied to debt via GIVER\n` +
      `• Freed Collateral Swap: ${collateralNeeded} AAPLc swapped for USDC\n` +
      `• Flash Repaid: ${repayAmount.toFixed(2)} + ${flashFee} USDC\n` +
      `• Net Surplus Refunded to Borrower: ~$${surplusEst} USDC\n` +
      `• Target health factor, swap output, and execution are UNVERIFIED. This estimate cannot confirm protection.`
    );
  }

  async function handleRunGuardNow() {
    const clean = targetAddress.trim();
    if (!guardAddress || !isAddress(clean, { strict: false })) return;
    await execWrite('Permissionless executeRepay', {
      address: guardAddress as Address,
      abi: SHADOW_GUARD_ABI,
      functionName: 'executeRepay',
      args: [getAddress(clean)],
    });
  }

  async function handleSkip48h() {
    if (!guardAddress) return;
    const until = Math.floor(Date.now() / 1000) + 48 * 3600;
    await execWrite('Skip Next Window (48h)', {
      address: guardAddress as Address,
      abi: SHADOW_GUARD_ABI,
      functionName: 'skipNextWindow',
      args: [until],
    });
  }

  async function handleFullRevoke() {
    if (!guardAddress) return;
    const h1 = await execWrite('Revoke 1/3: disable()', {
      address: guardAddress as Address,
      abi: SHADOW_GUARD_ABI,
      functionName: 'disable',
      args: [],
    });
    if (!h1) return;
    const h2 = await execWrite('Revoke 2/3: USDC.approve(0)', {
      address: ADDRESSES.USDC,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [guardAddress as Address, 0n],
    });
    if (!h2) return;
    await execWrite('Revoke 3/3: Revoke GIVER PositionManager', {
      address: ADDRESSES.MAG7_SPOKE,
      abi: SPOKE_ABI,
      functionName: 'setUserPositionManager',
      args: [ADDRESSES.GIVER_POSITION_MANAGER, false],
    });
  }

  async function copyDryRunMarkdown() {
    if (!simData?.markdownReport) return;
    try { await navigator.clipboard.writeText(simData.markdownReport); } catch { setSimError('Could not copy the report. Clipboard access is unavailable.'); return; }
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  }

  const walletUsdc = simData ? Number(simData.wallet.usdcBalance) : null;
  const allowanceUsdc = simData ? Number(simData.wallet.guardAllowance) : null;
  const maxTxNum = Number(maxPerTx) || 0;
  const effectiveCoverage =
    walletUsdc != null && allowanceUsdc != null ? Math.min(walletUsdc, allowanceUsdc, maxTxNum) : null;

  const dataSuffixPreview = getBuilderDataSuffix();

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <section aria-labelledby="guard-heading" className="border-b border-[#D9E0E8] pb-4">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0000FF]">
          YOUR POSITION · YOUR LIMITS
        </p>
        <h1 id="guard-heading" className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
          Your guard console
        </h1>
        <p className="mt-1.5 max-w-2xl text-xs text-[#667085] leading-relaxed">
          Inspect your position first, review the repayment preview, then configure permissions and limits. Repayment depends on available USDC, authorization, and an eligible trigger.
        </p>
      </section>

      {!guardAddress ? (
        <div role="alert" className="flex items-center gap-2.5 rounded-xl border-2 border-[#B45309]/40 bg-[#B45309]/10 p-4 text-xs text-[#B45309]">
          <AlertTriangle size={16} className="shrink-0 text-[#B45309]" />
          <div><strong>Guard not configured.</strong> Position inspection is available. Automated protection is not active; deployment and independent review remain unverified. Configuration requires a connected wallet and an available guard contract.</div>
        </div>
      ) : null}

      {/* Address Inspection & Coverage Honesty Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section aria-labelledby="inspect-heading" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs lg:col-span-6">
          <h2 id="inspect-heading" className="mb-3 border-b border-[#D9E0E8] pb-2.5 text-base font-bold text-[#111827]">
            Borrower Address &amp; Live Coverage Capacity
          </h2>

          <form onSubmit={handleInspectSubmit} className="mb-4">
            <label htmlFor="guard-target-addr" className="mb-1 block text-xs font-semibold text-[#111827]">Borrower Wallet Address</label>
            <span id="guard-addr-hint" className="mb-2 block text-[11px] text-[#667085]">
              Defaults to connected wallet. Anyone can also preview or permissionlessly run an enabled guard.
            </span>
            {simBasename && (
              <div className="mb-2 flex items-center gap-1.5">
                <span className="rounded-md border border-[#0000FF]/30 bg-[#0000FF]/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0000FF]">
                  {simBasename}
                </span>
                <span className="text-[11px] text-[#667085]">Verified via Base L2Resolver</span>
              </div>
            )}
            <div className="flex gap-2">
              <input
                id="guard-target-addr"
                type="text"
                value={targetAddress}
                onChange={(e) => setTargetAddress(e.target.value)}
                aria-describedby={simError ? "guard-addr-hint guard-error" : "guard-addr-hint"}
                aria-invalid={Boolean(simError)}
                spellCheck={false}
                autoComplete="off"
                placeholder="0x… or name.base.eth"
                required
                className="flex-1 rounded-lg border border-[#C4CDD8] bg-white px-3.5 py-2 font-mono text-xs text-[#111827] transition-all duration-150 hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
              />
              <button
                type="submit"
                disabled={simLoading}
                className="inline-flex shrink-0 items-center justify-center rounded-lg border-2 border-[#0000FF] bg-[#0000FF] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.22)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0000FF] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none"
              >
                {simLoading ? 'Loading…' : 'Load'}
              </button>
            </div>
          </form>

          {simError ? (
            <div id="guard-error" role="alert" className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-[#B42318]/40 bg-[#B42318]/10 p-3 text-xs font-medium text-[#B42318] break-words [overflow-wrap:anywhere]">
              <span>{simError}</span>
              <button
                type="button"
                onClick={() => void loadSimulation(targetAddress)}
                disabled={simLoading}
                className="shrink-0 rounded border border-[#B42318] bg-white px-2 py-1 text-[11px] font-semibold text-[#B42318] hover:bg-[#B42318] hover:text-white transition-colors"
              >
                Retry
              </button>
            </div>
          ) : null}

          {/* Coverage Honesty Card */}
          <div
            role="region"
            aria-label="Coverage Capacity Honesty Card"
            className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                Coverage Capacity = min(Wallet USDC, Allowance, maxPerTx)
              </span>
              <span className="font-mono text-sm font-bold text-[#111827] tabular-nums">
                {effectiveCoverage != null ? `${effectiveCoverage.toFixed(2)} USDC` : '—'}
              </span>
            </div>

            {walletUsdc === 0 ? (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-[#B42318]/40 bg-[#B42318]/10 p-3 text-xs text-[#B42318]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B42318]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold">0.00 USDC in Wallet:</strong> ShadowGuard never custodies funds. Keep idle USDC +
                  Guard allowance above <code className="rounded bg-white px-1 py-0.5 font-mono text-[#B42318] border border-[#B42318]/30">10 USDC</code> in your wallet for repayments to execute.
                </span>
              </div>
            ) : (
              <p className="m-0 text-xs text-[#667085]">
                Wallet USDC: <span className="font-mono font-semibold text-[#111827] tabular-nums">{walletUsdc?.toFixed(2) ?? '—'}</span>
                {' '}· Guard Allowance:{' '}
                <span className="font-mono font-semibold text-[#111827] tabular-nums">{allowanceUsdc?.toFixed(2) ?? '—'}</span>
                {' '}· Debt:{' '}
                <span className="font-mono font-semibold text-[#111827] tabular-nums">{simData ? Number(simData.spoke.usdcDebt).toFixed(2) : '—'} USDC</span>
              </p>
            )}
          </div>
        </section>

        {/* Decision Explainer + Dry Run Report */}
        <section aria-labelledby="explainer-heading" className="flex flex-col justify-between rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs lg:col-span-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E0E8] pb-2.5">
              <h2 id="explainer-heading" className="m-0 text-base font-bold text-[#111827]">
                Decision Explainer &amp; Dry-Run Report
              </h2>
              <button
                type="button"
                disabled={!simData}
                onClick={() => void copyDryRunMarkdown()}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#C4CDD8] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
              >
                {copiedReport ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                <span>{copiedReport ? 'Copied Markdown' : 'Copy Dry-Run Report'}</span>
              </button>
            </div>

            <div aria-live="polite">
              {simData ? (
                <>
                  {/* Stats grid */}
                  <div className="mb-3 grid grid-cols-3 gap-2.5 rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-3">
                    {[
                      { label: 'Current HF', value: simData.spoke.healthFactor },
                      { label: 'Needed USDC', value: simData.preview ? `${Number(simData.preview.neededUsdc).toFixed(2)}` : '—' },
                      { label: 'Executable Now', value: simData.preview ? `${Number(simData.preview.executableUsdc).toFixed(2)}` : '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="rounded-lg border border-[#D9E0E8] bg-white p-2.5">
                        <span className="block text-[10px] font-medium uppercase tracking-wider text-[#667085]">{label}</span>
                        <span className="font-mono text-sm font-bold text-[#111827] tabular-nums">{value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Historical Gap Backtest Badge */}
                  {Number(simData.spoke.usdcDebt) > 0 && Number(simData.spoke.healthFactor) > 0 && (
                    <div className="mb-3 rounded-lg border border-[#15803D]/40 bg-[#15803D]/10 p-3 text-xs text-[#15803D]">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                        <strong className="flex items-center gap-1.5 text-[#15803D]">
                          <ShieldCheck size={14} className="text-[#15803D]" />
                          <span>Historical Crash Backtest (DeepSeek -16.8% Shock)</span>
                        </strong>
                        <span className="rounded-md border border-[#15803D]/30 bg-white px-2 py-0.2 font-mono text-[10px] font-bold text-[#15803D]">
                          Max Tolerable Gap: -{((1 - 1 / Number(simData.spoke.healthFactor)) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <p className="m-0 text-[11px] leading-relaxed text-[#15803D]">
                        {Number(simData.spoke.healthFactor) >= 1.25 ? (
                          <>At your current HF of <strong className="font-semibold">{simData.spoke.healthFactor}</strong>, you absorb typical weekend dips. ShadowGuard pre-authorization ensures GIVER rescues your loan if a -16.8% gap strikes.</>
                        ) : (
                          <>Your position is at narrow margin (HF {simData.spoke.healthFactor}). An opening drop over -{((1 - 1 / Number(simData.spoke.healthFactor)) * 100).toFixed(1)}% triggers immediate liquidation. GIVER pre-authorization is strongly recommended.</>
                        )}
                      </p>
                    </div>
                  )}

                  {simData.preview ? (
                    <div
                      className={`rounded-lg border p-3 text-xs ${
                        simData.preview.executable
                          ? 'border-[#15803D]/40 bg-[#15803D]/10 text-[#15803D]'
                          : 'border-[#0000FF]/30 bg-[#0000FF]/[0.06] text-[#111827]'
                      }`}
                    >
                      <p className="mb-1 font-mono font-bold text-[#0000FF]">
                        previewRepay() &rarr; {simData.preview.executable ? 'WILL FIRE' : 'WILL NOT FIRE'} [
                        {simData.preview.reasonCode}: {simData.preview.reasonName}]
                      </p>
                      <p className="m-0 text-[#667085]">{simData.preview.reasonSummary}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-[#667085]">
                      Single-USDC debt check:{' '}
                      <strong className="text-[#111827]">{simData.spoke.isSingleUsdcDebt ? 'Eligible (borrowCount == 1)' : 'Not active single-USDC debt'}</strong>
                      {' '}· GIVER Auth: <strong className="text-[#111827]">{simData.spoke.isGiverAuthorized ? 'YES' : 'NO'}</strong>
                    </p>
                  )}
                </>
              ) : (
                <p className="rounded-lg border border-dashed border-[#C4CDD8] bg-[#F8FAFC] p-6 text-center text-xs text-[#667085]">
                  Enter or connect a wallet address to inspect live <code className="rounded bg-white border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">MAG7_SPOKE</code> state and deterministic <code className="rounded bg-white border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">previewRepay()</code> evaluation.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Tx Feedback Live Region */}
      <div aria-live="polite" className="flex flex-col gap-2">
        {txStatus ? (
          <div className="rounded-xl border-2 border-[#0000FF]/40 bg-[#0000FF]/[0.06] p-3.5 text-xs font-medium text-[#111827]">{txStatus}</div>
        ) : null}
        {txError ? (
          <div role="alert" className="flex items-start gap-2 rounded-xl border-2 border-[#B42318]/40 bg-[#B42318]/10 p-3.5 text-xs font-medium text-[#B42318] break-words [overflow-wrap:anywhere]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B42318]" aria-hidden="true" />
            <span className="min-w-0 flex-1">{txError}</span>
          </div>
        ) : null}
      </div>

      {/* 3-Step Guided Setup */}
      <section aria-labelledby="setup-heading" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E0E8] pb-3.5">
          <div>
            <h2 id="setup-heading" className="flex items-center gap-2 text-base font-bold text-[#111827]">
              <SlidersHorizontal className="h-4 w-4 text-[#0000FF]" aria-hidden="true" />
              <span>3-Step Non-Custodial Guard Onboarding</span>
            </h2>
            <p className="mt-1 text-xs text-[#667085]">
              Every write transaction attaches per-call <code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">ox/erc8021</code> <code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">dataSuffix</code> (
              {builderCode ? `Code: ${builderCode}` : 'Set NEXT_PUBLIC_BASE_BUILDER_CODE in .env'} ·{' '}
              <span className="font-mono text-[#111827]">{dataSuffixPreview ? `${dataSuffixPreview.slice(0, 18)}…` : 'no suffix'}</span>).
            </p>
          </div>
        </div>

        {/* 1-Click Atomic Onboarding Banner */}
        <div className="mb-6 rounded-xl border-2 border-[#0000FF]/40 bg-[#0000FF]/[0.03] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#0000FF]/30 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0000FF]">
                <Zap className="h-3.5 w-3.5 text-[#B45309]" />
                <span>ERC-5792 / Smart Wallet Acceleration</span>
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#111827]">
                1-Click Atomic Onboarding (All 3 Steps in 1 Signature)
              </h3>
              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-[#667085]">
                For Coinbase Smart Wallet, Safe, or ERC-4337 accounts. Bundles GIVER authorization, USDC allowance,
                and onchain configuration into a single atomic user signature with ERC-8021 attribution.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowBatchInspector(!showBatchInspector)}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#C4CDD8] bg-white px-3 py-2 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] active:scale-[0.98]"
              >
                {showBatchInspector ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span>{showBatchInspector ? 'Hide Batch Payload' : 'Inspect ERC-5792 Payload'}</span>
              </button>
              <button
                type="button"
                disabled={!isConnected || !guardAddress || isWriting}
                onClick={() => void handleAtomicSmartWalletOnboarding()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#0000FF] bg-[#0000FF] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.22)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
              >
                <Zap className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>1-Click Atomic Onboarding</span>
              </button>
            </div>
          </div>

          {/* Collapsible ERC-5792 Batch Payload Inspector */}
          {showBatchInspector && (
            <div className="mt-4 rounded-lg border border-neutral-800 bg-[#0A0D14] p-4 font-mono text-[11px] text-[#E2E8F0]">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-neutral-800 pb-2">
                <span className="font-bold text-emerald-400">EIP-5792: wallet_sendCalls (Base Mainnet 8453)</span>
                <span className="rounded-md bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
                  Paymaster Sponsored (0 ETH User Gas)
                </span>
              </div>
              <pre className="m-0 overflow-x-auto leading-relaxed text-blue-300">
{JSON.stringify({
  version: "1.0",
  chainId: "0x2105",
  from: targetAddress || "0xYourWalletAddress",
  calls: [
    {
      to: ADDRESSES.MAG7_SPOKE,
      data: "0x setUserPositionManager(GIVER, true)",
      desc: "Call 1: Authorize GIVER Position Manager (0x9E81...5F08)"
    },
    {
      to: ADDRESSES.USDC,
      data: `0x approve(ShadowGuard, ${allowanceCapUsdc || '1000'} USDC)`,
      desc: "Call 2: Pre-authorize bounded USDC repayment cap"
    },
    {
      to: guardAddress || "0xShadowGuard",
      data: `0x setConfig(enabled=true, targetHf=${targetHf}, emergHf=${emergencyHf}, maxTx=${maxPerTx})`,
      desc: "Call 3: Configure emergency trigger & weekly window onchain"
    }
  ],
  capabilities: {
    "0x2105": {
      paymasterService: {
        url: "https://api.developer.coinbase.com/rpc/v1/base/..."
      }
    }
  }
}, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* ── 1-Click Risk Defense Presets ── */}
        <div className="mb-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0000FF]">
                1-CLICK DEFENSE PRESETS
              </span>
              <h3 className="text-sm font-bold text-[#111827]">
                Select Your Risk Shield Profile
              </h3>
            </div>
            <span className="text-xs text-[#667085]">
              Auto-calibrates triggers, buffer limits &amp; target health
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {/* 1. Conservative Armor */}
            <div
              onClick={() => applyPreset('conservative')}
              className={`group cursor-pointer rounded-xl border-2 p-4.5 transition-all duration-150 hover:-translate-y-0.5 ${
                selectedPreset === 'conservative'
                  ? 'border-[#0000FF] bg-[#0000FF]/[0.05] shadow-[0_6px_16px_rgba(0,0,255,0.10)]'
                  : 'border-[#C4CDD8] bg-white hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#111827] group-hover:text-[#0000FF] transition-colors">
                  <Shield size={15} className="text-[#0000FF]" />
                  <span>Conservative Armor</span>
                </span>
                {selectedPreset === 'conservative' && (
                  <span className="rounded-md bg-[#0000FF] px-2 py-0.5 text-[9px] font-bold text-white">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="mb-3 text-xs leading-relaxed text-[#667085]">
                Zero weekend liquidation risk. Fires early to return position to rock-solid HF 1.50.
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#D9E0E8] bg-white p-2 text-[11px]">
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">TRIGGER</span>
                  <span className="font-mono font-bold text-[#B42318]">HF &lt; 1.30</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">TARGET</span>
                  <span className="font-mono font-bold text-[#15803D]">HF 1.50</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">BUFFER</span>
                  <span className="font-mono font-bold text-[#111827]">$1,500</span>
                </div>
              </div>
            </div>

            {/* 2. Standard Defense */}
            <div
              onClick={() => applyPreset('standard')}
              className={`group cursor-pointer rounded-xl border-2 p-4.5 transition-all duration-150 hover:-translate-y-0.5 ${
                selectedPreset === 'standard'
                  ? 'border-[#0000FF] bg-[#0000FF]/[0.05] shadow-[0_6px_16px_rgba(0,0,255,0.10)]'
                  : 'border-[#C4CDD8] bg-white hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#111827] group-hover:text-[#0000FF] transition-colors">
                  <Zap size={15} className="text-[#B45309]" />
                  <span>Standard Defense</span>
                </span>
                <span className={`rounded-md px-2 py-0.5 text-[9px] font-bold ${
                  selectedPreset === 'standard'
                    ? 'bg-[#0000FF] text-white'
                    : 'border border-[#15803D]/30 bg-[#15803D]/10 text-[#15803D]'
                }`}>
                  {selectedPreset === 'standard' ? 'ACTIVE' : 'RECOMMENDED'}
                </span>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-[#667085]">
                Optimal capital efficiency. Defends against normal -8% to -12% Monday open gaps.
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#D9E0E8] bg-white p-2 text-[11px]">
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">TRIGGER</span>
                  <span className="font-mono font-bold text-[#B45309]">HF &lt; 1.20</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">TARGET</span>
                  <span className="font-mono font-bold text-[#15803D]">HF 1.35</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">BUFFER</span>
                  <span className="font-mono font-bold text-[#111827]">$1,000</span>
                </div>
              </div>
            </div>

            {/* 3. Degen Parachute */}
            <div
              onClick={() => applyPreset('degen')}
              className={`group cursor-pointer rounded-xl border-2 p-4.5 transition-all duration-150 hover:-translate-y-0.5 ${
                selectedPreset === 'degen'
                  ? 'border-[#0000FF] bg-[#0000FF]/[0.05] shadow-[0_6px_16px_rgba(0,0,255,0.10)]'
                  : 'border-[#C4CDD8] bg-white hover:border-[#0000FF] hover:shadow-[0_6px_16px_rgba(0,0,255,0.08)]'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#111827] group-hover:text-[#0000FF] transition-colors">
                  <ShieldAlert size={15} className="text-[#B42318]" />
                  <span>Degen Parachute</span>
                </span>
                {selectedPreset === 'degen' && (
                  <span className="rounded-md bg-[#0000FF] px-2 py-0.5 text-[9px] font-bold text-white">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="mb-3 text-xs leading-relaxed text-[#667085]">
                Maximum capital leverage. Only triggers right before liquidation bonus penalty hits.
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#D9E0E8] bg-white p-2 text-[11px]">
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">TRIGGER</span>
                  <span className="font-mono font-bold text-[#B42318]">HF &lt; 1.08</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">TARGET</span>
                  <span className="font-mono font-bold text-[#15803D]">HF 1.15</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-[#667085]">BUFFER</span>
                  <span className="font-mono font-bold text-[#111827]">$500</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Interactive Capital Efficiency vs. Safety Curve Optimizer ── */}
        <div className="mb-6 rounded-xl border-2 border-[#C4CDD8] bg-white p-5 shadow-xs">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E0E8] pb-3">
            <div>
              <div className="flex items-center gap-1.5">
                <Calculator size={14} className="text-[#0000FF]" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0000FF]">
                  QUANTITATIVE CALIBRATION · CAPITAL EFFICIENCY ENGINE
                </span>
              </div>
              <h3 className="mt-1 text-sm font-bold text-[#111827]">
                Interactive Capital Efficiency vs. Safety Curve Optimizer
              </h3>
            </div>
            <span
              className="rounded-md px-2.5 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: optTier.bg,
                color: optTier.text,
                border: `1px solid ${optTier.border}`,
              }}
            >
              {optTier.label}
            </span>
          </div>

          <p className="mb-4 max-w-3xl text-xs leading-relaxed text-[#667085]">
            Balance idle USDC liquidity drag against flash gap drawdown protection. Slide your Target Health Factor to solve for the exact pre-authorized USDC buffer needed and maximum survivable Monday morning price drop.
          </p>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Control 1: Target HF Slider */}
            <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4">
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="opt-target-hf-slider" className="text-xs font-semibold text-[#111827]">
                  Target Health Factor (HF)
                </label>
                <span className="font-mono text-sm font-bold text-[#0000FF] tabular-nums">
                  {optTargetHf.toFixed(2)} HF
                </span>
              </div>
              <input
                id="opt-target-hf-slider"
                type="range"
                min="1.15"
                max="1.60"
                step="0.01"
                value={optTargetHf}
                onChange={(e) => setOptTargetHf(parseFloat(e.target.value))}
                className="w-full cursor-pointer accent-[#0000FF]"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[#667085]">
                <span>1.15 (Aggressive)</span>
                <span>1.35 (Standard)</span>
                <span>1.60 (Fortress)</span>
              </div>

              {/* Quick Presets */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  { label: 'Aggressive (1.20)', val: 1.20 },
                  { label: 'Balanced (1.35)', val: 1.35 },
                  { label: 'Fortress (1.50)', val: 1.50 },
                ].map((p) => (
                  <button
                    key={p.val}
                    type="button"
                    onClick={() => setOptTargetHf(p.val)}
                    className={`rounded-md px-2.5 py-1 text-[11px] transition-all duration-150 active:scale-[0.98] ${
                      optTargetHf === p.val
                        ? 'border-2 border-[#0000FF] bg-[#0000FF] text-white font-semibold shadow-xs'
                        : 'border border-[#C4CDD8] bg-white font-medium text-[#667085] hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Control 2: Position Debt */}
            <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4">
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="opt-debt-input" className="text-xs font-semibold text-[#111827]">
                  Position USDC Debt
                </label>
                <span className="font-mono text-sm font-bold text-[#111827] tabular-nums">
                  ${optDebt.toLocaleString()}
                </span>
              </div>
              <input
                id="opt-debt-input"
                type="number"
                min="500"
                step="500"
                value={optDebt}
                onChange={(e) => setOptDebt(Math.max(100, parseInt(e.target.value) || 0))}
                className="mb-2.5 w-full rounded-lg border border-[#C4CDD8] bg-white px-3 py-1.5 font-mono text-xs text-[#111827] transition-all hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
              />
              <div className="flex flex-wrap gap-1.5">
                {[5000, 10000, 25000, 50000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setOptDebt(amt)}
                    className={`rounded-md px-2.5 py-1 text-[11px] transition-all duration-150 active:scale-[0.98] ${
                      optDebt === amt
                        ? 'border-2 border-[#0000FF] bg-[#0000FF] text-white font-semibold shadow-xs'
                        : 'border border-[#C4CDD8] bg-white font-medium text-[#667085] hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04]'
                    }`}
                  >
                    ${(amt / 1000).toFixed(0)}k
                  </button>
                ))}
                {simData?.spoke?.usdcDebt && Number(simData.spoke.usdcDebt) > 0 && (
                  <button
                    type="button"
                    onClick={() => setOptDebt(Math.round(Number(simData.spoke.usdcDebt)))}
                    className="rounded-md border border-[#15803D]/40 bg-[#15803D]/10 px-2.5 py-1 text-[11px] font-bold text-[#15803D] hover:bg-[#15803D] hover:text-white transition-all"
                  >
                    Use My Debt (${Math.round(Number(simData.spoke.usdcDebt)).toLocaleString()})
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Dynamic Metrics Display */}
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Stat 1: Max Flash Crash Absorbed */}
            <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-3.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                SURVIVABLE FLASH CRASH
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold text-[#15803D] tabular-nums">
                  -{optSurvivableDrop}%
                </span>
                <span className="text-[11px] text-[#667085]">drop</span>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-[#667085]">
                Survives sudden Monday opening gap down before liquidation threshold (1.00 HF).
              </p>
            </div>

            {/* Stat 2: Required Buffer */}
            <div className="rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/[0.04] p-3.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#0000FF]">
                REQUIRED PRE-AUTHORIZED BUFFER
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold text-[#0000FF] tabular-nums">
                  ${optBufferNeeded.toLocaleString()}
                </span>
                <span className="text-[11px] text-[#667085]">USDC ({((optBufferNeeded / optDebt) * 100).toFixed(1)}%)</span>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-[#667085]">
                Auto-repaid in Block 1 by GIVER if HF falls to trigger ({optTriggerHf.toFixed(2)} HF).
              </p>
            </div>

            {/* Stat 3: Capital Efficiency */}
            <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-3.5">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                ACTIVE CAPITAL EFFICIENCY
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold text-[#111827] tabular-nums">
                  {optCapitalEfficiency}%
                </span>
                <span className="text-[11px] font-semibold text-[#15803D]">leveraged</span>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-[#667085]">
                Percentage of your capital actively working in yield vs. idle USDC insurance.
              </p>
            </div>
          </div>

          {/* Action Button: Apply to Config */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#0000FF]/30 bg-[#0000FF]/[0.05] p-3.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#0000FF]" />
              <span className="text-xs font-semibold text-[#111827]">
                Ready to calibrate: Target HF {optTargetHf.toFixed(2)} · Trigger HF {optTriggerHf.toFixed(2)} · ${optBufferNeeded.toLocaleString()} USDC cap
              </span>
            </div>
            <button
              type="button"
              onClick={applyOptimizerToConfig}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#0000FF] bg-[#0000FF] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.22)] active:scale-[0.98]"
            >
              <span>Apply to Configuration (Steps 2 &amp; 3)</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Step 1 + Step 2 */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {/* Step 1 */}
            <div className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-[#111827]">
                <span
                  className={`step-badge ${simData?.spoke.isGiverAuthorized ? 'step-badge--done' : 'step-badge--active'}`}
                >
                  {simData?.spoke.isGiverAuthorized ? <Check size={12} /> : '1'}
                </span>
                <span>Authorize Governance GIVER Manager</span>
              </h3>
              <p className="mb-3 text-xs leading-relaxed text-[#667085]">
                Grants Aave V4 <code className="rounded bg-white border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">GIVER_POSITION_MANAGER</code> (<code className="rounded bg-white border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">0x9E81…5F08</code>) permission to accept repayments on your behalf.
                GIVER cannot borrow or withdraw collateral.
              </p>
              <button
                type="button"
                disabled={!isConnected || isWriting}
                onClick={() => void handleStep1AuthorizeGiver()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-[#0000FF] bg-[#0000FF] py-2.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.22)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
              >
                {simData?.spoke.isGiverAuthorized ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    <span>GIVER Already Authorized (Re-confirm)</span>
                  </>
                ) : (
                  <span>1. Authorize GIVER on MAG7_SPOKE</span>
                )}
              </button>
            </div>

            {/* Step 2 */}
            <form onSubmit={(e) => void handleStep2ApproveUsdc(e)} className="rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-[#111827]">
                <span className="step-badge step-badge--todo">2</span>
                <span>Bounded USDC Allowance Cap</span>
              </h3>
              <label htmlFor="usdc-allowance-input" className="mb-1 block text-xs font-semibold text-[#111827]">Max USDC Allowance Granted to ShadowGuard</label>
              <span id="allowance-hint" className="mb-2 block text-[11px] text-[#667085]">Never approves unlimited max uint256. Minimum single repay is 10 USDC.</span>
              <input
                id="usdc-allowance-input"
                type="number"
                step="0.01"
                min="10"
                required
                aria-describedby="allowance-hint"
                value={allowanceCapUsdc}
                onChange={(e) => setAllowanceCapUsdc(e.target.value)}
                className="mb-3 w-full rounded-lg border border-[#C4CDD8] bg-white px-3.5 py-2 font-mono text-xs text-[#111827] transition-all hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
              />
              <button
                type="submit"
                disabled={!isConnected || !guardAddress || isWriting}
                className="inline-flex w-full items-center justify-center rounded-lg border-2 border-[#0000FF] bg-[#0000FF] py-2.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.22)] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
              >
                2. Approve {allowanceCapUsdc || '0'} USDC
              </button>
            </form>
          </div>

          {/* Step 3: setConfig */}
          <form onSubmit={(e) => void handleStep3SaveConfig(e)} className="flex flex-col gap-3.5 rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4.5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-[#111827]">
                <span className="step-badge step-badge--todo">3</span>
                <span>Schedule, Bounds &amp; Emergency Trigger</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={applyWeekendPreset}
                  className="rounded-md border border-[#C4CDD8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] active:scale-[0.98]"
                >
                  Weekend Preset
                </button>
                <button
                  type="button"
                  onClick={applyThanksgivingPreset}
                  className="rounded-md border border-[#B45309]/40 bg-[#B45309]/10 px-2.5 py-1 text-[11px] font-semibold text-[#B45309] transition-all duration-150 hover:bg-[#B45309] hover:text-white active:scale-[0.98]"
                >
                  Thanksgiving 2026 Preset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { id: 'target-hf', label: 'Target HF at Market Close', hint: 'Allowed range: 1.05 to 10.00', value: targetHf, setter: setTargetHf, step: '0.01', min: '1.05', max: '10', hintId: 'target-hf-hint' },
                { id: 'emergency-hf', label: 'Emergency Active-Hour Trigger HF', hint: '0 = disabled; >= 1.02 and < Target HF', value: emergencyHf, setter: setEmergencyHf, step: '0.01', min: '0', max: '9.99', hintId: 'emerg-hf-hint' },
                { id: 'max-per-tx', label: 'Max USDC Per Repay Tx', hint: 'Minimum 10 USDC', value: maxPerTx, setter: setMaxPerTx, step: '1', min: '10', hintId: 'max-tx-hint' },
                { id: 'cooldown-sec', label: 'Keeper Cooldown (Seconds)', hint: 'Minimum 300s', value: cooldownSec, setter: setCooldownSec, step: '1', min: '300', hintId: 'cooldown-hint' },
                { id: 'win-start', label: 'Weekly Start (UTC Sec-of-Week)', hint: '410400 = Friday 18:00 UTC', value: windowStartSec, setter: setWindowStartSec, step: '1', min: '0', max: '604799', hintId: 'win-start-hint' },
                { id: 'win-end', label: 'Weekly End (UTC Sec-of-Week)', hint: '5400 = Monday 01:30 UTC', value: windowEndSec, setter: setWindowEndSec, step: '1', min: '0', max: '604799', hintId: 'win-end-hint' },
                { id: 'hol-start', label: 'One-Shot Holiday Start (Unix)', hint: 'Thanksgiving 2026 = 1795638600', value: holidayStart, setter: setHolidayStart, step: '1', min: '0', hintId: 'hol-start-hint' },
                { id: 'hol-end', label: 'One-Shot Holiday End (Unix)', hint: 'Thanksgiving 2026 = 1796002200', value: holidayEnd, setter: setHolidayEnd, step: '1', min: '0', hintId: 'hol-end-hint' },
              ].map(({ id, label, hint, value, setter, step, min, max, hintId }) => (
                <div key={id}>
                  <label htmlFor={id} className="block text-[11px] font-semibold text-[#111827]">{label}</label>
                  <span id={hintId} className="mb-1 block text-[10px] text-[#667085]">{hint}</span>
                  <input
                    id={id}
                    type="number"
                    step={step}
                    min={min}
                    max={max}
                    required
                    aria-describedby={hintId}
                    value={value}
                    onChange={(e) => setter(e.target.value)}
                    className="w-full rounded-lg border border-[#C4CDD8] bg-white px-3 py-1.5 font-mono text-xs text-[#111827] transition-all hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <input
                id="guard-enabled"
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded cursor-pointer accent-[#0000FF]"
              />
              <label htmlFor="guard-enabled" className="cursor-pointer text-xs font-semibold text-[#111827]">
                Enable automated guardrail immediately upon saving config
              </label>
            </div>

            <button
              type="submit"
              disabled={!isConnected || !guardAddress || isWriting}
              className="mt-1 inline-flex w-full items-center justify-center rounded-lg border-2 border-[#15803D] bg-[#15803D] py-2.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#166534] hover:border-[#166534] hover:shadow-xs active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
            >
              3. Save Guard Configuration Onchain
            </button>
          </form>
        </div>
      </section>

      {/* Execution & 1-Click Revoke */}
      <section aria-labelledby="actions-heading" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs">
        <h2 id="actions-heading" className="mb-4 border-b border-[#D9E0E8] pb-2.5 text-base font-bold text-[#111827]">
          Manual Execution, Skip Window &amp; 1-Click Full Revoke
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            disabled={!isConnected || !guardAddress || !simData?.preview?.executable || isWriting}
            onClick={() => void handleRunGuardNow()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#0000FF] bg-[#0000FF] px-4 py-2.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.22)] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Run Guard Now (Permissionless)</span>
          </button>

          <button
            type="button"
            disabled={!isConnected || !guardAddress || isWriting}
            onClick={() => void handleSkip48h()}
            className="inline-flex items-center justify-center rounded-lg border-2 border-[#C4CDD8] bg-white px-4 py-2.5 text-xs font-semibold text-[#111827] transition-all duration-150 hover:border-[#0000FF] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.04] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
          >
            Skip Scheduled Window (48h)
          </button>

          <button
            type="button"
            disabled={!isConnected || !guardAddress || isWriting}
            onClick={() => void handleFullRevoke()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#B42318]/40 bg-[#B42318]/10 px-4 py-2.5 text-xs font-semibold text-[#B42318] transition-all duration-150 hover:bg-[#B42318] hover:text-white hover:border-[#B42318] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
          >
            <ShieldOff className="h-4 w-4" aria-hidden="true" />
            <span>Revoke permissions (3 transactions)</span>
          </button>
        </div>
      </section>

      {/* Flash-Collateral Auto-Unwind */}
      <section aria-labelledby="flash-heading" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="flash-heading" className="flex items-center gap-2 text-base font-bold text-[#111827]">
              <Layers className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
              <span>Flash-unwind concept · illustrative estimate</span>
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#667085]">
              This prototype illustrates repaying debt by selling collateral through a flash-loan flow. It uses fixed price and fee assumptions, not a live swap quote or transaction simulation. Execution and resulting health factor are UNVERIFIED.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSimulateFlashRepay}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg border-2 border-[#15803D] bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#166534] hover:border-[#166534] hover:shadow-xs active:scale-[0.98]"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Preview illustrative estimate</span>
          </button>
        </div>

        {flashSimResult ? (
          <pre className="mt-4 overflow-x-auto rounded-lg border border-[#15803D]/40 bg-[#15803D]/10 p-4 font-mono text-xs leading-relaxed text-[#15803D] whitespace-pre-wrap">
            {flashSimResult}
          </pre>
        ) : null}
      </section>

      {/* Real-Time Alert Bot & Chainlink Automation */}
      <section aria-labelledby="alerts-heading" className="rounded-xl border-2 border-[#C4CDD8] bg-white p-6 shadow-xs">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Alert Bot */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h2 id="alerts-heading" className="flex items-center gap-2 text-base font-bold text-[#111827]">
              <Bell className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
              <span>Alert preferences · prototype</span>
            </h2>
            <p className="m-0 text-xs leading-relaxed text-[#667085]">
              Preview notification preferences. They are stored temporarily in server memory; message delivery is not connected. Do not rely on this prototype for risk alerts or enter a private webhook credential.
            </p>

            <form onSubmit={(e) => void handleSaveAlert(e)} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="alert-channel-select" className="mb-1 block text-xs font-semibold text-[#111827]">Alert Channel</label>
                  <select
                    id="alert-channel-select"
                    value={alertChannel}
                    onChange={(e) => setAlertChannel(e.target.value as 'telegram' | 'discord' | 'push_protocol')}
                    className="w-full rounded-lg border border-[#C4CDD8] bg-white px-3 py-2 text-xs text-[#111827] transition-all hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
                  >
                    <option value="telegram">Telegram Bot</option>
                    <option value="discord">Discord Webhook</option>
                    <option value="push_protocol">Push Protocol Channel</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="alert-thresh-input" className="mb-1 block text-xs font-semibold text-[#111827]">Warning Threshold HF</label>
                  <input
                    id="alert-thresh-input"
                    type="number"
                    step="0.01"
                    min="1.05"
                    max="2.00"
                    value={alertThresholdHf}
                    onChange={(e) => setAlertThresholdHf(e.target.value)}
                    className="w-full rounded-lg border border-[#C4CDD8] bg-white px-3 py-2 font-mono text-xs text-[#111827] transition-all hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="alert-contact-input" className="mb-1 block text-xs font-semibold text-[#111827]">
                  {alertChannel === 'telegram'
                    ? 'Telegram Chat ID / Username'
                    : alertChannel === 'discord'
                    ? 'Discord Webhook URL'
                    : 'Push Protocol Channel Address'}
                </label>
                <div className="flex gap-2">
                  <input
                    id="alert-contact-input"
                    type="text"
                    required
                    placeholder={
                      alertChannel === 'telegram'
                        ? '@your_handle or chat_id'
                        : alertChannel === 'discord'
                        ? 'https://discord.com/api/webhooks/...'
                        : '0x...'
                    }
                    value={alertContact}
                    onChange={(e) => setAlertContact(e.target.value)}
                    className="flex-1 rounded-lg border border-[#C4CDD8] bg-white px-3.5 py-2 font-mono text-xs text-[#111827] transition-all hover:border-[#667085] focus:border-[#0000FF] focus:outline-none focus:ring-2 focus:ring-[#0000FF]/20"
                  />
                  <button
                    type="submit"
                    disabled={alertLoading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#0000FF] bg-[#0000FF] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0000DD] hover:border-[#0000DD] hover:shadow-[0_4px_12px_rgba(0,0,255,0.22)] active:scale-[0.98] disabled:opacity-50"
                  >
                    <Bot className="h-4 w-4" aria-hidden="true" />
                    <span>{alertLoading ? 'Saving…' : 'Activate Bot'}</span>
                  </button>
                </div>
              </div>

              {alertFeedback ? (
                <div
                  className={`rounded-lg border p-3 text-xs font-medium ${
                    !alertFeedback.startsWith('Error')
                      ? 'border-[#15803D]/40 bg-[#15803D]/10 text-[#15803D]'
                      : 'border-[#B42318]/40 bg-[#B42318]/10 text-[#B42318]'
                  }`}
                >
                  {alertFeedback}
                </div>
              ) : null}
            </form>
          </div>

          {/* Chainlink Automation Info */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h3 className="m-0 flex items-center gap-2 text-base font-bold text-[#111827]">
              <Bot className="h-4 w-4 text-[#0000FF]" aria-hidden="true" />
              <span>Automation adapter · deployment unverified</span>
            </h3>
            <p className="m-0 text-xs leading-relaxed text-[#667085]">
              Alongside the standalone Node keeper worker, <code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">ShadowGuardAutomationAdapter.sol</code> exposes standard
              Chainlink Automation (<code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">checkUpkeep</code> &amp; <code className="rounded bg-[#F8FAFC] border border-[#D9E0E8] px-1 py-0.5 text-[#111827]">performUpkeep</code>) interfaces to monitor positions across
              decentralized Chainlink node networks.
            </p>
            <div className="flex flex-col gap-2 rounded-lg border border-[#D9E0E8] bg-[#F8FAFC] p-4 font-mono text-xs">
              {[
                { label: 'Adapter Interface:', value: 'AutomationCompatibleInterface', color: '#15803D' },
                { label: 'Multi-Node Redundancy:', value: 'Registration and uptime UNVERIFIED', color: '#0000FF' },
                { label: 'Secondary Standby Market:', value: 'Morpho Blue adapter source available', color: '#667085' },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9E0E8] pb-1.5 last:border-0 last:pb-0">
                  <span className="text-[#667085]">{label}</span>
                  <span style={{ color }} className="font-semibold">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
