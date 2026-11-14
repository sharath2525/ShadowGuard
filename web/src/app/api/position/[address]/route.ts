import { NextResponse } from 'next/server';
import { getPositionData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ address: string }> }
) {
  try {
    const { address } = await context.params;
    const data = await getPositionData(address);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Position lookup failed';
    const status = msg.includes('Invalid') ? 400 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
