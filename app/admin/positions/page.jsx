import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import { positionsRepository, applicationsRepository } from '@/lib/repositories';
import PositionsManager from '@/components/admin/PositionsManager';
export const dynamic = 'force-dynamic';
export default async function AdminPositionsPage() {
  const [user, positions, applications] = await Promise.all([getCurrentUser(), positionsRepository.getAll(), applicationsRepository.getAll()]);
  const counts = Object.fromEntries(positions.map(p => [p.id, applications.filter(a => String(a.positionId) === String(p.id)).length]));
  return <AdminShell user={user}><PositionsManager initialPositions={positions} applicantCounts={counts} /></AdminShell>;
}
