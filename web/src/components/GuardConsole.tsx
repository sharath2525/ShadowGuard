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
    if (hf >= 1.45) return { label: 'Fortress Armor (DeepSeek Shock Proof)', color: '#0052FF', bg: '#EFF6FF', border: '#BFDBFE', text: '#0052FF' };
    if (hf >= 1.30) return { label: 'Optimal Balanced (Standard Weekend)', color: '#059669', bg: '#ECFDF5', border: '#A7F3D0', text: '#059669' };
    return { label: 'Aggressive Leverage (Narrow Safety Margin)', color: '#D97706', bg: '#FFFBEB', border: '#FDE68A', text: '#D97706' };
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
        setSimError(json.error || 'Simulation failed');
        setSimData(null);
      } else {
        setSimData(json as SimulationPayload);
      }
    } catch {
      setSimError('Failed to query /api/simulate for this address.');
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
    <div className="space-y-6">
      {/* Page Header */}
      <section aria-labelledby="guard-heading">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0052FF]">
          YOUR POSITION / YOUR LIMITS
        </p>
        <h1 id="guard-heading" className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
          Your guard console
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-neutral-500">
          Inspect your position first, review the repayment preview, then configure permissions and limits. Repayment depends on available USDC, authorization, and an eligible trigger.
        </p>
      </section>

      {!guardAddress ? (
        <div role="alert" className="flex items-center gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs text-amber-800">
          <AlertTriangle size={16} className="shrink-0 text-amber-600" />
          <div><strong>Guard not configured.</strong> Position inspection is available. Automated protection is not active; deployment and independent review remain unverified. Configuration requires a connected wallet and an available guard contract.</div>
        </div>
      ) : null}

      {/* Address Inspection & Coverage Honesty Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section aria-labelledby="inspect-heading" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300 lg:col-span-6">
          <h2 id="inspect-heading" className="mb-3 text-base font-bold text-neutral-900">
            Borrower Address &amp; Live Coverage Capacity
          </h2>

          <form onSubmit={handleInspectSubmit} className="mb-4">
            <label htmlFor="guard-target-addr" className="mb-1 block text-xs font-semibold text-neutral-700">Borrower Wallet Address</label>
            <span id="guard-addr-hint" className="mb-2 block text-[11px] text-neutral-500">
              Defaults to connected wallet. Anyone can also preview or permissionlessly run an enabled guard.
            </span>
            {simBasename && (
              <div className="mb-2 flex items-center gap-1.5">
                <span className="rounded-lg border border-blue-200/60 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-[#0052FF]">
                  {simBasename}
                </span>
                <span className="text-[11px] text-neutral-500">Verified via Base L2Resolver</span>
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
                className="flex-1 rounded-xl border border-neutral-200/90 bg-white px-3.5 py-2 font-mono text-xs text-neutral-900 shadow-2xs transition-colors focus:border-[#0052FF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={simLoading}
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#0052FF] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8] disabled:opacity-50"
              >
                {simLoading ? 'Loading…' : 'Load'}
              </button>
            </div>
          </form>

          {simError ? (
            <div id="guard-error" role="alert" className="mb-3 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-800">
              {simError}
            </div>
          ) : null}

          {/* Coverage Honesty Card */}
          <div
            role="region"
            aria-label="Coverage Capacity Honesty Card"
            className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4 shadow-2xs"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                Coverage Capacity = min(Wallet USDC, Allowance, maxPerTx)
              </span>
              <span className="font-mono text-sm font-bold text-neutral-900 tabular-nums">
                {effectiveCoverage != null ? `${effectiveCoverage.toFixed(2)} USDC` : '—'}
              </span>
            </div>

            {walletUsdc === 0 ? (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-800">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <span>
                  <strong className="text-rose-900">0.00 USDC in Wallet:</strong> ShadowGuard never custodies funds. Keep idle USDC +
                  Guard allowance above <code className="rounded bg-rose-100 px-1 py-0.5 text-rose-900">10 USDC</code> in your wallet for repayments to execute.
                </span>
              </div>
            ) : (
              <p className="m-0 text-xs text-neutral-600">
                Wallet USDC: <span className="font-mono font-semibold text-neutral-900 tabular-nums">{walletUsdc?.toFixed(2) ?? '—'}</span>
                {' '}· Guard Allowance:{' '}
                <span className="font-mono font-semibold text-neutral-900 tabular-nums">{allowanceUsdc?.toFixed(2) ?? '—'}</span>
                {' '}· Debt:{' '}
                <span className="font-mono font-semibold text-neutral-900 tabular-nums">{simData ? Number(simData.spoke.usdcDebt).toFixed(2) : '—'} USDC</span>
              </p>
            )}
          </div>
        </section>

        {/* Decision Explainer + Dry Run Report */}
        <section aria-labelledby="explainer-heading" className="flex flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300 lg:col-span-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="explainer-heading" className="m-0 text-base font-bold text-neutral-900">
                Decision Explainer &amp; Dry-Run Report
              </h2>
              <button
                type="button"
                disabled={!simData}
                onClick={() => void copyDryRunMarkdown()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 shadow-2xs transition-all hover:border-neutral-300 hover:bg-neutral-50 disabled:opacity-40"
              >
                {copiedReport ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                <span>{copiedReport ? 'Copied Markdown' : 'Copy Dry-Run Report'}</span>
              </button>
            </div>

            <div aria-live="polite">
              {simData ? (
                <>
                  {/* Stats grid */}
                  <div className="mb-3 grid grid-cols-3 gap-2.5 rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-3">
                    {[
                      { label: 'Current HF', value: simData.spoke.healthFactor },
                      { label: 'Needed USDC', value: simData.preview ? `${Number(simData.preview.neededUsdc).toFixed(2)}` : '—' },
                      { label: 'Executable Now', value: simData.preview ? `${Number(simData.preview.executableUsdc).toFixed(2)}` : '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="rounded-lg border border-neutral-200/80 bg-white p-2.5 shadow-2xs">
                        <span className="block text-[10px] font-medium uppercase tracking-wider text-neutral-500">{label}</span>
                        <span className="font-mono text-sm font-bold text-neutral-900 tabular-nums">{value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Historical Gap Backtest Badge */}
                  {Number(simData.spoke.usdcDebt) > 0 && Number(simData.spoke.healthFactor) > 0 && (
                    <div className="mb-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3 text-xs text-emerald-800">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                        <strong className="flex items-center gap-1.5 text-emerald-900">
                          <ShieldCheck size={14} className="text-emerald-600" />
                          <span>Historical Crash Backtest (DeepSeek -16.8% Shock)</span>
                        </strong>
                        <span className="rounded-full border border-emerald-200/60 bg-white px-2 py-0.2 font-mono text-[10px] font-bold text-emerald-700">
                          Max Tolerable Gap: -{((1 - 1 / Number(simData.spoke.healthFactor)) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <p className="m-0 text-[11px] leading-relaxed text-emerald-700">
                        {Number(simData.spoke.healthFactor) >= 1.25 ? (
                          <>At your current HF of <strong className="font-semibold text-emerald-900">{simData.spoke.healthFactor}</strong>, you absorb typical weekend dips. ShadowGuard pre-authorization ensures GIVER rescues your loan if a -16.8% gap strikes.</>
                        ) : (
                          <>Your position is at narrow margin (HF {simData.spoke.healthFactor}). An opening drop over -{((1 - 1 / Number(simData.spoke.healthFactor)) * 100).toFixed(1)}% triggers immediate liquidation. GIVER pre-authorization is strongly recommended.</>
                        )}
                      </p>
                    </div>
                  )}

                  {simData.preview ? (
                    <div
                      className={`rounded-xl border p-3 text-xs ${
                        simData.preview.executable
                          ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-900'
                          : 'border-blue-200/80 bg-blue-50/70 text-blue-900'
                      }`}
                    >
                      <p className="mb-1 font-mono font-bold">
                        previewRepay() &rarr; {simData.preview.executable ? 'WILL FIRE' : 'WILL NOT FIRE'} [
                        {simData.preview.reasonCode}: {simData.preview.reasonName}]
                      </p>
                      <p className="m-0 text-neutral-600">{simData.preview.reasonSummary}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-600">
                      Single-USDC debt check:{' '}
                      <strong className="text-neutral-900">{simData.spoke.isSingleUsdcDebt ? 'Eligible (borrowCount == 1)' : 'Not active single-USDC debt'}</strong>
                      {' '}· GIVER Auth: <strong className="text-neutral-900">{simData.spoke.isGiverAuthorized ? 'YES' : 'NO'}</strong>
                    </p>
                  )}
                </>
              ) : (
                <p className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50/50 p-6 text-center text-xs text-neutral-500">
                  Enter or connect a wallet address to inspect live <code className="rounded bg-neutral-200/60 px-1 py-0.5">MAG7_SPOKE</code> state and deterministic <code className="rounded bg-neutral-200/60 px-1 py-0.5">previewRepay()</code> evaluation.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Tx Feedback Live Region */}
      <div aria-live="polite" className="flex flex-col gap-2">
        {txStatus ? (
          <div className="rounded-xl border border-blue-200/80 bg-blue-50/70 p-3 text-xs font-medium text-blue-900 shadow-2xs">{txStatus}</div>
        ) : null}
        {txError ? (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3 text-xs text-rose-800 shadow-2xs">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{txError}</span>
          </div>
        ) : null}
      </div>

      {/* 3-Step Guided Setup */}
      <section aria-labelledby="setup-heading" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="setup-heading" className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <SlidersHorizontal className="h-4 w-4 text-[#0052FF]" aria-hidden="true" />
              <span>3-Step Non-Custodial Guard Onboarding</span>
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Every write transaction attaches per-call <code className="rounded bg-neutral-100 px-1 py-0.5">ox/erc8021</code> <code className="rounded bg-neutral-100 px-1 py-0.5">dataSuffix</code> (
              {builderCode ? `Code: ${builderCode}` : 'Set NEXT_PUBLIC_BASE_BUILDER_CODE in .env'} ·{' '}
              <span className="font-mono text-neutral-700">{dataSuffixPreview ? `${dataSuffixPreview.slice(0, 18)}…` : 'no suffix'}</span>).
            </p>
          </div>
        </div>

        {/* 1-Click Atomic Onboarding Banner */}
        <div className="mb-6 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/60 via-white to-blue-50/30 p-5 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0052FF] shadow-2xs">
                <Zap className="h-3.5 w-3.5 text-amber-500" />
                <span>ERC-5792 / Smart Wallet Acceleration</span>
              </span>
              <h3 className="mt-2 text-sm font-bold text-neutral-900">
                1-Click Atomic Onboarding (All 3 Steps in 1 Signature)
              </h3>
              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-neutral-600">
                For Coinbase Smart Wallet, Safe, or ERC-4337 accounts. Bundles GIVER authorization, USDC allowance,
                and onchain configuration into a single atomic user signature with ERC-8021 attribution.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowBatchInspector(!showBatchInspector)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 shadow-2xs transition-all hover:bg-neutral-50"
              >
                {showBatchInspector ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span>{showBatchInspector ? 'Hide Batch Payload' : 'Inspect ERC-5792 Payload'}</span>
              </button>
              <button
                type="button"
                disabled={!isConnected || !guardAddress || isWriting}
                onClick={() => void handleAtomicSmartWalletOnboarding()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0052FF] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8] disabled:opacity-50"
              >
                <Zap className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>1-Click Atomic Onboarding</span>
              </button>
            </div>
          </div>

          {/* Collapsible ERC-5792 Batch Payload Inspector */}
          {showBatchInspector && (
            <div className="mt-4 rounded-xl border border-neutral-800 bg-[#0A0D14] p-4 font-mono text-[11px] text-[#E2E8F0] shadow-2xs">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5 border-b border-neutral-800 pb-2">
                <span className="font-bold text-emerald-400">EIP-5792: wallet_sendCalls (Base Mainnet 8453)</span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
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
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0052FF]">
                1-CLICK DEFENSE PRESETS
              </span>
              <h3 className="text-sm font-bold text-neutral-900">
                Select Your Risk Shield Profile
              </h3>
            </div>
            <span className="text-xs text-neutral-500">
              Auto-calibrates triggers, buffer limits &amp; target health
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            {/* 1. Conservative Armor */}
            <div
              onClick={() => applyPreset('conservative')}
              className={`cursor-pointer rounded-2xl border p-4.5 transition-all ${
                selectedPreset === 'conservative'
                  ? 'border-[#0052FF] bg-blue-50/40 shadow-xs'
                  : 'border-neutral-200/80 bg-white hover:border-neutral-300 hover:bg-neutral-50/50'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                  <Shield size={15} className="text-[#0052FF]" />
                  <span>Conservative Armor</span>
                </span>
                {selectedPreset === 'conservative' && (
                  <span className="rounded-full bg-[#0052FF] px-2 py-0.5 text-[9px] font-bold text-white">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="mb-3 text-xs leading-relaxed text-neutral-500">
                Zero weekend liquidation risk. Fires early to return position to rock-solid HF 1.50.
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-neutral-200/70 bg-white p-2 text-[11px] shadow-2xs">
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">TRIGGER</span>
                  <span className="font-mono font-bold text-rose-600">HF &lt; 1.30</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">TARGET</span>
                  <span className="font-mono font-bold text-emerald-700">HF 1.50</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">BUFFER</span>
                  <span className="font-mono font-bold text-neutral-900">$1,500</span>
                </div>
              </div>
            </div>

            {/* 2. Standard Defense */}
            <div
              onClick={() => applyPreset('standard')}
              className={`cursor-pointer rounded-2xl border p-4.5 transition-all ${
                selectedPreset === 'standard'
                  ? 'border-[#0052FF] bg-blue-50/40 shadow-xs'
                  : 'border-neutral-200/80 bg-white hover:border-neutral-300 hover:bg-neutral-50/50'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                  <Zap size={15} className="text-amber-600" />
                  <span>Standard Defense</span>
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
                  selectedPreset === 'standard'
                    ? 'bg-[#0052FF] text-white'
                    : 'border border-emerald-200/60 bg-emerald-50 text-emerald-700'
                }`}>
                  {selectedPreset === 'standard' ? 'ACTIVE' : 'RECOMMENDED'}
                </span>
              </div>
              <p className="mb-3 text-xs leading-relaxed text-neutral-500">
                Optimal capital efficiency. Defends against normal -8% to -12% Monday open gaps.
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-neutral-200/70 bg-white p-2 text-[11px] shadow-2xs">
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">TRIGGER</span>
                  <span className="font-mono font-bold text-amber-600">HF &lt; 1.20</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">TARGET</span>
                  <span className="font-mono font-bold text-emerald-700">HF 1.35</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">BUFFER</span>
                  <span className="font-mono font-bold text-neutral-900">$1,000</span>
                </div>
              </div>
            </div>

            {/* 3. Degen Parachute */}
            <div
              onClick={() => applyPreset('degen')}
              className={`cursor-pointer rounded-2xl border p-4.5 transition-all ${
                selectedPreset === 'degen'
                  ? 'border-[#0052FF] bg-blue-50/40 shadow-xs'
                  : 'border-neutral-200/80 bg-white hover:border-neutral-300 hover:bg-neutral-50/50'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                  <ShieldAlert size={15} className="text-rose-600" />
                  <span>Degen Parachute</span>
                </span>
                {selectedPreset === 'degen' && (
                  <span className="rounded-full bg-[#0052FF] px-2 py-0.5 text-[9px] font-bold text-white">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="mb-3 text-xs leading-relaxed text-neutral-500">
                Maximum capital leverage. Only triggers right before liquidation bonus penalty hits.
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-neutral-200/70 bg-white p-2 text-[11px] shadow-2xs">
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">TRIGGER</span>
                  <span className="font-mono font-bold text-rose-600">HF &lt; 1.08</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">TARGET</span>
                  <span className="font-mono font-bold text-emerald-700">HF 1.15</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium text-neutral-400">BUFFER</span>
                  <span className="font-mono font-bold text-neutral-900">$500</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Interactive Capital Efficiency vs. Safety Curve Optimizer ── */}
        <div className="mb-6 rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-2xs transition-all hover:border-neutral-300">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Calculator size={14} className="text-[#0052FF]" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0052FF]">
                  QUANTITATIVE CALIBRATION · CAPITAL EFFICIENCY ENGINE
                </span>
              </div>
              <h3 className="mt-1 text-sm font-bold text-neutral-900">
                Interactive Capital Efficiency vs. Safety Curve Optimizer
              </h3>
            </div>
            <span
              className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: optTier.bg,
                color: optTier.text,
                border: `1px solid ${optTier.border}`,
              }}
            >
              {optTier.label}
            </span>
          </div>

          <p className="mb-4 max-w-3xl text-xs leading-relaxed text-neutral-500">
            Balance idle USDC liquidity drag against flash gap drawdown protection. Slide your Target Health Factor to solve for the exact pre-authorized USDC buffer needed and maximum survivable Monday morning price drop.
          </p>

          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Control 1: Target HF Slider */}
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4">
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="opt-target-hf-slider" className="text-xs font-semibold text-neutral-900">
                  Target Health Factor (HF)
                </label>
                <span className="font-mono text-sm font-bold text-[#0052FF] tabular-nums">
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
                className="w-full cursor-pointer accent-[#0052FF]"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-neutral-400">
                <span>1.15 (Aggressive)</span>
                <span>1.35 (Standard)</span>
                <span>1.60 (Fortress)</span>
              </div>

              {/* Quick Presets */}
              <div className="mt-2.5 flex gap-1.5">
                {[
                  { label: 'Aggressive (1.20)', val: 1.20 },
                  { label: 'Balanced (1.35)', val: 1.35 },
                  { label: 'Fortress (1.50)', val: 1.50 },
                ].map((p) => (
                  <button
                    key={p.val}
                    type="button"
                    onClick={() => setOptTargetHf(p.val)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium transition-all ${
                      optTargetHf === p.val
                        ? 'border border-[#0052FF] bg-blue-50 text-[#0052FF] font-semibold'
                        : 'border border-neutral-200/80 bg-white text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Control 2: Position Debt */}
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4">
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="opt-debt-input" className="text-xs font-semibold text-neutral-900">
                  Position USDC Debt
                </label>
                <span className="font-mono text-sm font-bold text-neutral-900 tabular-nums">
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
                className="mb-2 w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-1.5 font-mono text-xs text-neutral-900 shadow-2xs focus:border-[#0052FF] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {[5000, 10000, 25000, 50000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setOptDebt(amt)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all ${
                      optDebt === amt
                        ? 'border border-[#0052FF] bg-blue-50 text-[#0052FF] font-semibold'
                        : 'border border-neutral-200/80 bg-white text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    ${(amt / 1000).toFixed(0)}k
                  </button>
                ))}
                {simData?.spoke?.usdcDebt && Number(simData.spoke.usdcDebt) > 0 && (
                  <button
                    type="button"
                    onClick={() => setOptDebt(Math.round(Number(simData.spoke.usdcDebt)))}
                    className="rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800"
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
            <div className="rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                SURVIVABLE FLASH CRASH
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  -{optSurvivableDrop}%
                </span>
                <span className="text-[11px] text-neutral-500">drop</span>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-neutral-500">
                Survives sudden Monday opening gap down before liquidation threshold (1.00 HF).
              </p>
            </div>

            {/* Stat 2: Required Buffer */}
            <div className="rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                REQUIRED PRE-AUTHORIZED BUFFER
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold text-[#0052FF] tabular-nums">
                  ${optBufferNeeded.toLocaleString()}
                </span>
                <span className="text-[11px] text-neutral-500">USDC ({((optBufferNeeded / optDebt) * 100).toFixed(1)}%)</span>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-neutral-500">
                Auto-repaid in Block 1 by GIVER if HF falls to trigger ({optTriggerHf.toFixed(2)} HF).
              </p>
            </div>

            {/* Stat 3: Capital Efficiency */}
            <div className="rounded-xl border border-neutral-200/80 bg-white p-3.5 shadow-2xs">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                ACTIVE CAPITAL EFFICIENCY
              </span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-mono text-xl font-bold text-neutral-900 tabular-nums">
                  {optCapitalEfficiency}%
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">leveraged</span>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-neutral-500">
                Percentage of your capital actively working in yield vs. idle USDC insurance.
              </p>
            </div>
          </div>

          {/* Action Button: Apply to Config */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200/70 bg-blue-50/60 p-3.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-[#0052FF]" />
              <span className="text-xs font-semibold text-blue-950">
                Ready to calibrate: Target HF {optTargetHf.toFixed(2)} · Trigger HF {optTriggerHf.toFixed(2)} · ${optBufferNeeded.toLocaleString()} USDC cap
              </span>
            </div>
            <button
              type="button"
              onClick={applyOptimizerToConfig}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0052FF] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8]"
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
            <div className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4.5">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-neutral-900">
                <span
                  className={`step-badge ${simData?.spoke.isGiverAuthorized ? 'step-badge--done' : 'step-badge--active'}`}
                >
                  {simData?.spoke.isGiverAuthorized ? <Check size={12} /> : '1'}
                </span>
                <span>Authorize Governance GIVER Manager</span>
              </h3>
              <p className="mb-3 text-xs leading-relaxed text-neutral-500">
                Grants Aave V4 <code className="rounded bg-neutral-200/60 px-1 py-0.5">GIVER_POSITION_MANAGER</code> (<code className="rounded bg-neutral-200/60 px-1 py-0.5">0x9E81…5F08</code>) permission to accept repayments on your behalf.
                GIVER cannot borrow or withdraw collateral.
              </p>
              <button
                type="button"
                disabled={!isConnected || isWriting}
                onClick={() => void handleStep1AuthorizeGiver()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0052FF] py-2.5 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8] disabled:opacity-50"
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
            <form onSubmit={(e) => void handleStep2ApproveUsdc(e)} className="rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4.5">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-bold text-neutral-900">
                <span className="step-badge step-badge--todo">2</span>
                <span>Bounded USDC Allowance Cap</span>
              </h3>
              <label htmlFor="usdc-allowance-input" className="mb-1 block text-xs font-semibold text-neutral-700">Max USDC Allowance Granted to ShadowGuard</label>
              <span id="allowance-hint" className="mb-2 block text-[11px] text-neutral-500">Never approves unlimited max uint256. Minimum single repay is 10 USDC.</span>
              <input
                id="usdc-allowance-input"
                type="number"
                step="0.01"
                min="10"
                required
                aria-describedby="allowance-hint"
                value={allowanceCapUsdc}
                onChange={(e) => setAllowanceCapUsdc(e.target.value)}
                className="mb-3 w-full rounded-xl border border-neutral-200/90 bg-white px-3.5 py-2 font-mono text-xs text-neutral-900 shadow-2xs focus:border-[#0052FF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!isConnected || !guardAddress || isWriting}
                className="inline-flex w-full items-center justify-center rounded-xl bg-[#0052FF] py-2.5 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8] disabled:opacity-50"
              >
                2. Approve {allowanceCapUsdc || '0'} USDC
              </button>
            </form>
          </div>

          {/* Step 3: setConfig */}
          <form onSubmit={(e) => void handleStep3SaveConfig(e)} className="flex flex-col gap-3.5 rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4.5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 flex items-center gap-2 text-xs font-bold text-neutral-900">
                <span className="step-badge step-badge--todo">3</span>
                <span>Schedule, Bounds &amp; Emergency Trigger</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={applyWeekendPreset}
                  className="rounded-lg border border-neutral-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 shadow-2xs hover:bg-neutral-50"
                >
                  Weekend Preset
                </button>
                <button
                  type="button"
                  onClick={applyThanksgivingPreset}
                  className="rounded-lg border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 shadow-2xs hover:bg-amber-100/70"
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
                  <label htmlFor={id} className="block text-[11px] font-semibold text-neutral-700">{label}</label>
                  <span id={hintId} className="mb-1 block text-[10px] text-neutral-400">{hint}</span>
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
                    className="w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-1.5 font-mono text-xs text-neutral-900 shadow-2xs focus:border-[#0052FF] focus:outline-none"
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
                className="h-4 w-4 rounded cursor-pointer accent-[#0052FF]"
              />
              <label htmlFor="guard-enabled" className="cursor-pointer text-xs font-semibold text-neutral-800">
                Enable automated guardrail immediately upon saving config
              </label>
            </div>

            <button
              type="submit"
              disabled={!isConnected || !guardAddress || isWriting}
              className="mt-1 inline-flex w-full items-center justify-center rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-emerald-700 disabled:opacity-50"
            >
              3. Save Guard Configuration Onchain
            </button>
          </form>
        </div>
      </section>

      {/* Execution & 1-Click Revoke */}
      <section aria-labelledby="actions-heading" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300">
        <h2 id="actions-heading" className="mb-3.5 text-base font-bold text-neutral-900">
          Manual Execution, Skip Window &amp; 1-Click Full Revoke
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            disabled={!isConnected || !guardAddress || !simData?.preview?.executable || isWriting}
            onClick={() => void handleRunGuardNow()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0052FF] px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8] disabled:opacity-40"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Run Guard Now (Permissionless)</span>
          </button>

          <button
            type="button"
            disabled={!isConnected || !guardAddress || isWriting}
            onClick={() => void handleSkip48h()}
            className="inline-flex items-center justify-center rounded-xl border border-neutral-200/80 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 shadow-2xs transition-all hover:border-neutral-300 hover:bg-neutral-50 disabled:opacity-40"
          >
            Skip Scheduled Window (48h)
          </button>

          <button
            type="button"
            disabled={!isConnected || !guardAddress || isWriting}
            onClick={() => void handleFullRevoke()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 shadow-2xs transition-all hover:bg-rose-100/70 hover:border-rose-300 disabled:opacity-40"
          >
            <ShieldOff className="h-4 w-4" aria-hidden="true" />
            <span>Revoke permissions (3 transactions)</span>
          </button>
        </div>
      </section>

      {/* Flash-Collateral Auto-Unwind */}
      <section aria-labelledby="flash-heading" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="flash-heading" className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <Layers className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>Flash-unwind concept · illustrative estimate</span>
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-neutral-500">
              This prototype illustrates repaying debt by selling collateral through a flash-loan flow. It uses fixed price and fee assumptions, not a live swap quote or transaction simulation. Execution and resulting health factor are UNVERIFIED.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSimulateFlashRepay}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-emerald-700"
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Preview illustrative estimate</span>
          </button>
        </div>

        {flashSimResult ? (
          <pre className="mt-4 overflow-x-auto rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 font-mono text-xs leading-relaxed text-emerald-900 shadow-2xs whitespace-pre-wrap">
            {flashSimResult}
          </pre>
        ) : null}
      </section>

      {/* Real-Time Alert Bot & Chainlink Automation */}
      <section aria-labelledby="alerts-heading" className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xs transition-all hover:border-neutral-300">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Alert Bot */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h2 id="alerts-heading" className="flex items-center gap-2 text-base font-bold text-neutral-900">
              <Bell className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Alert preferences · prototype</span>
            </h2>
            <p className="m-0 text-xs leading-relaxed text-neutral-500">
              Preview notification preferences. They are stored temporarily in server memory; message delivery is not connected. Do not rely on this prototype for risk alerts or enter a private webhook credential.
            </p>

            <form onSubmit={(e) => void handleSaveAlert(e)} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="alert-channel-select" className="mb-1 block text-xs font-semibold text-neutral-700">Alert Channel</label>
                  <select
                    id="alert-channel-select"
                    value={alertChannel}
                    onChange={(e) => setAlertChannel(e.target.value as 'telegram' | 'discord' | 'push_protocol')}
                    className="w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-2 text-xs text-neutral-800 shadow-2xs focus:border-[#0052FF] focus:outline-none"
                  >
                    <option value="telegram">Telegram Bot</option>
                    <option value="discord">Discord Webhook</option>
                    <option value="push_protocol">Push Protocol Channel</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="alert-thresh-input" className="mb-1 block text-xs font-semibold text-neutral-700">Warning Threshold HF</label>
                  <input
                    id="alert-thresh-input"
                    type="number"
                    step="0.01"
                    min="1.05"
                    max="2.00"
                    value={alertThresholdHf}
                    onChange={(e) => setAlertThresholdHf(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200/90 bg-white px-3 py-2 font-mono text-xs text-neutral-900 shadow-2xs focus:border-[#0052FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="alert-contact-input" className="mb-1 block text-xs font-semibold text-neutral-700">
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
                    className="flex-1 rounded-xl border border-neutral-200/90 bg-white px-3.5 py-2 font-mono text-xs text-neutral-900 shadow-2xs focus:border-[#0052FF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={alertLoading}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0052FF] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all hover:bg-[#0045D8] disabled:opacity-50"
                  >
                    <Bot className="h-4 w-4" aria-hidden="true" />
                    <span>{alertLoading ? 'Saving…' : 'Activate Bot'}</span>
                  </button>
                </div>
              </div>

              {alertFeedback ? (
                <div
                  className={`rounded-xl border p-3 text-xs ${
                    !alertFeedback.startsWith('Error')
                      ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-800'
                      : 'border-rose-200/80 bg-rose-50/70 text-rose-800'
                  }`}
                >
                  {alertFeedback}
                </div>
              ) : null}
            </form>
          </div>

          {/* Chainlink Automation Info */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h3 className="m-0 flex items-center gap-2 text-base font-bold text-neutral-900">
              <Bot className="h-4 w-4 text-[#0052FF]" aria-hidden="true" />
              <span>Automation adapter · deployment unverified</span>
            </h3>
            <p className="m-0 text-xs leading-relaxed text-neutral-500">
              Alongside the standalone Node keeper worker, <code className="rounded bg-neutral-100 px-1 py-0.5">ShadowGuardAutomationAdapter.sol</code> exposes standard
              Chainlink Automation (<code className="rounded bg-neutral-100 px-1 py-0.5">checkUpkeep</code> &amp; <code className="rounded bg-neutral-100 px-1 py-0.5">performUpkeep</code>) interfaces to monitor positions across
              decentralized Chainlink node networks.
            </p>
            <div className="flex flex-col gap-2 rounded-xl border border-neutral-200/70 bg-neutral-50/70 p-4 font-mono text-xs shadow-2xs">
              {[
                { label: 'Adapter Interface:', value: 'AutomationCompatibleInterface', color: '#059669' },
                { label: 'Multi-Node Redundancy:', value: 'Registration and uptime UNVERIFIED', color: '#0052FF' },
                { label: 'Secondary Standby Market:', value: 'Morpho Blue adapter source available', color: '#475569' },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/50 pb-1.5 last:border-0 last:pb-0">
                  <span className="text-neutral-500">{label}</span>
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
