import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, positionsRepository, screeningsRepository, interviewsRepository, statusEventsRepository } from '@/lib/repositories';
import DashboardClient from '@/components/admin/ExecutiveDashboard';
export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  const [appsRaw, positions, screenings, interviews, events] = await Promise.all([
    applicationsRepository.getAll(), positionsRepository.getAll(), screeningsRepository.getAll(),
    interviewsRepository.getAll(), statusEventsRepository.getAll()
  ]);
  const apps = appsRaw.filter(a => a.status !== 'draft').map(a => ({
    ...a,
    position: positions.find(p => String(p.id) === String(a.positionId)) || null,
    screening: screenings.filter(s => String(s.applicationId) === String(a.id))
      .sort((x,y) => new Date(y.createdAt || y.screenedAt || 0) - new Date(x.createdAt || x.screenedAt || 0))[0] || null
  }));
  return <AdminShell user={user}><DashboardClient applications={apps} interviews={interviews} events={events} /></AdminShell>;
}
