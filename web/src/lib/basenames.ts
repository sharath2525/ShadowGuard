import { createPublicClient, fallback, http, isAddress, namehash } from 'viem';
import { base } from 'viem/chains';

export const BASE_L2_RESOLVER_ADDRESS = '0xC6d566A56A1aFf6508b41f6c90ff131615583BCD';

const RESOLVER_ABI = [
  {
    name: 'addr',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'node', type: 'bytes32' }],
    outputs: [{ name: '', type: 'address' }],
  },
] as const;

export function isBasename(input: string): boolean {
  if (!input) return false;
  const clean = input.trim().toLowerCase();
  return clean.endsWith('.base.eth') || clean.endsWith('.eth');
}

export async function resolveBasename(name: string): Promise<string | null> {
  const clean = name.trim().toLowerCase();
  if (!isBasename(clean)) {
    return isAddress(clean) ? clean : null;
  }

  try {
    const client = createPublicClient({
      chain: base,
      transport: fallback([
        http('https://base.drpc.org', { timeout: 8_000, retryCount: 2 }),
        http('https://base-rpc.publicnode.com', { timeout: 8_000, retryCount: 2 }),
        http('https://base-mainnet.public.blastapi.io', { timeout: 8_000, retryCount: 2 }),
        http('https://base.gateway.tenderly.co', { timeout: 8_000, retryCount: 2 }),
        http(process.env.BASE_RPC_URL || 'https://mainnet.base.org', { timeout: 8_000, retryCount: 2 }),
      ]),
    });

    const node = namehash(clean);
    const resolved = await client.readContract({
      address: BASE_L2_RESOLVER_ADDRESS,
      abi: RESOLVER_ABI,
      functionName: 'addr',
      args: [node],
    });

    if (!resolved || resolved === '0x0000000000000000000000000000000000000000') {
      return null;
    }
    return resolved;
  } catch (err) {
    console.error('Failed to resolve Basename on Base L2:', err);
    return null;
  }
}
