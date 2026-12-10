import { NextResponse } from 'next/server';
import { formatUnits } from 'viem';
import { getServerPublicClient } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

/**
 * Lightweight endpoint: returns current Base block number, timestamp, and live gas price.
 * Used by SiteHeader, RadarView, and SecurityAuditTerminal.
 */
export async function GET() {
  try {
    const client = getServerPublicClient();
    const blockNum = await client.getBlockNumber();
    const [block, gasPriceWei] = await Promise.all([
      client.getBlock({ blockNumber: blockNum }),
      client.getGasPrice().catch(() => null),
    ]);
    const baseFeeGwei = block.baseFeePerGas != null ? Number(formatUnits(block.baseFeePerGas, 9)) : null;
    const gasPriceGwei = gasPriceWei != null ? Number(formatUnits(gasPriceWei, 9)) : baseFeeGwei;

    return NextResponse.json(
      {
        block: blockNum.toString(),
        timestamp: Number(block.timestamp),
        baseFeeGwei,
        gasPriceGwei,
        fetchedAt: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Block fetch error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
