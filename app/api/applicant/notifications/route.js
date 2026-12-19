import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, interviewsRepository, messagesRepository, statusEventsRepository } from '@/lib/repositories';
import { formatPktShortDateTime } from '@/lib/utils/timezone';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant access required.' }, { status: 403 });

    const [applications, allEvents, allInterviews, userMessages] = await Promise.all([
      applicationsRepository.getByUserId(user.id),
      statusEventsRepository.getAll(),
      interviewsRepository.getAll(),
      messagesRepository.getByRecipientUserId(user.id),
    ]);
    const appById = new Map(applications.map((a) => [String(a.id), a]));
    const submitted = applications.filter((application) => application.status !== 'draft').map((application) => ({
      id: `submitted-${application.id}`,
      href: application.trackingId ? `/applications/${encodeURIComponent(application.trackingId)}` : '/applications',
      title: 'Application received',
      description: `Your application for ${application.positionTitle || 'the selected position'} has been submitted successfully.`,
      timestamp: application.submittedAt || application.createdAt || 0,
    }));
    const ownIds = new Set(applications.map((application) => String(application.id)));
    const messageInterviewIds = new Set(
      (userMessages || [])
        .filter((msg) => msg.type === 'interview_invitation' && msg.interviewId)
        .map((msg) => String(msg.interviewId))
    );
    const interviewAlerts = allInterviews
      .filter((interview) => ownIds.has(String(interview.applicationId)) && interview.status !== 'cancelled' && !messageInterviewIds.has(String(interview.id)))
      .map((interview) => {
        const app = appById.get(String(interview.applicationId));
        const where = interview.mode === 'On-site'
          ? `Location: ${interview.location || 'TBA'}`
          : `Link: ${interview.meetingLink || 'See application details'}`;
        const deadlineText = interview.deadline ? ` · Deadline: ${interview.deadline}` : '';
        return {
          id: `interview-${interview.id}`,
          href: app?.trackingId ? `/applications/${encodeURIComponent(app.trackingId)}` : '/applications',
          title: `Interview scheduled (${interview.mode})`,
          description: `Date: ${interview.date} at ${interview.time} · ${where}${deadlineText}${interview.notes ? ` · ${interview.notes}` : ''}`,
          timestamp: interview.createdAt || 0,
        };
      });
    const messageAlerts = (userMessages || [])
      .filter((msg) => msg.type === 'interview_invitation' || msg.type === 'direct_message')
      .map((msg) => {
        const app = appById.get(String(msg.applicationId));
        const tracking = msg.trackingId || app?.trackingId;
        return {
          id: `msg-${msg.id}`,
          href: tracking ? `/applications/${encodeURIComponent(tracking)}` : '/applications',
          title: msg.subject || 'Message from HR',
          description: msg.body || '',
          timestamp: msg.createdAt || 0,
        };
      });
    const formatStatusLabel = (s) => {
      if (!s) return 'updated';
      if (s === 'ai_screening') return 'under review';
      return String(s).replaceAll('_', ' ');
    };
    const updates = allEvents.filter((event) => ownIds.has(String(event.applicationId))).map((event) => {
      const app = appById.get(String(event.applicationId));
      return {
        id: `status-${event.id}`,
        href: app?.trackingId ? `/applications/${encodeURIComponent(app.trackingId)}` : '/applications',
        title: 'Application status updated',
        description: `Your application status changed from ${formatStatusLabel(event.from || 'previous status')} to ${formatStatusLabel(event.to)}.${event.reason ? ` Note: ${event.reason}` : ''}`,
        timestamp: event.createdAt || 0,
      };
    });
    const notifications = [...messageAlerts, ...interviewAlerts, ...submitted, ...updates]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 20)
      .map((item) => ({ ...item, when: item.timestamp ? formatPktShortDateTime(item.timestamp, 'Recently') : 'Recently' }));
    return NextResponse.json({ notifications });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not load notifications.' }, { status: error.status || 500 });
  }
}
