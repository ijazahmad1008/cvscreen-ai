import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import {
  applicationsRepository,
  positionsRepository,
  screeningsRepository,
  interviewsRepository,
} from '@/lib/repositories';
import ReportsClient from '@/components/admin/ReportsClient';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const [user, apps, positions, screens, interviews] = await Promise.all([
    getCurrentUser(),
    applicationsRepository.getAll(),
    positionsRepository.getAll(),
    screeningsRepository.getAll(),
    interviewsRepository.getAll(),
  ]);

  const rows = apps.filter((a) => a.status !== 'draft');
  const activeInterviews = interviews.filter((i) => i.status !== 'cancelled');

  const summary = {
    total: rows.length,
    shortlisted: rows.filter((a) => ['shortlisted', 'interview', 'selected'].includes(a.status)).length,
    interviews: activeInterviews.length,
    rejected: rows.filter((a) => a.status === 'rejected').length,
    hired: rows.filter((a) => a.status === 'selected').length,
    positions: positions.filter((p) => p.status === 'open').length,
    totalPositions: positions.length,
    screened: screens.length,
  };

  const byStatus = [
    { key: 'submitted', label: 'Submitted', count: rows.filter((a) => a.status === 'submitted').length },
    { key: 'in_review', label: 'In Review', count: rows.filter((a) => ['in_review', 'ai_screening'].includes(a.status)).length },
    { key: 'shortlisted', label: 'Shortlisted', count: rows.filter((a) => a.status === 'shortlisted').length },
    { key: 'interview', label: 'Interview', count: rows.filter((a) => a.status === 'interview').length },
    { key: 'selected', label: 'Hired', count: rows.filter((a) => a.status === 'selected').length },
    { key: 'rejected', label: 'Rejected', count: rows.filter((a) => a.status === 'rejected').length },
  ];

  const byPosition = positions
    .map((p) => {
      const posApps = rows.filter((a) => String(a.positionId) === String(p.id));
      const scores = posApps
        .map((a) => {
          const scr = screens
            .filter((s) => String(s.applicationId) === String(a.id))
            .sort((x, y) => new Date(y.createdAt || y.screenedAt || 0) - new Date(x.createdAt || x.screenedAt || 0))[0];
          const val = scr?.finalScore ?? scr?.score ?? a.screeningScore;
          return val != null && Number.isFinite(Number(val)) ? Number(val) : null;
        })
        .filter((v) => v !== null);
      const avgScore = scores.length ? Math.round(scores.reduce((acc, v) => acc + v, 0) / scores.length) : null;
      return {
        id: p.id,
        title: p.title,
        department: p.department || 'General',
        status: p.status || 'draft',
        applicants: posApps.length,
        shortlisted: posApps.filter((a) => ['shortlisted', 'interview', 'selected'].includes(a.status)).length,
        hired: posApps.filter((a) => a.status === 'selected').length,
        avgScore,
      };
    })
    .sort((a, b) => b.applicants - a.applicants);

  return (
    <AdminShell user={user}>
      <ReportsClient summary={summary} byStatus={byStatus} byPosition={byPosition} />
    </AdminShell>
  );
}
