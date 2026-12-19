import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import {
  applicationsRepository,
  interviewsRepository,
  emailLogsRepository,
  statusEventsRepository,
  messagesRepository,
  positionsRepository,
} from '@/lib/repositories';
import { sendMailIfConfigured, buildInterviewEmailPayload, getSmtpConfig } from '@/lib/services/mailer';

async function actor() {
  const u = await getCurrentUser();
  return u && u.role === 'hr' ? u : null;
}

export async function GET() {
  const u = await actor();
  if (!u) return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const [items, apps, positions, emailLogs, smtp] = await Promise.all([
    interviewsRepository.getAll(),
    applicationsRepository.getAll(),
    positionsRepository.getAll(),
    emailLogsRepository.getAll(),
    getSmtpConfig(),
  ]);
  const posById = new Map(positions.map((p) => [String(p.id), p]));
  const interviews = items.map((i) => {
    const candidate = apps.find((a) => String(a.id) === String(i.applicationId)) || null;
    const positionTitle = candidate ? posById.get(String(candidate.positionId))?.title || 'Internship Position' : 'Internship Position';
    const payload = buildInterviewEmailPayload({
      candidateName: candidate?.personal?.name,
      candidateEmail: candidate?.personal?.email,
      positionTitle,
      date: i.date,
      time: i.time,
      mode: i.mode,
      meetingLink: i.meetingLink,
      location: i.location,
      deadline: i.deadline,
      notes: i.notes,
    });
    return { ...i, candidate, positionTitle, mailtoUrl: payload.mailtoUrl };
  });
  return NextResponse.json({
    interviews,
    emailLogs: emailLogs.slice(0, 25),
    smtpConfigured: Boolean(smtp.configured),
  });
}

export async function POST(req) {
  const u = await actor();
  if (!u) return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!b.applicationId || !b.date || !b.time || !['Google Meet', 'Zoom', 'On-site'].includes(b.mode)) {
    return NextResponse.json({ error: 'Candidate, date, time and a valid interview mode are required.' }, { status: 400 });
  }
  if (b.mode === 'On-site' && !String(b.location || '').trim()) {
    return NextResponse.json({ error: 'On-site interviews require a location.' }, { status: 400 });
  }
  if (b.mode !== 'On-site' && !String(b.meetingLink || '').trim()) {
    return NextResponse.json({ error: 'Online interviews require a meeting link.' }, { status: 400 });
  }
  const a = await applicationsRepository.getById(b.applicationId);
  if (!a) return NextResponse.json({ error: 'Candidate not found.' }, { status: 404 });
  const position = await positionsRepository.getById(a.positionId);

  const cleanInterview = {
    applicationId: a.id,
    date: String(b.date).trim(),
    time: String(b.time).trim(),
    mode: b.mode,
    meetingLink: b.mode === 'On-site' ? '' : String(b.meetingLink || '').trim(),
    location: b.mode === 'On-site' ? String(b.location || '').trim() : '',
    deadline: String(b.deadline || '').trim(),
    notes: String(b.notes || '').trim(),
    createdBy: u.id,
  };
  const item = await interviewsRepository.create(cleanInterview);

  if (a.status !== 'interview' && a.status !== 'selected') {
    const prevStatus = a.status;
    await applicationsRepository.update(a.id, { status: 'interview' });
    await statusEventsRepository.logEvent({
      applicationId: a.id,
      from: prevStatus,
      to: 'interview',
      by: u.id,
      note: `Interview scheduled for ${cleanInterview.date} at ${cleanInterview.time} (${cleanInterview.mode})${cleanInterview.deadline ? ` · Deadline: ${cleanInterview.deadline}` : ''}`,
    });
  }

  const payload = buildInterviewEmailPayload({
    candidateName: a.personal?.name,
    candidateEmail: a.personal?.email,
    positionTitle: position?.title,
    date: cleanInterview.date,
    time: cleanInterview.time,
    mode: cleanInterview.mode,
    meetingLink: cleanInterview.meetingLink,
    location: cleanInterview.location,
    deadline: cleanInterview.deadline,
    notes: cleanInterview.notes,
  });

  const shouldSendEmail = b.sendEmail !== false;
  const mailResult = shouldSendEmail
    ? await sendMailIfConfigured({
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html,
      })
    : { status: 'portal_only' };

  await emailLogsRepository.logEmail({
    applicationId: a.id,
    interviewId: item.id,
    to: payload.to,
    subject: payload.subject,
    deadline: cleanInterview.deadline,
    status: mailResult.status,
    error: mailResult.error || '',
    kind: 'interview_invitation',
    triggeredBy: u.id,
  });

  await messagesRepository.create({
    recipientUserId: a.userId || null,
    recipientEmail: payload.to,
    senderId: u.id,
    senderName: u.name || 'HR Team',
    applicationId: a.id,
    interviewId: item.id,
    trackingId: a.trackingId || '',
    type: 'interview_invitation',
    subject: `Interview Invitation (${cleanInterview.mode})`,
    body: `Date: ${cleanInterview.date} at ${cleanInterview.time} · ${cleanInterview.mode === 'On-site' ? `Location: ${cleanInterview.location}` : `Link: ${cleanInterview.meetingLink}`}${cleanInterview.deadline ? ` · Response Deadline: ${cleanInterview.deadline}` : ''}${cleanInterview.notes ? ` · Message: ${cleanInterview.notes}` : ''}`,
    date: cleanInterview.date,
    time: cleanInterview.time,
    mode: cleanInterview.mode,
    meetingLink: cleanInterview.meetingLink,
    location: cleanInterview.location,
    deadline: cleanInterview.deadline,
    channel: mailResult.status === 'sent' ? 'portal_and_email' : 'portal',
  });

  const message = mailResult.status === 'sent'
    ? 'Interview scheduled! Message, timetable, link/location, and deadline have been sent to the applicant portal AND delivered via email.'
    : mailResult.status === 'failed'
    ? 'Interview scheduled and published on the applicant portal, but SMTP email delivery failed. Check Settings -> Email Delivery or use Open in Email App.'
    : 'Interview scheduled and delivered to the applicant portal & notifications! Configure SMTP in Settings for automatic email delivery, or click Open in Email App.';

  return NextResponse.json({
    interview: item,
    emailStatus: mailResult.status,
    mailtoUrl: payload.mailtoUrl,
    message,
  });
}

export async function PATCH(req) {
  const u = await actor();
  if (!u) return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (b.action !== 'send_email' || !b.interviewId) {
    return NextResponse.json({ error: 'Provide action="send_email" and interviewId.' }, { status: 400 });
  }
  const allInterviews = await interviewsRepository.getAll();
  const interview = allInterviews.find((x) => String(x.id) === String(b.interviewId));
  if (!interview) return NextResponse.json({ error: 'Scheduled interview not found.' }, { status: 404 });

  const a = await applicationsRepository.getById(interview.applicationId);
  if (!a) return NextResponse.json({ error: 'Candidate not found.' }, { status: 404 });
  const position = await positionsRepository.getById(a.positionId);

  const payload = buildInterviewEmailPayload({
    candidateName: a.personal?.name,
    candidateEmail: a.personal?.email,
    positionTitle: position?.title,
    date: interview.date,
    time: interview.time,
    mode: interview.mode,
    meetingLink: interview.meetingLink,
    location: interview.location,
    deadline: b.deadline !== undefined ? String(b.deadline || '').trim() : interview.deadline,
    notes: b.notes !== undefined ? String(b.notes || '').trim() : interview.notes,
  });

  const mailResult = await sendMailIfConfigured({
    to: payload.to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  });

  await emailLogsRepository.logEmail({
    applicationId: a.id,
    interviewId: interview.id,
    to: payload.to,
    subject: payload.subject,
    deadline: interview.deadline || '',
    status: mailResult.status,
    error: mailResult.error || '',
    kind: 'interview_invitation_trigger',
    triggeredBy: u.id,
  });

  await messagesRepository.create({
    recipientUserId: a.userId || null,
    recipientEmail: payload.to,
    senderId: u.id,
    senderName: u.name || 'HR Team',
    applicationId: a.id,
    interviewId: interview.id,
    trackingId: a.trackingId || '',
    type: 'interview_invitation',
    subject: `Interview Reminder & Timetable (${interview.mode})`,
    body: `Date: ${interview.date} at ${interview.time} · ${interview.mode === 'On-site' ? `Location: ${interview.location}` : `Link: ${interview.meetingLink}`}${interview.deadline ? ` · Response Deadline: ${interview.deadline}` : ''}${interview.notes ? ` · Message: ${interview.notes}` : ''}`,
    date: interview.date,
    time: interview.time,
    mode: interview.mode,
    meetingLink: interview.meetingLink,
    location: interview.location,
    deadline: interview.deadline || '',
    channel: mailResult.status === 'sent' ? 'portal_and_email' : 'portal',
  });

  const message = mailResult.status === 'sent'
    ? `Email sent immediately to ${payload.to} with timetable, message, and deadline (also posted to applicant portal).`
    : mailResult.status === 'failed'
    ? `Portal message sent, but SMTP email delivery to ${payload.to} failed (${mailResult.error || 'check SMTP settings'}).`
    : `Portal notification sent to ${a.personal?.name || 'applicant'}. Configure SMTP in Settings to dispatch emails automatically, or click Open in Email App.`;

  return NextResponse.json({
    emailStatus: mailResult.status,
    mailtoUrl: payload.mailtoUrl,
    smtpConfigured: mailResult.status !== 'portal_only',
    message,
  });
}

export async function DELETE(req) {
  const u = await actor();
  if (!u) return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Interview ID is required.' }, { status: 400 });
  await interviewsRepository.delete(id);
  return NextResponse.json({ success: true, message: 'Interview removed.' });
}
