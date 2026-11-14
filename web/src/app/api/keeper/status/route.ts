import { NextResponse } from 'next/server';
import { getSecurityStatus } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await getSecurityStatus();
    return NextResponse.json(
      {
        guardAddress: status.guardAddress,
        builderCode: status.builderCode,
        keeperTelemetry: status.keeperTelemetry,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Keeper status unavailable';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
