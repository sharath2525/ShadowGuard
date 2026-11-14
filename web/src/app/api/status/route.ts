import { NextResponse } from 'next/server';
import { getSecurityStatus } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getSecurityStatus();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Status fetch failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
