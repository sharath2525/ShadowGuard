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
    const raw = err instanceof Error ? err.message : 'Position lookup failed';
    const status = raw.includes('Invalid') ? 400 : 500;
    let error = raw;
    if (raw.includes('fetch failed') || raw.includes('ENOTFOUND')) {
      error = 'Base Mainnet RPC connection failed. Please ensure internet access is available or try again.';
    }
    return NextResponse.json({ error }, { status });
  }
}
