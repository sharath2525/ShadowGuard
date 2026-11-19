import { NextResponse } from 'next/server';
import { getPositionData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ address: string }> }
) {
  try {
    const { address } = await context.params;
    const pos = await getPositionData(address);

    const reportLines = [
      `# ShadowGuard Dry-Run & Decision Explainer`,
      `- **Wallet:** \`${pos.address}\``,
      `- **Guard Contract:** \`${pos.guardAddress || 'Not yet deployed on Base Mainnet (use Cobalt fork / set env)'}\``,
      `- **MAG7_SPOKE Borrow Count:** \`${pos.spoke.borrowCount}\` (${pos.spoke.isSingleUsdcDebt ? 'Single-USDC Debt Eligible' : 'Requires borrowCount == 1 && usdcDebt > 0'})`,
      `- **USDC Debt:** \`${pos.spoke.usdcDebt} USDC\``,
      `- **Current Health Factor:** \`${pos.spoke.healthFactor}\``,
      `- **Wallet USDC Balance:** \`${pos.wallet.usdcBalance} USDC\``,
      `- **Guard USDC Allowance:** \`${pos.wallet.guardAllowance} USDC\``,
      `- **GIVER Authorized:** \`${pos.spoke.isGiverAuthorized ? 'YES' : 'NO (Step 1 Required)'}\``,
    ];

    if (pos.preview) {
      reportLines.push(
        `- **previewRepay Executable:** \`${pos.preview.executable ? 'YES — WILL FIRE' : 'NO — BLOCKED'}\``,
        `- **Reason Code (${pos.preview.reasonCode}):** \`${pos.preview.reasonName}\` — ${pos.preview.reasonSummary}`,
        `- **Needed USDC to Reach Target:** \`${pos.preview.neededUsdc} USDC\``,
        `- **Effective Executable USDC (After Caps):** \`${pos.preview.executableUsdc} USDC\``,
        `- **Projected Health Factor After Repay:** \`${pos.preview.projectedHf}\``
      );
    }

    return NextResponse.json(
      { ...pos, markdownReport: reportLines.join('\n') },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const raw = err instanceof Error ? err.message : 'Simulation failed';
    const status = raw.includes('Invalid') ? 400 : 500;
    let error = raw;
    if (
      raw.includes('fetch failed') ||
      raw.includes('ENOTFOUND') ||
      raw.includes('HTTP request failed') ||
      raw.includes('timeout')
    ) {
      error =
        'Base Mainnet RPC temporarily timed out. Public endpoints have been rotated—please click Load again to re-query.';
    }
    return NextResponse.json({ error }, { status });
  }
}
