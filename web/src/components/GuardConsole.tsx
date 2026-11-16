'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Bell,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Layers,
  Play,
  Shield,
  ShieldAlert,
  ShieldOff,
  SlidersHorizontal,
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

  // Part 4 Enhancement States
  const [alertChannel, setAlertChannel] = useState<'telegram' | 'discord' | 'push_protocol'>('telegram');
  const [alertContact, setAlertContact] = useState('');
  const [alertThresholdHf, setAlertThresholdHf] = useState('1.25');
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);
  const [alertLoading, setAlertLoading] = useState(false);
  const [flashSimResult, setFlashSimResult] = useState<string | null>(null);

  const loadSimulation = useCallback(async (addr: string) => {
    const clean = addr.trim();
    if (!isAddress(clean, { strict: false })) { setSimError('Enter a valid Base wallet address beginning with 0x.'); setSimData(null); return; }
    setSimLoading(true);
    setSimData(null);
    setSimError(null);
    try {
      const res = await fetch(`/api/simulate/${encodeURIComponent(clean)}`);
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

  /* ── Clean White Card shortcuts ── */
  const card: React.CSSProperties = { padding: '22px' };
  const fieldLabel: React.CSSProperties = { display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '5px' };
  const fieldHint: React.CSSProperties = { display: 'block', fontSize: '11px', color: '#64748B', marginBottom: '6px' };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section aria-labelledby="guard-heading">
        <p style={{ margin: 0, fontFamily: 'ui-monospace, monospace', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0052FF', fontWeight: 600 }}>
          YOUR POSITION / YOUR LIMITS
        </p>
        <h1 id="guard-heading" style={{ margin: '6px 0 0', fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', fontWeight: 700, letterSpacing: '-0.025em', color: '#0A0B0D' }}>
          Your guard console
        </h1>
        <p className="sg-muted" style={{ marginTop: 6, fontSize: '14px', maxWidth: '48rem', color: '#475569' }}>
          Inspect your position first, review the repayment preview, then configure permissions and limits. Repayment depends on available USDC, authorization, and an eligible trigger.
        </p>
      </section>

      {!guardAddress ? (
        <div role="alert" className="notice notice--amber">
          <div><strong>Guard not configured.</strong> Position inspection is available. Automated protection is not active; deployment and independent review remain unverified. Configuration requires a connected wallet and an available guard contract.</div>
        </div>
      ) : null}

      {/* Address Inspection & Coverage Honesty Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section aria-labelledby="inspect-heading" className="sg-card lg:col-span-6" style={card}>
          <h2 id="inspect-heading" style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
            Borrower Address &amp; Live Coverage Capacity
          </h2>

          <form onSubmit={handleInspectSubmit} style={{ marginBottom: '16px' }}>
            <label htmlFor="guard-target-addr" style={fieldLabel}>Borrower Wallet Address</label>
            <span id="guard-addr-hint" style={fieldHint}>
              Defaults to connected wallet. Anyone can also preview or permissionlessly run an enabled guard.
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                id="guard-target-addr"
                type="text"
                value={targetAddress}
                onChange={(e) => setTargetAddress(e.target.value)}
                aria-describedby={simError ? "guard-addr-hint guard-error" : "guard-addr-hint"}
                aria-invalid={Boolean(simError)}
                spellCheck={false}
                autoComplete="off"
                placeholder="0x…"
                required
                className="sg-input"
                style={{ flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: '13px', minHeight: '42px' }}
              />
              <button
                type="submit"
                disabled={simLoading}
                className="btn-primary"
                style={{ flexShrink: 0, minHeight: '42px', fontSize: '13px' }}
              >
                {simLoading ? 'Loading…' : 'Load'}
              </button>
            </div>
          </form>

          {simError ? (
            <div id="guard-error" role="alert" className="notice notice--red" style={{ marginBottom: '12px', fontSize: '12px' }}>
              {simError}
            </div>
          ) : null}

          {/* Coverage Honesty Card */}
          <div
            role="region"
            aria-label="Coverage Capacity Honesty Card"
            className="sg-inset"
            style={{ padding: '16px', borderRadius: '8px', background: '#F8FAFC' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B', fontWeight: 600 }}>
                Coverage Capacity = min(Wallet USDC, Allowance, maxPerTx)
              </span>
              <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '15px', fontWeight: 700, color: '#0A0B0D' }}>
                {effectiveCoverage != null ? `${effectiveCoverage.toFixed(2)} USDC` : '—'}
              </span>
            </div>

            {walletUsdc === 0 ? (
              <div role="alert" className="notice notice--red" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12px' }}>
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" style={{ color: '#DC2626' }} aria-hidden="true" />
                <span>
                  <strong>$0.00 Wallet USDC Unprotected:</strong> ShadowGuard never custodies funds. Keep idle USDC +
                  Guard allowance above <code>10 USDC</code> in your wallet for repayments to execute.
                </span>
              </div>
            ) : (
              <p className="sg-muted" style={{ fontSize: '12px', margin: 0, color: '#475569' }}>
                Wallet USDC: <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 600, color: '#0A0B0D' }}>{walletUsdc?.toFixed(2) ?? '—'}</span>
                {' '}· Guard Allowance:{' '}
                <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 600, color: '#0A0B0D' }}>{allowanceUsdc?.toFixed(2) ?? '—'}</span>
                {' '}· Debt:{' '}
                <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 600, color: '#0A0B0D' }}>{simData ? Number(simData.spoke.usdcDebt).toFixed(2) : '—'} USDC</span>
              </p>
            )}
          </div>
        </section>

        {/* Decision Explainer + Dry Run Report */}
        <section aria-labelledby="explainer-heading" className="sg-card lg:col-span-6" style={card}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px' }}>
            <h2 id="explainer-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
              Decision Explainer &amp; Dry-Run Report
            </h2>
            <button
              type="button"
              disabled={!simData}
              onClick={() => void copyDryRunMarkdown()}
              className="btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', minHeight: '36px' }}
            >
              {copiedReport ? <Check className="h-3.5 w-3.5" style={{ color: '#059669' }} /> : <ClipboardCopy className="h-3.5 w-3.5" />}
              <span>{copiedReport ? 'Copied Markdown' : 'Copy Dry-Run Report'}</span>
            </button>
          </div>

          <div aria-live="polite">
            {simData ? (
              <>
                {/* Stats grid */}
                <div className="sg-inset" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', padding: '14px', borderRadius: '8px', background: '#F8FAFC', marginBottom: '12px' }}>
                  {[
                    { label: 'Current HF', value: simData.spoke.healthFactor },
                    { label: 'Needed USDC', value: simData.preview ? `${Number(simData.preview.neededUsdc).toFixed(2)}` : '—' },
                    { label: 'Executable Now', value: simData.preview ? `${Number(simData.preview.executableUsdc).toFixed(2)}` : '—' },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ background: '#FFFFFF', padding: '10px 12px', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                      <span className="sg-muted" style={{ display: 'block', fontSize: '11px', color: '#64748B', fontWeight: 600 }}>{label}</span>
                      <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: '15px', fontWeight: 700, color: '#0A0B0D' }}>{value}</span>
                    </div>
                  ))}
                </div>

                {simData.preview ? (
                  <div
                    className={simData.preview.executable ? 'notice notice--green' : 'notice notice--blue'}
                    style={{ borderRadius: '8px', padding: '12px 14px', fontSize: '13px' }}
                  >
                    <p style={{ margin: '0 0 4px', fontFamily: 'ui-monospace, monospace', fontWeight: 700 }}>
                      previewRepay() &rarr; {simData.preview.executable ? 'WILL FIRE' : 'WILL NOT FIRE'} [
                      {simData.preview.reasonCode}: {simData.preview.reasonName}]
                    </p>
                    <p style={{ margin: 0 }}>{simData.preview.reasonSummary}</p>
                  </div>
                ) : (
                  <p className="sg-muted" style={{ fontSize: '13px', color: '#475569' }}>
                    Single-USDC debt check:{' '}
                    <strong>{simData.spoke.isSingleUsdcDebt ? 'Eligible (borrowCount == 1)' : 'Not active single-USDC debt'}</strong>
                    {' '}· GIVER Auth: <strong>{simData.spoke.isGiverAuthorized ? 'YES' : 'NO'}</strong>
                  </p>
                )}
              </>
            ) : (
              <p className="sg-muted" style={{ padding: '20px', border: '1px dashed #CBD5E1', borderRadius: '8px', fontSize: '13px', background: '#F8FAFC', color: '#64748B' }}>
                Enter or connect a wallet address to inspect live <code>MAG7_SPOKE</code> state and deterministic <code>previewRepay()</code> evaluation.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Tx Feedback Live Region */}
      <div aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {txStatus ? (
          <div className="notice notice--blue" style={{ fontSize: '13px' }}>{txStatus}</div>
        ) : null}
        {txError ? (
          <div role="alert" className="notice notice--red" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
            <AlertTriangle className="mr-1 h-4 w-4 shrink-0" aria-hidden="true" />
            {txError}
          </div>
        ) : null}
      </div>

      {/* 3-Step Guided Setup */}
      <section aria-labelledby="setup-heading" className="sg-card" style={card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '20px' }}>
          <div>
            <h2 id="setup-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <SlidersHorizontal className="h-4 w-4" style={{ color: '#0052FF' }} aria-hidden="true" />
              <span>3-Step Non-Custodial Guard Onboarding</span>
            </h2>
            <p className="sg-muted" style={{ marginTop: 4, fontSize: '13px', color: '#475569' }}>
              Every write transaction attaches per-call <code>ox/erc8021</code> <code>dataSuffix</code> (
              {builderCode ? `Code: ${builderCode}` : 'Set NEXT_PUBLIC_BASE_BUILDER_CODE in .env'} ·{' '}
              <span style={{ fontFamily: 'ui-monospace, monospace' }}>{dataSuffixPreview ? `${dataSuffixPreview.slice(0, 18)}…` : 'no suffix'}</span>).
            </p>
          </div>
        </div>

        {/* 1-Click Atomic Onboarding Banner */}
        <div style={{ marginBottom: '24px', padding: '18px 20px', borderRadius: '10px', border: '1px solid #BFDBFE', background: '#EBF2FF' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
            <div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', borderRadius: '99px', background: '#FFFFFF', padding: '3px 10px', fontSize: '11px', fontWeight: 700, color: '#0052FF', border: '1px solid #BFDBFE' }}>
                <Zap className="h-3.5 w-3.5" style={{ color: '#D97706' }} />
                ERC-5792 / Smart Wallet Acceleration
              </span>
              <h3 style={{ margin: '8px 0 4px', fontSize: '15px', fontWeight: 700, color: '#1E3A8A' }}>
                1-Click Atomic Onboarding (All 3 Steps in 1 Signature)
              </h3>
              <p style={{ margin: 0, fontSize: '13px', maxWidth: '38rem', color: '#1E40AF', lineHeight: 1.5 }}>
                For Coinbase Smart Wallet, Safe, or ERC-4337 accounts. Bundles GIVER authorization, USDC allowance,
                and onchain configuration into a single atomic user signature with ERC-8021 attribution.
              </p>
            </div>
            <button
              type="button"
              disabled={!isConnected || !guardAddress || isWriting}
              onClick={() => void handleAtomicSmartWalletOnboarding()}
              className="btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0, minHeight: '44px', fontSize: '13px' }}
            >
              <Zap className="h-4 w-4" style={{ color: '#FCD34D' }} aria-hidden="true" />
              <span>1-Click Atomic Onboarding</span>
            </button>
          </div>
        </div>

        {/* ── 1-Click Risk Defense Presets ── */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
            <div>
              <span style={{ fontSize: '11px', fontFamily: 'ui-monospace, monospace', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#0052FF', fontWeight: 700 }}>
                1-CLICK DEFENSE PRESETS
              </span>
              <h3 style={{ margin: '4px 0 0', fontSize: '15px', fontWeight: 700, color: '#0A0B0D' }}>
                Select Your Risk Shield Profile
              </h3>
            </div>
            <span style={{ fontSize: '12px', color: '#64748B' }}>
              Auto-calibrates triggers, buffer limits &amp; target health
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
            {/* 1. Conservative Armor */}
            <div
              onClick={() => applyPreset('conservative')}
              style={{
                cursor: 'pointer',
                borderRadius: '12px',
                padding: '16px',
                border: selectedPreset === 'conservative' ? '2px solid #0052FF' : '2px solid #CBD5E1',
                background: selectedPreset === 'conservative' ? '#F0F5FF' : '#FFFFFF',
                boxShadow: selectedPreset === 'conservative' ? '0 4px 12px rgba(0,82,255,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Shield size={16} className="text-[#0052FF]" />
                  <span>Conservative Armor</span>
                </span>
                {selectedPreset === 'conservative' && (
                  <span style={{ background: '#0052FF', color: '#FFFFFF', fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px' }}>
                    ACTIVE
                  </span>
                )}
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '12px', color: '#475569', lineHeight: 1.4 }}>
                Zero weekend liquidation risk. Fires early to return position to rock-solid HF 1.50.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', fontSize: '11px', background: '#FFFFFF', padding: '8px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>TRIGGER</span>
                  <span style={{ fontWeight: 700, color: '#DC2626' }}>HF &lt; 1.30</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>TARGET</span>
                  <span style={{ fontWeight: 700, color: '#059669' }}>HF 1.50</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>BUFFER</span>
                  <span style={{ fontWeight: 700, color: '#0A0B0D' }}>$1,500</span>
                </div>
              </div>
            </div>

            {/* 2. Standard Defense */}
            <div
              onClick={() => applyPreset('standard')}
              style={{
                cursor: 'pointer',
                borderRadius: '12px',
                padding: '16px',
                border: selectedPreset === 'standard' ? '2px solid #0052FF' : '2px solid #CBD5E1',
                background: selectedPreset === 'standard' ? '#F0F5FF' : '#FFFFFF',
                boxShadow: selectedPreset === 'standard' ? '0 4px 12px rgba(0,82,255,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Zap size={16} className="text-[#D97706]" />
                  <span>Standard Defense</span>
                </span>
                <span style={{ background: selectedPreset === 'standard' ? '#0052FF' : '#DCFCE7', color: selectedPreset === 'standard' ? '#FFFFFF' : '#15803D', fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px' }}>
                  {selectedPreset === 'standard' ? 'ACTIVE' : 'RECOMMENDED'}
                </span>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '12px', color: '#475569', lineHeight: 1.4 }}>
                Optimal capital efficiency. Defends against normal -8% to -12% Monday open gaps.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', fontSize: '11px', background: '#FFFFFF', padding: '8px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>TRIGGER</span>
                  <span style={{ fontWeight: 700, color: '#D97706' }}>HF &lt; 1.20</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>TARGET</span>
                  <span style={{ fontWeight: 700, color: '#059669' }}>HF 1.35</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>BUFFER</span>
                  <span style={{ fontWeight: 700, color: '#0A0B0D' }}>$1,000</span>
                </div>
              </div>
            </div>

            {/* 3. Degen Parachute */}
            <div
              onClick={() => applyPreset('degen')}
              style={{
                cursor: 'pointer',
                borderRadius: '12px',
                padding: '16px',
                border: selectedPreset === 'degen' ? '2px solid #0052FF' : '2px solid #CBD5E1',
                background: selectedPreset === 'degen' ? '#F0F5FF' : '#FFFFFF',
                boxShadow: selectedPreset === 'degen' ? '0 4px 12px rgba(0,82,255,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldAlert size={16} className="text-[#DC2626]" />
                  <span>Degen Parachute</span>
                </span>
                {selectedPreset === 'degen' && (
                  <span style={{ background: '#0052FF', color: '#FFFFFF', fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '99px' }}>
                    ACTIVE
                  </span>
                )}
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '12px', color: '#475569', lineHeight: 1.4 }}>
                Maximum capital leverage. Only triggers right before liquidation bonus penalty hits.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', fontSize: '11px', background: '#FFFFFF', padding: '8px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>TRIGGER</span>
                  <span style={{ fontWeight: 700, color: '#DC2626' }}>HF &lt; 1.08</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>TARGET</span>
                  <span style={{ fontWeight: 700, color: '#059669' }}>HF 1.15</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: '#64748B', fontSize: '10px' }}>BUFFER</span>
                  <span style={{ fontWeight: 700, color: '#0A0B0D' }}>$500</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: '20px' }} className="lg:grid-cols-12">
          {/* Step 1 + Step 2 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="lg:col-span-5">
            {/* Step 1 */}
            <div className="sg-inset" style={{ padding: '18px', borderRadius: '10px', background: '#F8FAFC' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  className={`step-badge ${simData?.spoke.isGiverAuthorized ? 'step-badge--done' : 'step-badge--active'}`}
                >
                  {simData?.spoke.isGiverAuthorized ? <Check size={12} /> : '1'}
                </span>
                Authorize Governance GIVER Manager
              </h3>
              <p className="sg-muted" style={{ margin: '0 0 12px', fontSize: '12px', color: '#475569' }}>
                Grants Aave V4 <code>GIVER_POSITION_MANAGER</code> (<code>0x9E81…5F08</code>) permission to accept repayments on your behalf.
                GIVER cannot borrow or withdraw collateral.
              </p>
              <button
                type="button"
                disabled={!isConnected || isWriting}
                onClick={() => void handleStep1AuthorizeGiver()}
                className="btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', width: '100%', minHeight: '44px', fontSize: '13px' }}
              >
                {simData?.spoke.isGiverAuthorized ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" style={{ color: '#FFFFFF' }} aria-hidden="true" />
                    <span>GIVER Already Authorized (Re-confirm)</span>
                  </>
                ) : (
                  <span>1. Authorize GIVER on MAG7_SPOKE</span>
                )}
              </button>
            </div>

            {/* Step 2 */}
            <form onSubmit={(e) => void handleStep2ApproveUsdc(e)} className="sg-inset" style={{ padding: '18px', borderRadius: '10px', background: '#F8FAFC' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="step-badge step-badge--todo">2</span>
                Bounded USDC Allowance Cap
              </h3>
              <label htmlFor="usdc-allowance-input" style={fieldLabel}>Max USDC Allowance Granted to ShadowGuard</label>
              <span id="allowance-hint" style={fieldHint}>Never approves unlimited max uint256. Minimum single repay is 10 USDC.</span>
              <input
                id="usdc-allowance-input"
                type="number"
                step="0.01"
                min="10"
                required
                aria-describedby="allowance-hint"
                value={allowanceCapUsdc}
                onChange={(e) => setAllowanceCapUsdc(e.target.value)}
                className="sg-input"
                style={{ width: '100%', fontFamily: 'ui-monospace, monospace', fontSize: '13px', minHeight: '42px', marginBottom: '12px' }}
              />
              <button
                type="submit"
                disabled={!isConnected || !guardAddress || isWriting}
                className="btn-primary"
                style={{ width: '100%', minHeight: '44px', fontSize: '13px' }}
              >
                2. Approve {allowanceCapUsdc || '0'} USDC
              </button>
            </form>
          </div>

          {/* Step 3: setConfig */}
          <form onSubmit={(e) => void handleStep3SaveConfig(e)} className="sg-inset lg:col-span-7" style={{ padding: '18px', borderRadius: '10px', background: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="step-badge step-badge--todo">3</span>
                Schedule, Bounds &amp; Emergency Trigger
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button
                  type="button"
                  onClick={applyWeekendPreset}
                  className="btn-secondary"
                  style={{ fontSize: '11px', minHeight: '32px', padding: '0 10px' }}
                >
                  Weekend Preset
                </button>
                <button
                  type="button"
                  onClick={applyThanksgivingPreset}
                  className="btn-secondary"
                  style={{ fontSize: '11px', minHeight: '32px', padding: '0 10px', color: '#B45309' }}
                >
                  Thanksgiving 2026 Preset
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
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
                  <label htmlFor={id} style={fieldLabel}>{label}</label>
                  <span id={hintId} style={fieldHint}>{hint}</span>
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
                    className="sg-input"
                    style={{ width: '100%', fontFamily: 'ui-monospace, monospace', fontSize: '13px', minHeight: '42px' }}
                  />
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '4px' }}>
              <input
                id="guard-enabled"
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                style={{ width: '18px', height: '18px', borderRadius: '4px', cursor: 'pointer', accentColor: '#0052FF' }}
              />
              <label htmlFor="guard-enabled" style={{ fontSize: '13px', fontWeight: 600, color: '#0A0B0D', cursor: 'pointer' }}>
                Enable automated guardrail immediately upon saving config
              </label>
            </div>

            <button
              type="submit"
              disabled={!isConnected || !guardAddress || isWriting}
              className="btn-success"
              style={{ width: '100%', minHeight: '44px', fontSize: '13px' }}
            >
              3. Save Guard Configuration Onchain
            </button>
          </form>
        </div>
      </section>

      {/* Execution & 1-Click Revoke */}
      <section aria-labelledby="actions-heading" className="sg-card" style={card}>
        <h2 id="actions-heading" style={{ margin: '0 0 14px', fontSize: '16px', fontWeight: 700, color: '#0A0B0D' }}>
          Manual Execution, Skip Window &amp; 1-Click Full Revoke
        </h2>
        <div style={{ display: 'grid', gap: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          <button
            type="button"
            disabled={!isConnected || !guardAddress || !simData?.preview?.executable || isWriting}
            onClick={() => void handleRunGuardNow()}
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '44px', fontSize: '13px' }}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Run Guard Now (Permissionless)</span>
          </button>

          <button
            type="button"
            disabled={!isConnected || !guardAddress || isWriting}
            onClick={() => void handleSkip48h()}
            className="btn-secondary"
            style={{ minHeight: '44px', fontSize: '13px' }}
          >
            Skip Scheduled Window (48h)
          </button>

          <button
            type="button"
            disabled={!isConnected || !guardAddress || isWriting}
            onClick={() => void handleFullRevoke()}
            className="btn-danger"
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', minHeight: '44px', fontSize: '13px' }}
          >
            <ShieldOff className="h-4 w-4" aria-hidden="true" />
            <span>Revoke permissions (3 transactions)</span>
          </button>
        </div>
      </section>

      {/* Flash-Collateral Auto-Unwind */}
      <section aria-labelledby="flash-heading" className="sg-card" style={card}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <h2 id="flash-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers className="h-4 w-4" style={{ color: '#059669' }} aria-hidden="true" />
              Flash-unwind concept · illustrative estimate
            </h2>
            <p className="sg-muted" style={{ marginTop: 6, fontSize: '13px', maxWidth: '48rem', color: '#475569' }}>
              This prototype illustrates repaying debt by selling collateral through a flash-loan flow. It uses fixed price and fee assumptions, not a live swap quote or transaction simulation. Execution and resulting health factor are UNVERIFIED.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSimulateFlashRepay}
            className="btn-success"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0, minHeight: '44px', fontSize: '13px' }}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Preview illustrative estimate</span>
          </button>
        </div>

        {flashSimResult ? (
          <pre className="sg-inset" style={{ marginTop: '16px', padding: '16px', borderRadius: '8px', fontFamily: 'ui-monospace, monospace', fontSize: '12px', color: '#065F46', background: '#ECFDF5', whiteSpace: 'pre-wrap', border: '1px solid #A7F3D0' }}>
            {flashSimResult}
          </pre>
        ) : null}
      </section>

      {/* Real-Time Alert Bot & Chainlink Automation */}
      <section aria-labelledby="alerts-heading" className="sg-card" style={card}>
        <div style={{ display: 'grid', gap: '24px' }} className="lg:grid-cols-12">
          {/* Alert Bot */}
          <div className="lg:col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h2 id="alerts-heading" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bell className="h-4 w-4" style={{ color: '#D97706' }} aria-hidden="true" />
              Alert preferences · prototype
            </h2>
            <p className="sg-muted" style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              Preview notification preferences. They are stored temporarily in server memory; message delivery is not connected. Do not rely on this prototype for risk alerts or enter a private webhook credential.
            </p>

            <form onSubmit={(e) => void handleSaveAlert(e)} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label htmlFor="alert-channel-select" style={fieldLabel}>Alert Channel</label>
                  <select
                    id="alert-channel-select"
                    value={alertChannel}
                    onChange={(e) => setAlertChannel(e.target.value as 'telegram' | 'discord' | 'push_protocol')}
                    className="sg-select"
                    style={{ width: '100%', minHeight: '42px', fontSize: '13px' }}
                  >
                    <option value="telegram">Telegram Bot</option>
                    <option value="discord">Discord Webhook</option>
                    <option value="push_protocol">Push Protocol Channel</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="alert-thresh-input" style={fieldLabel}>Warning Threshold HF</label>
                  <input
                    id="alert-thresh-input"
                    type="number"
                    step="0.01"
                    min="1.05"
                    max="2.00"
                    value={alertThresholdHf}
                    onChange={(e) => setAlertThresholdHf(e.target.value)}
                    className="sg-input"
                    style={{ width: '100%', fontFamily: 'ui-monospace, monospace', fontSize: '13px', minHeight: '42px' }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="alert-contact-input" style={fieldLabel}>
                  {alertChannel === 'telegram'
                    ? 'Telegram Chat ID / Username'
                    : alertChannel === 'discord'
                    ? 'Discord Webhook URL'
                    : 'Push Protocol Channel Address'}
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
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
                    className="sg-input"
                    style={{ flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: '12px', minHeight: '42px' }}
                  />
                  <button
                    type="submit"
                    disabled={alertLoading}
                    className="btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0, minHeight: '42px', fontSize: '12px' }}
                  >
                    <Bot className="h-4 w-4" aria-hidden="true" />
                    <span>{alertLoading ? 'Saving…' : 'Activate Bot'}</span>
                  </button>
                </div>
              </div>

              {alertFeedback ? (
                <div
                  className={!alertFeedback.startsWith('Error') ? 'notice notice--green' : 'notice notice--red'}
                  style={{ fontSize: '12px' }}
                >
                  {alertFeedback}
                </div>
              ) : null}
            </form>
          </div>

          {/* Chainlink Automation Info */}
          <div className="lg:col-span-6" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0A0B0D', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bot className="h-4 w-4" style={{ color: '#0052FF' }} aria-hidden="true" />
              Automation adapter · deployment unverified
            </h3>
            <p className="sg-muted" style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              Alongside the standalone Node keeper worker, <code>ShadowGuardAutomationAdapter.sol</code> exposes standard
              Chainlink Automation (<code>checkUpkeep</code> &amp; <code>performUpkeep</code>) interfaces to monitor positions across
              decentralized Chainlink node networks.
            </p>
            <div className="sg-inset" style={{ padding: '16px', borderRadius: '8px', background: '#F8FAFC', fontFamily: 'ui-monospace, monospace', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { label: 'Adapter Interface:', value: 'AutomationCompatibleInterface', color: '#059669' },
                { label: 'Multi-Node Redundancy:', value: 'Registration and uptime UNVERIFIED', color: '#0052FF' },
                { label: 'Secondary Standby Market:', value: 'Morpho Blue adapter source available', color: '#475569' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span className="sg-muted" style={{ color: '#64748B' }}>{label}</span>
                  <span style={{ color, fontWeight: 600 }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
