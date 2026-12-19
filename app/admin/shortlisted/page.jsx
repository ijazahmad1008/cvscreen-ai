import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import {
  applicationsRepository,
  positionsRepository,
  screeningsRepository,
} from '@/lib/repositories';
import ShortlistedClient from '@/components/admin/ShortlistedClient';

export const dynamic = 'force-dynamic';

export default async function ShortlistedPage() {
  const [user, apps, positions, screenings] = await Promise.all([
    getCurrentUser(),
    applicationsRepository.getAll(),
    positionsRepository.getAll(),
    screeningsRepository.getAll(),
  ]);

  const rows = apps
    .filter((a) => ['shortlisted', 'interview', 'selected'].includes(String(a.status).toLowerCase()))
    .map((a) => ({
      ...a,
      position: positions.find((p) => String(p.id) === String(a.positionId)) || null,
      screening:
        screenings
          .filter((s) => String(s.applicationId) === String(a.id))
          .sort(
            (x, y) =>
              new Date(y.createdAt || y.screenedAt || 0) -
              new Date(x.createdAt || x.screenedAt || 0)
          )[0] || null,
    }));

  return (
    <AdminShell user={user}>
      <ShortlistedClient rows={rows} />
    </AdminShell>
  );
}
