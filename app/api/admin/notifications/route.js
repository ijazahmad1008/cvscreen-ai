import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { applicationsRepository, positionsRepository, statusEventsRepository } from '@/lib/repositories';
import { formatPktShortDateTime } from '@/lib/utils/timezone';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    await requireRole(['hr', 'admin']);
    const [applications, events, positions] = await Promise.all([
      applicationsRepository.getAll(), statusEventsRepository.getAll(), positionsRepository.getAll(),
    ]);
    const submitted = applications.filter((a) => a.status !== 'draft').map((a) => ({
      id: `application-${a.id}`, href: `/admin/candidates/${a.id}`,
      title: 'New candidate application',
      description: `${a.personal?.name || 'A candidate'} applied for ${positions.find((p) => String(p.id) === String(a.positionId))?.title || a.positionTitle || 'a position'}.`,
      timestamp: a.submittedAt || a.createdAt || 0,
    }));
    const changed = events.map((e) => ({
      id: `event-${e.id}`, href: e.applicationId ? `/admin/candidates/${e.applicationId}` : '/admin/candidates',
      title: 'Candidate status updated',
      description: `${e.from || 'New'} → ${e.to || 'Updated'}${e.reason ? ` · ${e.reason}` : ''}`,
      timestamp: e.createdAt || 0,
    }));
    const notifications = [...submitted, ...changed].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 12).map((item) => ({
      ...item,
      when: item.timestamp ? formatPktShortDateTime(item.timestamp, 'Recently') : 'Recently',
    }));
    return NextResponse.json({ notifications });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not load notifications.' }, { status: error.status || 500 });
  }
}
