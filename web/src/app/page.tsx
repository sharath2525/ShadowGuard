import { RadarView } from '@/components/RadarView';
import { getRadarData } from '@/lib/serverData';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const initialData = await getRadarData();
  return <RadarView initialData={initialData} />;
}
