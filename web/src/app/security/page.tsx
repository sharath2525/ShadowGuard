import { getSecurityStatus } from '@/lib/serverData';
import { SecurityAuditTerminal } from '@/components/SecurityAuditTerminal';

export const dynamic = 'force-dynamic';

export default async function SecurityPage() {
  const status = await getSecurityStatus();
  return <SecurityAuditTerminal initialStatus={status} />;
}
