import { SpreadsView } from '@/components/SpreadsView';
import { getSpreadsData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default async function SpreadsPage() {
  const initialData = await getSpreadsData();
  return <SpreadsView initialData={initialData} />;
}
