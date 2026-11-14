'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Box, Clock, ShieldCheck, Wallet } from 'lucide-react';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { base } from 'wagmi/chains';

const NAV_LINKS = [
  { href: '/', label: 'Market Radar' },
  { href: '/guard', label: 'Guard Console' },
  { href: '/spreads', label: 'Gap & Spread Log' },
  { href: '/security', label: 'Security & Audits' },
] as const;

function checkIsNyseOpen(): { isOpen: boolean; sessionLabel: string } {
  const now = new Date();
  const utcDay = now.getUTCDay(); // 0=Sun, 6=Sat
  const utcHour = now.getUTCHours();
  const utcMinute = now.getUTCMinutes();
  const utcTotalMin = utcHour * 60 + utcMinute;

  // NYSE regular trading: 09:30–16:00 EST = 14:30–21:00 UTC
  const isWeekday = utcDay >= 1 && utcDay <= 5;
  const isNyseHours = utcTotalMin >= 14 * 60 + 30 && utcTotalMin < 21 * 60;

  if (isWeekday && isNyseHours) {
    return { isOpen: true, sessionLabel: 'NYSE OPEN' };
  }
  if (utcDay === 0 || utcDay === 6 || (utcDay === 5 && utcTotalMin >= 21 * 60) || (utcDay === 1 && utcTotalMin < 14 * 60 + 30)) {
    return { isOpen: false, sessionLabel: 'NYSE CLOSED · Weekend Guard' };
  }
  return { isOpen: false, sessionLabel: 'NYSE CLOSED · Overnight Guard' };
}

/** Format a bigint-ish block number string with comma separation */
function fmtBlock(block: string): string {
  return Number(block).toLocaleString('en-US');
}

export function SiteHeader() {
  const pathname = usePathname();
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  const [marketStatus, setMarketStatus] = useState<{ isOpen: boolean; sessionLabel: string }>({
    isOpen: false,
    sessionLabel: 'NYSE CLOSED · Weekend Guard',
  });

  // Live block ticker
  const [liveBlock, setLiveBlock] = useState<string | null>(null);
  const [blockAge, setBlockAge] = useState<number | null>(null); // seconds since last block
  const blockFetchedAtRef = useRef<number>(0);
  const blockTimestampRef = useRef<number>(0);

  const fetchBlock = useCallback(async () => {
    try {
      const res = await fetch('/api/block', { cache: 'no-store' });
      if (!res.ok) return;
      const json = await res.json() as { block: string; timestamp: number; fetchedAt: string };
      setLiveBlock(json.block);
      blockFetchedAtRef.current = Date.now();
      blockTimestampRef.current = json.timestamp;
      setBlockAge(0);
    } catch {
      // silent fail — ticker is cosmetic
    }
  }, []);

  useEffect(() => {
    setMarketStatus(checkIsNyseOpen());
    const mktInterval = setInterval(() => setMarketStatus(checkIsNyseOpen()), 60_000);
    return () => clearInterval(mktInterval);
  }, []);

  // Fetch block on mount then every 15s
  useEffect(() => {
    void fetchBlock();
    const blockInterval = setInterval(() => void fetchBlock(), 15_000);
    return () => clearInterval(blockInterval);
  }, [fetchBlock]);

  // Tick the age counter every second for a live "time since block" display
  useEffect(() => {
    const ticker = setInterval(() => {
      if (blockTimestampRef.current > 0) {
        const ageS = Math.round((Date.now() / 1000) - blockTimestampRef.current);
        setBlockAge(ageS);
      }
    }, 1_000);
    return () => clearInterval(ticker);
  }, []);

  const shortAddr = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : '';
  const wrongChain = isConnected && chainId !== base.id;

  return (
    <header className="sticky top-0 z-40 sg-glass border-b border-slate-800/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand + Market Status + Block Ticker */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/" className="flex min-h-11 items-center gap-2.5 font-semibold tracking-tight">
            <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-700 text-white shadow-lg shadow-blue-500/20">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-bold leading-tight tracking-tight">ShadowGuard</span>
              <span className="sg-muted block text-[11px] font-normal">Base Aave V4 MAG7 Debt Guardrail</span>
            </span>
          </Link>

          {/* Live NYSE Market Status Pill */}
          <span
            title="Chainlink 24/5 equity feeds pause off-hours while crypto markets continue 24/7. ShadowGuard defends your position during market closures."
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono font-medium transition-colors ${
              marketStatus.isOpen
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                marketStatus.isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 pulse-amber'
              }`}
            />
            <Clock className="h-3 w-3" aria-hidden="true" />
            {marketStatus.sessionLabel}
          </span>

          {/* Live Block Number Ticker */}
          {liveBlock ? (
            <span
              title={`Latest Base Mainnet block. Age: ${blockAge ?? '…'}s. Refreshes every 15s.`}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-700/60 bg-slate-800/50 px-2.5 py-1 font-mono text-[11px] text-slate-300 tabular-nums"
            >
              <Box className="h-3 w-3 text-blue-400" aria-hidden="true" />
              <span className="text-blue-300">#{fmtBlock(liveBlock)}</span>
              {blockAge !== null && (
                <span className={`ml-0.5 ${blockAge > 15 ? 'text-amber-400' : 'text-slate-400'}`}>
                  {blockAge}s
                </span>
              )}
            </span>
          ) : (
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-700/40 bg-slate-800/30 px-2.5 py-1 font-mono text-[11px] text-slate-500">
              <Box className="h-3 w-3" aria-hidden="true" />
              syncing…
            </span>
          )}

          {/* Multi-Market Badge */}
          <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-[11px] text-blue-300 font-mono">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400"></span>
            Aave V4 MAG7_SPOKE (Active) · Morpho Blue (Standby)
          </span>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-10 items-center rounded-lg px-3 text-xs sm:text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Network & Wallet Actions */}
        <div className="flex items-center gap-2">
          {/* Base Network Live Pill */}
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-700/60 bg-slate-800/50 px-2.5 py-1.5 font-mono text-[11px] text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Base (8453)
          </span>

          {wrongChain ? (
            <button
              type="button"
              onClick={() => switchChain({ chainId: base.id })}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-500"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              Switch to Base
            </button>
          ) : null}

          {isConnected ? (
            <button
              type="button"
              onClick={() => disconnect()}
              className="sg-elevated inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-xs font-mono font-medium hover:border-slate-600 transition-colors"
              title="Connected wallet — click to disconnect"
            >
              <Wallet className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>{shortAddr}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isPending || connectors.length === 0}
              onClick={() => connectors[0] && connect({ connector: connectors[0] })}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-blue-500 disabled:opacity-50 transition-all"
            >
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isPending ? 'Connecting…' : 'Connect Wallet'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
