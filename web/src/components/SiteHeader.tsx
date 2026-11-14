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
  { href: '/spreads', label: 'Gap Log' },
  { href: '/security', label: 'Security' },
] as const;

function checkIsNyseOpen(): { isOpen: boolean; label: string } {
  const now = new Date();
  const utcDay = now.getUTCDay();
  const utcTotalMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  const isWeekday = utcDay >= 1 && utcDay <= 5;
  const isNyseHours = utcTotalMin >= 870 && utcTotalMin < 1260; // 14:30–21:00 UTC

  if (isWeekday && isNyseHours) return { isOpen: true, label: 'NYSE Open' };
  if (utcDay === 0 || utcDay === 6) return { isOpen: false, label: 'Weekend Guard Active' };
  return { isOpen: false, label: 'Overnight Guard Active' };
}

export function SiteHeader() {
  const pathname = usePathname();
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();

  const [nyse, setNyse] = useState(() => checkIsNyseOpen());
  const [liveBlock, setLiveBlock] = useState<string | null>(null);
  const [blockAge, setBlockAge] = useState(0);
  const blockTs = useRef(0);

  const fetchBlock = useCallback(async () => {
    try {
      const r = await fetch('/api/block', { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json() as { block: string; timestamp: number };
      setLiveBlock(j.block);
      blockTs.current = j.timestamp;
      setBlockAge(0);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNyse(checkIsNyseOpen()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    void fetchBlock();
    const t = setInterval(() => void fetchBlock(), 15_000);
    return () => clearInterval(t);
  }, [fetchBlock]);

  useEffect(() => {
    const t = setInterval(() => {
      if (blockTs.current) setBlockAge(Math.round(Date.now() / 1000 - blockTs.current));
    }, 1_000);
    return () => clearInterval(t);
  }, []);

  const shortAddr = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : '';
  const wrongChain = isConnected && chainId !== base.id;

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        backgroundColor: 'rgba(3, 9, 26, 0.96)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '0 24px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        {/* ── Brand ────────────────────── */}
        <Link
          href="/"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: '#0052FF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ShieldCheck size={16} color="#fff" />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#E8EDF5', letterSpacing: '-0.02em' }}>
              ShadowGuard
            </span>
            <span style={{ fontSize: 10, color: '#4E5E7A', fontWeight: 500, letterSpacing: '0.02em' }}>
              Aave V4 · Base · MAG7
            </span>
          </span>
        </Link>

        {/* ── Nav links ────────────────── */}
        <nav
          aria-label="Primary"
          style={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}
        >
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  color: active ? '#fff' : '#8A9AB5',
                  background: active ? 'rgba(0, 82, 255, 0.18)' : 'transparent',
                  textDecoration: 'none',
                  transition: 'color 0.1s, background 0.1s',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => {
                  if (!active) (e.currentTarget as HTMLAnchorElement).style.color = '#E8EDF5';
                }}
                onMouseLeave={e => {
                  if (!active) (e.currentTarget as HTMLAnchorElement).style.color = '#8A9AB5';
                }}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* ── Right cluster ─────────────── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          {/* NYSE Status */}
          <span
            className="pill"
            style={{
              background: nyse.isOpen
                ? 'rgba(0, 200, 5, 0.1)'
                : 'rgba(255, 140, 0, 0.1)',
              borderColor: nyse.isOpen
                ? 'rgba(0, 200, 5, 0.3)'
                : 'rgba(255, 140, 0, 0.3)',
              color: nyse.isOpen ? '#2ED62E' : '#FFB340',
              display: 'none',  // show on sm+
            }}
            title="NYSE trading session status. ShadowGuard defends positions during off-hours."
          >
            <span
              className={`live-dot live-dot--${nyse.isOpen ? 'green' : 'amber'}`}
              style={{ width: 6, height: 6 }}
            />
            <Clock size={10} />
            {nyse.label}
          </span>

          {/* Block ticker */}
          {liveBlock && (
            <span
              style={{
                fontFamily: 'ui-monospace, monospace',
                fontSize: 11,
                color: blockAge > 15 ? '#FFB340' : '#4E5E7A',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
              title={`Block #${liveBlock} · ${blockAge}s old`}
            >
              <Box size={11} color={blockAge > 15 ? '#FFB340' : '#3B4F6B'} />
              #{Number(liveBlock).toLocaleString()}
            </span>
          )}

          {/* Chain pill */}
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.08)',
              backgroundColor: 'rgba(255,255,255,0.03)',
              fontSize: 11,
              fontWeight: 600,
              color: '#4E5E7A',
              letterSpacing: '0.03em',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#0052FF', display: 'inline-block' }} />
            Base
          </span>

          {/* Wrong chain */}
          {wrongChain && (
            <button
              type="button"
              onClick={() => switchChain({ chainId: base.id })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 7,
                background: 'rgba(255, 140, 0, 0.15)',
                border: '1px solid rgba(255, 140, 0, 0.35)',
                color: '#FFB340',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Activity size={12} />
              Switch to Base
            </button>
          )}

          {/* Wallet */}
          {isConnected ? (
            <button
              type="button"
              onClick={() => disconnect()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                padding: '5px 12px',
                borderRadius: 7,
                background: 'rgba(0, 82, 255, 0.1)',
                border: '1px solid rgba(0, 82, 255, 0.3)',
                color: '#8AADFF',
                fontSize: 12,
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              title="Connected — click to disconnect"
            >
              <Wallet size={12} color="#0052FF" />
              {shortAddr}
            </button>
          ) : (
            <button
              type="button"
              disabled={isPending || connectors.length === 0}
              onClick={() => connectors[0] && connect({ connector: connectors[0] })}
              className="btn-primary"
              style={{ padding: '5px 16px', fontSize: 13, minHeight: 34 }}
            >
              <Wallet size={13} />
              {isPending ? 'Connecting…' : 'Connect Wallet'}
            </button>
          )}
        </div>
      </div>

      {/* NYSE status bar on mobile — single row below header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '4px 24px',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          background: nyse.isOpen
            ? 'rgba(0, 200, 5, 0.04)'
            : 'rgba(255, 140, 0, 0.04)',
          fontSize: 11,
          fontWeight: 600,
          color: nyse.isOpen ? '#2ED62E' : '#FFB340',
          letterSpacing: '0.03em',
        }}
      >
        <span
          className={`live-dot live-dot--${nyse.isOpen ? 'green' : 'amber'}`}
          style={{ width: 6, height: 6 }}
        />
        {nyse.isOpen
          ? 'NYSE REGULAR SESSION OPEN — Chainlink feeds live'
          : 'NYSE CLOSED — ShadowGuard off-hours protection active · Chainlink feeds frozen'}
        {liveBlock && (
          <span style={{ color: '#3B4F6B', marginLeft: 8 }}>
            Block #{Number(liveBlock).toLocaleString()} · {blockAge}s
          </span>
        )}
      </div>
    </header>
  );
}
