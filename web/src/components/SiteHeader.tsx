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
  const [walletPickerOpen, setWalletPickerOpen] = useState(false);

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
    <header className="sticky top-0 z-50 w-full border-b-2 border-[#15120F] bg-[#FFFAF0]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand & Network Pill */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group" aria-label="ShadowGuard home">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#0000FF] text-white shadow-[2px_2px_0_#15120F] transition-transform group-hover:scale-105 shrink-0">
              <ShieldCheck size={18} aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-[#15120F] group-hover:text-[#0000FF] transition-colors leading-none">
                ShadowGuard
              </span>
              <span className="text-[10px] font-mono text-[#6D6558] mt-1 leading-none hidden sm:inline">
                Aave V4 · Base · MAG7
              </span>
            </div>
          </Link>

          <span className="hidden sm:inline-block h-4 w-px bg-[#E6DAC4]" />

          {/* Base 8453 Indicator */}
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-md border border-[#15120F] bg-[#FBF3E1] px-2 py-0.5 text-[11px] font-mono font-medium text-[#15120F]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0E9A52] animate-pulse" />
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
                    ? 'bg-[#0000FF] text-white font-bold border-2 border-[#15120F] shadow-[2px_2px_0_#15120F]'
                    : 'text-[#6D6558] hover:text-[#15120F] hover:bg-[#FBF3E1] font-medium'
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
          <div className="hidden xl:flex items-center gap-2 font-mono text-[11px] text-[#6D6558] border-r border-[#E6DAC4] pr-3">
            <span className="flex items-center gap-1.5">
              <span className={`h-1.5 w-1.5 rounded-full ${stale ? 'bg-[#FFC83D]' : 'bg-[#0E9A52] animate-pulse'}`} />
              <span>{block ? `Block #${Number(block.block).toLocaleString('en-US')}` : 'Syncing…'}</span>
            </span>
            {age !== null && (
              <span className="text-[10px] text-[#8E8473]">({age}s)</span>
            )}
          </div>

          {isConnected && chainId !== base.id ? (
            <button
              type="button"
              className="inline-flex items-center px-3 py-1.5 rounded-lg border-2 border-[#15120F] bg-[#FFC83D] text-xs font-semibold text-[#15120F] shadow-[2px_2px_0_#15120F] hover:bg-[#FFC83D]/90 transition"
              onClick={() => switchChain({ chainId: base.id })}
            >
              Switch to Base
            </button>
          ) : null}

          {isConnected ? (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] text-xs font-mono font-medium text-[#15120F] hover:bg-[#FBF3E1] transition shadow-[2px_2px_0_#15120F]"
              onClick={() => {
                setWalletPickerOpen(false);
                disconnect();
              }}
              aria-label="Disconnect wallet"
              title="Disconnect wallet"
            >
              <span className="h-2 w-2 rounded-full bg-[#0E9A52]" />
              <span>{address?.slice(0, 6)}…{address?.slice(-4)}</span>
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 border-[#15120F] bg-[#0000FF] text-white text-xs font-semibold hover:bg-[#0000DD] transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed shadow-[2px_2px_0_#15120F] hover:shadow-[4px_4px_0_#15120F]"
                disabled={isPending || !connectors.length}
                aria-expanded={walletPickerOpen}
                onClick={() => {
                  if (connectors.length === 1) {
                    connect({ connector: connectors[0] });
                  } else {
                    setWalletPickerOpen((prev) => !prev);
                  }
                }}
              >
                <Wallet size={14} aria-hidden="true" />
                <span>{isPending ? 'Connecting…' : 'Connect Wallet'}</span>
              </button>
              {walletPickerOpen && connectors.length > 1 && (
                <div
                  role="menu"
                  aria-label="Choose wallet connector"
                  className="absolute right-0 mt-2 w-64 rounded-xl border-2 border-[#15120F] bg-[#FFFAF0] p-2 shadow-[4px_4px_0_#15120F] z-50 space-y-1.5"
                >
                  <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#6D6558]">
                    Select Wallet (Connection Only — No Spend)
                  </p>
                  {connectors.map((connector) => {
                    const isCb = connector.id.toLowerCase().includes('coinbase');
                    return (
                      <button
                        key={connector.uid}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setWalletPickerOpen(false);
                          connect({ connector });
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-[#15120F]/30 bg-[#FBF3E1] px-3 py-2 text-left text-xs font-bold text-[#15120F] hover:border-[#15120F] hover:bg-[#FFFAF0] transition"
                      >
                        <span>{isCb ? 'Coinbase / Smart Wallet' : connector.name || 'Browser Wallet'}</span>
                        <span className="font-mono text-[10px] text-[#0000FF]">
                          {isCb ? 'ERC-5792' : 'EOA'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#15120F] bg-[#FFFAF0] text-[#15120F] hover:bg-[#FBF3E1] transition shadow-[2px_2px_0_#15120F]"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (When Open) */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t-2 border-[#15120F] bg-[#FFFAF0] px-4 py-3 space-y-1">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`block px-3 py-2 rounded-lg text-xs font-medium transition ${
                  isActive
                    ? 'bg-[#0000FF] text-white font-bold border-2 border-[#15120F]'
                    : 'text-[#6D6558] hover:text-[#15120F] hover:bg-[#FBF3E1]'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <div className="pt-2 mt-2 border-t border-[#E6DAC4] flex items-center justify-between text-[11px] text-[#6D6558] px-1 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0E9A52]" />
              Base 8453
            </span>
            <span>{block ? `Block #${Number(block.block).toLocaleString()}` : 'Syncing…'}</span>
          </div>
        </div>
      )}

      {connectError || switchError ? (
        <div className="border-t-2 border-[#15120F] bg-[#E0353A]/10 px-4 py-1.5 text-xs font-bold text-[#E0353A] text-center">
          Wallet connection failed. Check your wallet provider and try again.
        </div>
      ) : null}
    </header>
  );
}
