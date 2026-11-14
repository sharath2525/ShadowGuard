import { Attribution } from 'ox/erc8021';
import type { Hex } from 'viem';

const RAW_CODE = (process.env.NEXT_PUBLIC_BASE_BUILDER_CODE || '').trim();

export function getConfiguredBuilderCode(): string | null {
  return RAW_CODE.length > 0 ? RAW_CODE : null;
}

/**
 * Generates an ERC-8021 Schema 0 calldata suffix using ox/erc8021.
 * Must be injected per writeContract / sendTransaction call to avoid Wagmi #5248
 * where injected browser wallets drop createConfig({ dataSuffix }).
 */
export function getBuilderDataSuffix(): Hex | undefined {
  if (!RAW_CODE) return undefined;
  return Attribution.toDataSuffix({ codes: [RAW_CODE] }) as Hex;
}

export function withAttribution<T extends Record<string, unknown>>(params: T): T & { dataSuffix?: Hex } {
  const dataSuffix = getBuilderDataSuffix();
  return dataSuffix ? { ...params, dataSuffix } : params;
}
