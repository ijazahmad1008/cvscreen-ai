import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import {
  applicationsRepository,
  positionsRepository,
  screeningsRepository,
} from '@/lib/repositories';
import CandidatesDirectory from '@/components/admin/CandidatesDirectory';

export const dynamic = 'force-dynamic';

export default async function CandidatesPage({ searchParams }) {
  const sp = await searchParams;
  const initialQuery = typeof sp?.q === 'string' ? sp.q : '';
  const initialStatus = typeof sp?.status === 'string' ? sp.status : 'all';

  const [user, apps, positions, screens] = await Promise.all([
    getCurrentUser(),
    applicationsRepository.getAll(),
    positionsRepository.getAll(),
    screeningsRepository.getAll(),
  ]);

  const candidates = apps
    .filter((a) => a.status !== 'draft')
    .map((a) => ({
      ...a,
      position: positions.find((p) => String(p.id) === String(a.positionId)) || null,
      screening:
        screens
          .filter((s) => String(s.applicationId) === String(a.id))
          .sort(
            (x, y) =>
              new Date(y.createdAt || y.screenedAt || 0) -
              new Date(x.createdAt || x.screenedAt || 0)
          )[0] || null,
    }));

  return (
    <AdminShell user={user}>
      <CandidatesDirectory
        initialCandidates={candidates}
        positions={positions}
        initialQuery={initialQuery}
        initialStatus={initialStatus}
      />
    </AdminShell>
  );
}
