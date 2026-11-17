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
    <header className="sticky top-0 z-50 w-full border-b-2 border-[#C4CDD8] bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand & Network Pill */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group" aria-label="ShadowGuard home">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0000FF] text-white shadow-xs transition-transform group-hover:scale-105 shrink-0">
              <ShieldCheck size={18} aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-[#111827] group-hover:text-[#0000FF] transition-colors leading-none">
                ShadowGuard
              </span>
              <span className="text-[10px] font-mono text-[#667085] mt-1 leading-none hidden sm:inline">
                Aave V4 · Base · MAG7
              </span>
            </div>
          </Link>

          <span className="hidden sm:inline-block h-4 w-px bg-[#D9E0E8]" />

          {/* Base 8453 Indicator */}
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-md border border-[#C4CDD8] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-mono font-medium text-[#667085]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D] animate-pulse" />
            <span>Base 8453</span>
          </span>
        </div>

        {/* Desktop Navigation Tabs */}
        <nav aria-label="Primary" className="hidden md:flex items-center space-x-1 lg:space-x-1.5">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3 py-1.5 text-xs rounded-lg transition-all duration-150 ${
                  isActive
                    ? 'bg-[#0000FF] text-white font-semibold shadow-xs'
                    : 'text-[#667085] hover:text-[#0000FF] hover:bg-[#0000FF]/[0.06] font-medium'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Live Block Telemetry & Wallet Actions */}
        <div className="flex items-center gap-3">
          {/* Base Mainnet Block Height */}
          <div className="hidden xl:flex items-center gap-2 font-mono text-[11px] text-[#667085] border-r border-[#D9E0E8] pr-3">
            <span className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${stale ? 'bg-[#B45309]' : 'bg-[#15803D] animate-pulse'}`} />
              <span>{block ? `Block #${Number(block.block).toLocaleString('en-US')}` : 'Syncing…'}</span>
            </span>
            {age !== null && (
              <span className="text-[10px] text-[#94A3B8]">({age}s)</span>
            )}
          </div>

          {isConnected && chainId !== base.id ? (
            <button
              type="button"
              className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[#B45309]/30 bg-[#B45309]/10 text-xs font-semibold text-[#B45309] hover:bg-[#B45309]/20 transition"
              onClick={() => switchChain({ chainId: base.id })}
            >
              Switch to Base
            </button>
          ) : null}

          {isConnected ? (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9E0E8] bg-white text-xs font-mono font-medium text-[#111827] hover:bg-[#F8FAFC] transition shadow-xs"
              onClick={() => disconnect()}
              aria-label="Disconnect wallet"
              title="Disconnect wallet"
            >
              <span className="h-2 w-2 rounded-full bg-[#15803D]" />
              <span>{address?.slice(0, 6)}…{address?.slice(-4)}</span>
            </button>
          ) : (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0000FF] text-white text-xs font-semibold hover:bg-[#0000DD] transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
              disabled={isPending || !connectors.length}
              onClick={() => connectors[0] && connect({ connector: connectors[0] })}
            >
              <Wallet size={14} aria-hidden="true" />
              <span>{isPending ? 'Connecting…' : 'Connect Wallet'}</span>
            </button>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-[#D9E0E8] bg-white text-[#667085] hover:text-[#111827] hover:bg-[#F8FAFC] transition"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (When Open) */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#D9E0E8] bg-white px-4 py-3 space-y-1">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`block px-3 py-2 rounded-lg text-xs font-medium transition ${
                  isActive
                    ? 'bg-[#0000FF]/10 text-[#0000FF] font-semibold'
                    : 'text-[#667085] hover:bg-[#F8FAFC] hover:text-[#111827]'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <div className="pt-2 mt-2 border-t border-[#D9E0E8] flex items-center justify-between text-[11px] text-[#667085] px-1 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
              Base 8453
            </span>
            <span>{block ? `Block #${Number(block.block).toLocaleString()}` : 'Syncing…'}</span>
          </div>
        </div>
      )}

      {connectError || switchError ? (
        <div className="border-t border-[#B42318]/30 bg-[#B42318]/10 px-4 py-1.5 text-xs text-[#B42318] text-center">
          Wallet connection failed. Check your wallet provider and try again.
        </div>
      ) : null}
    </header>
  );
}
