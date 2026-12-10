import { NextResponse } from 'next/server';
import { resolveBasename } from '@/lib/basenames';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await context.params;
    const decodedName = decodeURIComponent(name).trim();
    if (decodedName.length > 253 || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(decodedName)) {
      return NextResponse.json(
        { error: 'Invalid Basename format. Expected e.g. name.base.eth.' },
        { status: 400 }
      );
    }

    const address = await resolveBasename(decodedName);

    if (!address) {
      return NextResponse.json(
        { error: 'Unable to resolve Basename on Base L2.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { name: decodedName, address, resolver: '0xC6d566A56A1aFf6508b41f6c90ff131615583BCD', chainId: 8453 },
      { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Basename resolution failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
