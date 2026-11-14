import { NextResponse } from 'next/server';
import { getServerPublicClient } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

/**
 * Lightweight endpoint: returns current Base block number and timestamp only.
 * Used by SiteHeader and RadarView for live block ticker (polls every 15s).
 * No heavy RPC multicall — only getBlockNumber() + getBlock().
 */
export async function GET() {
  try {
    const client = getServerPublicClient();
    const blockNum = await client.getBlockNumber();
    const block = await client.getBlock({ blockNumber: blockNum });
    return NextResponse.json(
      {
        block: blockNum.toString(),
        timestamp: Number(block.timestamp),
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
