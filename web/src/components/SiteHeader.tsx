'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Wallet } from 'lucide-react';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { base } from 'wagmi/chains';

const NAV_LINKS = [
  { href: '/', label: 'Market Radar' },
  { href: '/architecture', label: '3-Layer Architecture' },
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

  const fetchBlock = useCallback(async () => {
    try {
      const response = await fetch('/api/block', { cache: 'no-store' });
      if (!response.ok) throw new Error('Block unavailable');
      const value = await response.json();
      if (!/^\d+$/.test(value.block) || !Number.isFinite(value.timestamp)) throw new Error('Invalid block');
      setBlock(value);
      setNow(Date.now());
      setBlockError(false);
    } catch { setBlockError(true); }
  }, []);

  useEffect(() => {
    void fetchBlock();
    const poll = setInterval(() => void fetchBlock(), 15_000);
    const clock = setInterval(() => setNow(Date.now()), 1_000);
    return () => { clearInterval(poll); clearInterval(clock); };
  }, [fetchBlock]);

  const age = block && now ? Math.max(0, Math.round(now / 1000 - block.timestamp)) : null;
  const stale = blockError || (age !== null && age > 30);

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="site-brand" aria-label="ShadowGuard home">
          <span className="site-brand__mark"><ShieldCheck size={22} aria-hidden="true" /></span>
          <span><strong>ShadowGuard</strong><small>Aave V4 · Base · MAG7</small></span>
        </Link>
        <nav aria-label="Primary" className="site-nav">
          {NAV_LINKS.map(({ href, label }) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}
        </nav>
        <div className="site-wallet">
          {isConnected && chainId !== base.id ? <button type="button" className="btn-secondary" onClick={() => switchChain({ chainId: base.id })}>Switch to Base</button> : null}
          {isConnected ? (
            <button type="button" className="btn-secondary" onClick={() => disconnect()} aria-label="Disconnect wallet" title="Disconnect wallet"><Wallet size={16} aria-hidden="true" />{address?.slice(0, 6)}…{address?.slice(-4)}</button>
          ) : (
            <button type="button" className="btn-primary" disabled={isPending || !connectors.length} onClick={() => connectors[0] && connect({ connector: connectors[0] })}><Wallet size={16} aria-hidden="true" />{isPending ? 'Connecting…' : 'Connect wallet'}</button>
          )}
        </div>
      </div>
      <div className="network-strip">
        <span><span className="network-mark" aria-hidden="true" />Built on Base <span className="network-strip__divider">/</span> Experimental risk tooling</span>
        <span className={stale ? 'network-strip__stale' : ''}>{block ? `Block ${Number(block.block).toLocaleString('en-US')} · ${age ?? '—'}s old${stale ? ' · Update delayed' : ''}` : blockError ? 'Network data unavailable' : 'Reading network…'}</span>
      </div>
      {connectError || switchError ? <p role="alert" className="notice notice--red site-wallet-error">Wallet connection failed. Check your wallet and try again.</p> : null}
    </header>
  );
}
