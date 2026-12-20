import { NextResponse } from 'next/server';
import { rateLimit } from '@/lib/security/rateLimit';
import { applicationsRepository, interviewsRepository, positionsRepository, statusEventsRepository } from '@/lib/repositories';
import { formatPktDate } from '@/lib/utils/timezone';

export async function GET(request) {
  const throttle = rateLimit(request, 'track-lookup', { limit: 15, windowMs: 15 * 60_000 });
  if (!throttle.allowed) {
    return NextResponse.json({ error: 'Too many lookups. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(throttle.retryAfter) } });
  }
  const { searchParams } = new URL(request.url);
  const trackingId = searchParams.get('id');
  const email = searchParams.get('email');

  if (!trackingId || !email) {
    return NextResponse.json(
      { error: 'Tracking ID and email are both required' },
      { status: 400 }
    );
  }

  const app = await applicationsRepository.getByTrackingId(trackingId);
  if (!app || app.status === 'draft') {
    return NextResponse.json(
      { error: 'No application found with the provided Tracking ID' },
      { status: 404 }
    );
  }

  // Verify applicant email matches
  const appEmail = app.personal?.email?.toLowerCase().trim();
  if (appEmail !== email.toLowerCase().trim()) {
    // Same response as an unknown ID so tracking IDs cannot be enumerated.
    return NextResponse.json(
      { error: 'No application found with the provided Tracking ID' },
      { status: 404 }
    );
  }

  const [position, events, appInterviews] = await Promise.all([
    positionsRepository.getById(app.positionId),
    statusEventsRepository.getByApplicationId(app.id),
    interviewsRepository.getByApplicationId(app.id),
  ]);
  const latestInterview = (appInterviews || [])
    .filter((iv) => iv.status !== 'cancelled')
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0] || null;

  // Compute purely public indicative match based on skill overlap (SPEC Section 7)
  let indicativeMatch = 80;
  if (position && position.requiredSkills && app.skills) {
    const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hasToken = (hay, needle) => new RegExp(`(^|[^a-z0-9+#])${esc(needle)}($|[^a-z0-9+#])`, 'i').test(hay);
    const required = position.requiredSkills.map((s) => String(s).toLowerCase().trim()).filter(Boolean);
    const applicantSkills = app.skills.map((s) => String(s).toLowerCase().trim()).filter(Boolean);
    const matched = required.filter((r) => applicantSkills.some((as) => as === r || hasToken(as, r) || hasToken(r, as)));
    indicativeMatch = Math.round((matched.length / Math.max(1, required.length)) * 100);
  }

  // Simple public timeline: submitted -> waiting for response -> interview (then the outcome)
  const isRejected = app.status === 'rejected';
  const isSelected = app.status === 'selected';
  const interviewScheduled = Boolean(latestInterview) || app.status === 'interview' || isSelected;
  const decided = isRejected || isSelected;

  const timeline = [
    {
      id: 1,
      title: 'Application Submitted',
      date: formatPktDate(app.submittedAt, 'Submitted'),
      description: 'Your CV and application were received into the intake pipeline.',
      status: 'completed',
    },
    {
      id: 2,
      title: 'Waiting for Response',
      date: decided ? 'Reviewed' : 'In progress',
      description: decided
        ? 'Our recruitment team finished reviewing your application.'
        : 'Our team is reviewing your application. If you are shortlisted, an interview invitation will be sent to you.',
      status: decided || interviewScheduled ? 'completed' : 'upcoming',
    },
  ];

  if (!isRejected || latestInterview) {
    timeline.push({
      id: 3,
      title: 'Interview Scheduled',
      date: latestInterview ? `${latestInterview.date} · ${latestInterview.time}` : 'Pending',
      description: latestInterview
        ? `${latestInterview.mode} · ${latestInterview.mode === 'On-site' ? `Location: ${latestInterview.location}` : `Link: ${latestInterview.meetingLink}`}`
        : 'No interview scheduled yet. You will be notified when one is arranged.',
      status: latestInterview ? 'completed' : app.status === 'interview' ? 'upcoming' : 'pending',
    });
  }

  if (isRejected) {
    timeline.push({
      id: 4,
      title: 'Decision Reached',
      date: 'Decided',
      description: 'Thank you for your interest. We encourage you to apply for future internship cycles.',
      status: 'rejected',
    });
  } else if (isSelected) {
    timeline.push({
      id: 4,
      title: 'Selected',
      date: 'Decided',
      description: 'Congratulations! You have been selected for this internship position.',
      status: 'completed',
    });
  }

  return NextResponse.json({
    trackingId: app.trackingId,
    positionTitle: position?.title || 'Internship Position',
    department: position?.department || 'Engineering',
    candidateName: app.personal?.name,
    status: app.status === 'ai_screening' ? 'in_review' : app.status,
    submittedDate: formatPktDate(app.submittedAt, 'Submitted'),
    indicativeMatch,
    interview: latestInterview
      ? {
          date: latestInterview.date,
          time: latestInterview.time,
          mode: latestInterview.mode,
          meetingLink: latestInterview.meetingLink || '',
          location: latestInterview.location || '',
          deadline: latestInterview.deadline || '',
          notes: latestInterview.notes || '',
        }
      : null,
    timeline,
  });
}
