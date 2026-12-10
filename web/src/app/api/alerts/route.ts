import { NextResponse } from 'next/server';
import { isAddress, getAddress } from 'viem';
import { getPositionData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

/**
 * Privacy-safe, read-only alert preview endpoint.
 * Never persists, accepts, or exposes webhook URLs, Telegram chat IDs, or PII.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawAddr = searchParams.get('address');
  const rawThreshold = Number(searchParams.get('thresholdHf') || '1.30');
  const thresholdHf = Number.isFinite(rawThreshold) ? Math.min(3.0, Math.max(1.02, rawThreshold)) : 1.30;

  if (!rawAddr || !isAddress(rawAddr, { strict: false })) {
    return NextResponse.json(
      {
        activeSubscribers: 0,
        deliveryConnected: false,
        prototypeOnly: true,
        supportedChannels: ['telegram', 'discord', 'push_protocol'],
        serviceStatus: 'PROTOTYPE_DELIVERY_DISABLED',
        features: [
          'Read-only threshold preview against live Aave V4 MAG7_SPOKE Health Factor',
          'Outbound webhook/Telegram/Discord dispatch is intentionally disabled (no PII stored)',
        ],
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const user = getAddress(rawAddr);

  try {
    const pos = await getPositionData(user);
    const hfNum = pos.spoke.healthFactor === '∞' ? 999 : Number(pos.spoke.healthFactor);

    const isAtRisk = hfNum < thresholdHf && pos.spoke.borrowCount > 0;
    const isImminentDanger = hfNum < Math.min(1.15, thresholdHf) && pos.spoke.borrowCount > 0;

    const simulatedMessage = isImminentDanger
      ? `[PREVIEW CRITICAL] MAG7_SPOKE position HF ${hfNum.toFixed(4)} is below ${Math.min(1.15, thresholdHf).toFixed(2)}. Idle wallet USDC: $${Number(pos.wallet.usdcBalance).toFixed(2)}.`
      : isAtRisk
      ? `[PREVIEW WARNING] MAG7_SPOKE position HF ${hfNum.toFixed(4)} is below threshold ${thresholdHf.toFixed(2)}. Idle wallet USDC: $${Number(pos.wallet.usdcBalance).toFixed(2)}.`
      : `[PREVIEW HEALTHY] Health Factor ${pos.spoke.healthFactor} exceeds threshold ${thresholdHf.toFixed(2)}.`;

    return NextResponse.json(
      {
        address: user,
        isSubscribed: false,
        deliveryConnected: false,
        prototypeOnly: true,
        subscription: null,
        thresholdHf,
        healthFactor: pos.spoke.healthFactor,
        isAtRisk,
        isImminentDanger,
        sampleAlertMessage: simulatedMessage,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST() {
  return NextResponse.json(
    {
      success: false,
      prototypeOnly: true,
      deliveryConnected: false,
      error:
        'Outbound alert webhook storage and delivery are disabled in this build to prevent unauthenticated contact/webhook exposure. Use GET /api/alerts?address=0x... for read-only threshold previews.',
    },
    { status: 501, headers: { 'Cache-Control': 'no-store' } }
  );
}
