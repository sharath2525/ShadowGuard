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
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #E2E8F0',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)',
      }}
    >
      <div
        style={{
          maxWidth: 1280,
          margin: '0 auto',
          padding: '0 24px',
          height: 60,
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
              width: 34,
              height: 34,
              borderRadius: 8,
              background: '#0052FF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 4px rgba(0, 82, 255, 0.25)',
            }}
          >
            <ShieldCheck size={18} color="#FFFFFF" />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: '#0A0B0D', letterSpacing: '-0.02em' }}>
              ShadowGuard
            </span>
            <span style={{ fontSize: 11, color: '#64748B', fontWeight: 500, letterSpacing: '0.01em' }}>
              Aave V4 · Base · MAG7
            </span>
          </span>
        </Link>

        {/* ── Nav links ────────────────── */}
        <nav
          aria-label="Primary"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            flexWrap: 'nowrap',
            overflowX: 'auto',
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                style={{
                  padding: '6px 14px',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: active ? 600 : 500,
                  color: active ? '#0052FF' : '#475569',
                  background: active ? '#EBF2FF' : 'transparent',
                  textDecoration: 'none',
                  transition: 'color 0.15s, background 0.15s',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => {
                  if (!active) {
                    (e.currentTarget as HTMLAnchorElement).style.color = '#0A0B0D';
                    (e.currentTarget as HTMLAnchorElement).style.backgroundColor = '#F8FAFC';
                  }
                }}
                onMouseLeave={e => {
                  if (!active) {
                    (e.currentTarget as HTMLAnchorElement).style.color = '#475569';
                    (e.currentTarget as HTMLAnchorElement).style.backgroundColor = 'transparent';
                  }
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
              background: nyse.isOpen ? '#ECFDF5' : '#FFFBEB',
              borderColor: nyse.isOpen ? '#A7F3D0' : '#FDE68A',
              color: nyse.isOpen ? '#047857' : '#B45309',
              display: 'none',
            }}
            title="NYSE trading session status. ShadowGuard defends positions during off-hours."
          >
            <span
              className={`live-dot live-dot--${nyse.isOpen ? 'green' : 'amber'}`}
              style={{ width: 6, height: 6 }}
            />
            <Clock size={11} />
            {nyse.label}
          </span>

          {/* Block ticker */}
          {liveBlock && (
            <span
              style={{
                fontFamily: 'ui-monospace, monospace',
                fontSize: 12,
                color: blockAge > 15 ? '#B45309' : '#64748B',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
              title={`Block #${liveBlock} · ${blockAge}s old`}
            >
              <Box size={12} color={blockAge > 15 ? '#B45309' : '#94A3B8'} />
              #{Number(liveBlock).toLocaleString()}
            </span>
          )}

          {/* Chain pill */}
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              fontSize: 12,
              fontWeight: 600,
              color: '#475569',
              letterSpacing: '0.01em',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#0052FF', display: 'inline-block' }} />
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
                background: '#FFFBEB',
                border: '1px solid #FDE68A',
                color: '#B45309',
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
                padding: '6px 14px',
                borderRadius: 7,
                background: '#EBF2FF',
                border: '1px solid #BFDBFE',
                color: '#0052FF',
                fontSize: 13,
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 600,
                cursor: 'pointer',
              }}
              title="Connected — click to disconnect"
            >
              <Wallet size={13} color="#0052FF" />
              {shortAddr}
            </button>
          ) : (
            <button
              type="button"
              disabled={isPending || connectors.length === 0}
              onClick={() => connectors[0] && connect({ connector: connectors[0] })}
              className="btn-primary"
              style={{ padding: '6px 16px', fontSize: 13, minHeight: 36 }}
            >
              <Wallet size={13} />
              {isPending ? 'Connecting…' : 'Connect Wallet'}
            </button>
          )}
        </div>
      </div>

      {/* NYSE status strip below header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          padding: '5px 24px',
          borderTop: '1px solid #F1F5F9',
          background: nyse.isOpen ? '#ECFDF5' : '#FFFBEB',
          fontSize: 11,
          fontWeight: 600,
          color: nyse.isOpen ? '#047857' : '#B45309',
          letterSpacing: '0.02em',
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
          <span style={{ color: nyse.isOpen ? '#065F46' : '#92400E', marginLeft: 8, opacity: 0.85 }}>
            Block #{Number(liveBlock).toLocaleString()} · {blockAge}s
          </span>
        )}
      </div>
    </header>
  );
}
