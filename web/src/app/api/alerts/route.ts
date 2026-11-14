import { NextResponse } from 'next/server';
import { isAddress, getAddress } from 'viem';
import { getPositionData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

interface AlertSubscription {
  address: string;
  channel: 'telegram' | 'discord' | 'push_protocol';
  targetContact: string; // Chat ID, Webhook URL, or Push Channel
  thresholdHf: number;
  notifyOnWeekendClose: boolean;
  notifyOnExecution: boolean;
  createdAt: string;
}

// In-memory / cache subscriber store
const alertSubscribers = new Map<string, AlertSubscription>();

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawAddr = searchParams.get('address');

  if (!rawAddr || !isAddress(rawAddr, { strict: false })) {
    return NextResponse.json({
      activeSubscribers: alertSubscribers.size,
      supportedChannels: ['telegram', 'discord', 'push_protocol'],
      serviceStatus: 'ONLINE',
      features: [
        'Pre-Weekend Close HF Warning (< 6 hours to Friday 18:00 UTC)',
        'Emergency HF Breach Alert',
        'Post-Repayment Execution Confirmation (with txHash and new HF)',
      ],
    });
  }

  const user = getAddress(rawAddr);
  const sub = alertSubscribers.get(user);

  try {
    const pos = await getPositionData(user);
    const hfNum = pos.spoke.healthFactor === '∞' ? 999 : Number(pos.spoke.healthFactor);

    // Evaluate danger state
    const isAtRisk = hfNum < 1.30 && pos.spoke.borrowCount > 0;
    const isImminentDanger = hfNum < 1.15 && pos.spoke.borrowCount > 0;

    const simulatedMessage = isImminentDanger
      ? `🚨 CRITICAL ALERT: Your Aave V4 MAG7_SPOKE position is at HF ${hfNum.toFixed(4)}. Emergency liquidation risk is HIGH ahead of off-hours gap. Idle USDC coverage: $${Number(pos.wallet.usdcBalance).toFixed(2)}.`
      : isAtRisk
      ? `⚠️ WARNING: Your Aave V4 MAG7_SPOKE position is at HF ${hfNum.toFixed(4)}. Recommend increasing target HF to 1.40 or topping up wallet USDC.`
      : `✅ POSITION HEALTHY: Health Factor is ${pos.spoke.healthFactor}. Guardrail is standing by.`;

    return NextResponse.json({
      address: user,
      isSubscribed: Boolean(sub),
      subscription: sub || null,
      healthFactor: pos.spoke.healthFactor,
      isAtRisk,
      isImminentDanger,
      sampleAlertMessage: simulatedMessage,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { address, channel, targetContact, thresholdHf, notifyOnWeekendClose, notifyOnExecution } = body;

    if (!address || !isAddress(address, { strict: false })) {
      return NextResponse.json({ error: 'Valid Ethereum address required' }, { status: 400 });
    }

    const user = getAddress(address);
    const validChannels = ['telegram', 'discord', 'push_protocol'];
    if (!validChannels.includes(channel)) {
      return NextResponse.json({ error: 'channel must be telegram, discord, or push_protocol' }, { status: 400 });
    }

    const sub: AlertSubscription = {
      address: user,
      channel,
      targetContact: (targetContact || '').trim(),
      thresholdHf: Number(thresholdHf) || 1.30,
      notifyOnWeekendClose: Boolean(notifyOnWeekendClose),
      notifyOnExecution: Boolean(notifyOnExecution),
      createdAt: new Date().toISOString(),
    };

    alertSubscribers.set(user, sub);

    return NextResponse.json({
      success: true,
      message: `Successfully configured ${channel} real-time alert bot for ${user}`,
      subscription: sub,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
