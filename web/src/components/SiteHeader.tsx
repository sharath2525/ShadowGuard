'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Menu, ShieldCheck, Wallet, X } from 'lucide-react';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { base } from 'wagmi/chains';

const NAV_LINKS = [
  { href: '/', label: 'Market Radar' },
  { href: '/architecture', label: '24/7 vs 24/5 Prices' },
  { href: '/guard', label: 'Guard Console' },
  { href: '/spreads', label: 'Gap Log' },
  { href: '/security', label: 'Security' },
  { href: '/docs', label: 'Docs' },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending, error: connectError } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, error: switchError } = useSwitchChain();
  const [block, setBlock] = useState<{ block: string; timestamp: number } | null>(null);
  const [blockError, setBlockError] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fetchBlock = useCallback(async () => {
    try {
      const response = await fetch('/api/block', { cache: 'no-store' });
      if (!response.ok) throw new Error('Block unavailable');
      const value = await response.json();
      if (!/^\d+$/.test(value.block) || !Number.isFinite(value.timestamp)) throw new Error('Invalid block');
      setBlock(value);
      setNow(Date.now());
      setBlockError(false);
    } catch {
      setBlockError(true);
    }
  }, []);

  useEffect(() => {
    void fetchBlock();
    const poll = setInterval(() => void fetchBlock(), 15_000);
    const clock = setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [fetchBlock]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const age = block && now ? Math.max(0, Math.round(now / 1000 - block.timestamp)) : null;
  const stale = blockError || (age !== null && age > 30);

  return (
    <header className="sticky top-2.5 z-40 mx-auto w-full max-w-7xl px-3 sm:px-6">
      {/* Floating Glassmorphic Container */}
      <div className="flex h-14 items-center justify-between rounded-2xl border border-neutral-200/80 bg-white/90 px-3 sm:px-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)] backdrop-blur-md">
        {/* Brand & Network Pill */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 group text-decoration-none" aria-label="ShadowGuard home">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#0052FF] ring-1 ring-[#0052FF]/20 transition-transform group-hover:scale-105 shrink-0">
              <ShieldCheck size={18} aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-neutral-900 group-hover:text-[#0052FF] transition-colors leading-none">
                ShadowGuard
              </span>
              <span className="text-[10px] font-mono text-neutral-400 mt-0.5 leading-none hidden sm:inline">
                Aave V4 · Base · MAG7
              </span>
            </div>
          </Link>

          <span className="hidden sm:inline-block h-4 w-px bg-neutral-200" />

          {/* Base 8453 Indicator */}
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-neutral-200/70 bg-neutral-50/80 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono">Base 8453</span>
          </span>
        </div>

        {/* Desktop Segmented Navigation Track */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-neutral-100/70 border border-neutral-200/50">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-white text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.05)] font-semibold'
                    : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Wallet & Mobile Actions */}
        <div className="flex items-center gap-2">
          {isConnected && chainId !== base.id ? (
            <button
              type="button"
              className="inline-flex items-center px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition shadow-2xs"
              onClick={() => switchChain({ chainId: base.id })}
            >
              Switch to Base
            </button>
          ) : null}

          {isConnected ? (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200/80 bg-neutral-50 text-xs font-mono font-medium text-neutral-800 hover:bg-neutral-100 hover:border-neutral-300 transition shadow-2xs"
              onClick={() => disconnect()}
              aria-label="Disconnect wallet"
              title="Disconnect wallet"
            >
              <Wallet size={14} className="text-[#0052FF]" aria-hidden="true" />
              <span>{address?.slice(0, 6)}…{address?.slice(-4)}</span>
            </button>
          ) : (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0052FF] text-white text-xs font-semibold shadow-[0_2px_8px_rgba(0,82,255,0.25)] hover:bg-[#0045D8] transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isPending || !connectors.length}
              onClick={() => connectors[0] && connect({ connector: connectors[0] })}
            >
              <Wallet size={14} aria-hidden="true" />
              <span>{isPending ? 'Connecting…' : 'Connect wallet'}</span>
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200/80 bg-neutral-50 text-neutral-600 hover:text-neutral-900 transition"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (When Open) */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-2 p-3 rounded-2xl border border-neutral-200/80 bg-white/95 shadow-[0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur-md space-y-1 animate-in fade-in slide-in-from-top-2 duration-150">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`block px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EBF2FF] text-[#0052FF] font-semibold'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-500 px-1 font-mono">
            <span>Base 8453</span>
            <span>{block ? `Block ${Number(block.block).toLocaleString()}` : 'Connecting...'}</span>
          </div>
        </div>
      )}

      {/* Discrete L2 Telemetry Sub-strip */}
      <div className="flex items-center justify-between px-3 pt-1 text-[11px] text-neutral-400 font-mono">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#0052FF]" aria-hidden="true" />
          <span>Built on Base</span>
          <span className="text-neutral-300">/</span>
          <span className="text-neutral-500 font-sans">Experimental risk tooling</span>
        </span>
        <span className={stale ? 'text-amber-600' : 'text-neutral-400'}>
          {block
            ? `Block ${Number(block.block).toLocaleString('en-US')} · ${age ?? '—'}s old${stale ? ' · Delayed' : ''}`
            : blockError
            ? 'Network data unavailable'
            : 'Reading network…'}
        </span>
      </div>

      {connectError || switchError ? (
        <p role="alert" className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
          Wallet connection failed. Check your wallet and try again.
        </p>
      ) : null}
    </header>
  );
}
