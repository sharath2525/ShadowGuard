import { GuardConsole } from '@/components/GuardConsole';
import { resolveShadowGuardAddress } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default function GuardPage() {
  const guardAddress = resolveShadowGuardAddress();
  const builderCode = (process.env.NEXT_PUBLIC_BASE_BUILDER_CODE || '').trim() || null;
  return <GuardConsole guardAddress={guardAddress} builderCode={builderCode} />;
}
