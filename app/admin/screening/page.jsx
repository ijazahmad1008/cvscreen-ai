import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import {
  applicationsRepository,
  screeningsRepository,
  positionsRepository,
} from '@/lib/repositories';
import ScreeningResultsClient from '@/components/admin/ScreeningResultsClient';

export const dynamic = 'force-dynamic';

export default async function ScreeningResultsPage() {
  const [user, apps, screenings, positions] = await Promise.all([
    getCurrentUser(),
    applicationsRepository.getAll(),
    screeningsRepository.getAll(),
    positionsRepository.getAll(),
  ]);

  const rows = apps
    .filter((a) => a.status !== 'draft')
    .map((a) => ({
      ...a,
      position: positions.find((p) => String(p.id) === String(a.positionId)) || null,
      result:
        screenings
          .filter((s) => String(s.applicationId) === String(a.id))
          .sort(
            (x, y) =>
              new Date(y.createdAt || y.screenedAt || 0) -
              new Date(x.createdAt || x.screenedAt || 0)
          )[0] || null,
    }))
    .sort(
      (a, b) =>
        new Date(b.result?.createdAt || b.submittedAt || b.createdAt || 0) -
        new Date(a.result?.createdAt || a.submittedAt || a.createdAt || 0)
    );

  return (
    <AdminShell user={user}>
      <ScreeningResultsClient initialRows={rows} />
    </AdminShell>
  );
}
