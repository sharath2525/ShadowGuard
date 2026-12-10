import { NextResponse, type NextRequest } from 'next/server';

const RESTRICTED_COUNTRIES = new Set(['US', 'CU', 'IR', 'KP', 'SY', 'RU', 'BY']);
const RESTRICTED_UA_REGIONS = new Set(['43', '14', '09', 'UA-43', 'UA-14', 'UA-09']);

export function middleware(request: NextRequest) {
  // Prefer platform-verified edge geo headers; ignore generic client x-country-code unless explicitly enabled for local testing.
  const trustedCountry =
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('cf-ipcountry') ||
    (process.env.ALLOW_TEST_COUNTRY_HEADER === 'true' ? request.headers.get('x-country-code') : null) ||
    '';

  const country = trustedCountry.trim().toUpperCase();

  const region = (
    request.headers.get('x-vercel-ip-country-region') ||
    request.headers.get('cf-region-code') ||
    ''
  )
    .trim()
    .toUpperCase();

  const isBlockedCountry = RESTRICTED_COUNTRIES.has(country);
  const isBlockedUaRegion = country === 'UA' && RESTRICTED_UA_REGIONS.has(region);

  if (isBlockedCountry || isBlockedUaRegion) {
    const isApi = request.nextUrl.pathname.startsWith('/api/');
    const message =
      'HTTP 451: Access to /guard, /api/keeper/*, and /api/simulate/* is unavailable from US, OFAC-sanctioned, or restricted ADGM/Aave Equities Hub jurisdictions. Read-only telemetry (/, /spreads, /security) remains publicly accessible for educational inspection.';

    if (isApi) {
      return NextResponse.json(
        { error: 'Unavailable For Legal Reasons', status: 451, country, message },
        { status: 451, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return new NextResponse(
      `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="dark light" />
  <title>451 Unavailable For Legal Reasons — ShadowGuard</title>
  <style>
    :root { color-scheme: dark light; }
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 2rem; line-height: 1.5; max-width: 42rem; margin-inline: auto; }
    .card { border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 0.75rem; padding: 1.5rem; margin-top: 2rem; }
    a { color: inherit; font-weight: 600; }
  </style>
</head>
<body>
  <main class="card">
    <h1>451 — Unavailable For Legal Reasons</h1>
    <p>${message}</p>
    <p>Detected jurisdiction code: <strong>${country || 'RESTRICTED'}</strong>${region ? ` (${region})` : ''}.</p>
    <p><a href="/">Return to Read-Only Market Radar</a> · <a href="/security">View Security &amp; Disclosures</a></p>
  </main>
</body>
</html>`,
      {
        status: 451,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/guard', '/guard/:path*', '/api/keeper/:path*', '/api/simulate/:path*'],
};
