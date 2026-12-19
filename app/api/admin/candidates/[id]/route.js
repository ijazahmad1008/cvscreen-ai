import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import {
  applicationsRepository,
  positionsRepository,
  screeningsRepository,
  extractionsRepository,
  statusEventsRepository,
  notesRepository,
  interviewsRepository,
  messagesRepository,
  jobsRepository,
} from '@/lib/repositories';
import { enqueueScreening } from '@/lib/services/screeningQueue';
import { deleteCv } from '@/lib/services/cvStorage';

export const runtime = 'nodejs';
const validStatuses = ['submitted', 'ai_screening', 'in_review', 'shortlisted', 'interview', 'selected', 'rejected'];
async function actor() {
  const u = await getCurrentUser();
  return u && u.role === 'hr' ? u : null;
}

export async function GET(_, { params }) {
  params = await params;
  const u = await actor();
  if (!u) return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const a = await applicationsRepository.getById(params.id);
  if (!a) return NextResponse.json({ error: 'Candidate not found.' }, { status: 404 });
  const [p, s, e, n, events] = await Promise.all([
    positionsRepository.getById(a.positionId),
    screeningsRepository.getByApplicationId(a.id),
    extractionsRepository.getByApplicationId(a.id),
    notesRepository.getByApplicationId(a.id),
    statusEventsRepository.getByApplicationId(a.id),
  ]);
  return NextResponse.json({ candidate: a, position: p, screenings: s ? [s] : [], extraction: e, notes: n, events });
}

export async function PATCH(req, { params }) {
  params = await params;
  const u = await actor();
  if (!u) return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const a = await applicationsRepository.getById(params.id);
  if (!a) return NextResponse.json({ error: 'Candidate not found.' }, { status: 404 });
  try {
    if (b.action === 'status') {
      const to = String(b.status || '');
      if (!validStatuses.includes(to)) return NextResponse.json({ error: `Invalid status: ${to}.` }, { status: 400 });
      if (to === 'rejected' && !b.reason) return NextResponse.json({ error: 'Select a rejection reason.' }, { status: 400 });
      await applicationsRepository.update(a.id, { status: to, rejectionReason: to === 'rejected' ? b.reason : null });
      await statusEventsRepository.logEvent({ applicationId: a.id, from: a.status, to, by: u.id, reason: to === 'rejected' ? b.reason : '', note: b.note || '' });
      await messagesRepository.create({
        recipientUserId: a.userId || null,
        recipientEmail: a.personal?.email || '',
        senderId: u.id,
        senderName: u.name || 'HR Team',
        applicationId: a.id,
        trackingId: a.trackingId || '',
        type: 'status_update',
        subject: `Application status updated: ${to.replaceAll('_', ' ')}`,
        body: `Your application status has been updated from ${a.status || 'submitted'} to ${to.replaceAll('_', ' ')}.${b.note ? ` Message: ${b.note}` : ''}`,
        channel: 'portal',
      });
      return NextResponse.json({ message: 'Status updated.' });
    }
    if (b.action === 'note') {
      if (!String(b.content || '').trim()) return NextResponse.json({ error: 'Note cannot be empty.' }, { status: 400 });
      const note = await notesRepository.create({ applicationId: a.id, authorId: u.id, authorName: u.name || u.email, content: String(b.content).trim() });
      return NextResponse.json({ note });
    }
    if (b.action === 'rescreen') {
      const result = await enqueueScreening(a.id, { requestedBy: u.id });
      return NextResponse.json({ result, message: 'Candidate re-screened.' });
    }
    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Could not update candidate.' }, { status: 400 });
  }
}

export async function DELETE(_, { params }) {
  params = await params;
  const u = await actor();
  if (!u) return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const a = await applicationsRepository.getById(params.id);
  if (!a) return NextResponse.json({ error: 'Candidate not found.' }, { status: 404 });
  try {
    await applicationsRepository.delete(a.id);
    const idStr = String(a.id);
    const [screenings, extractions, notes, interviews, messages, events, jobs] = await Promise.all([
      screeningsRepository.getAll(),
      extractionsRepository.getAll(),
      notesRepository.getByApplicationId(a.id),
      interviewsRepository.getAll(),
      messagesRepository.getAll(),
      statusEventsRepository.getAll(),
      jobsRepository.getAll(),
    ]);
    await Promise.all([
      screeningsRepository.saveAll(screenings.filter((x) => String(x.applicationId) !== idStr)),
      extractionsRepository.saveAll(extractions.filter((x) => String(x.applicationId) !== idStr)),
      ...notes.map((n) => notesRepository.delete(n.id)),
      interviewsRepository.saveAll(interviews.filter((x) => String(x.applicationId) !== idStr)),
      messagesRepository.saveAll(messages.filter((x) => String(x.applicationId) !== idStr)),
      statusEventsRepository.saveAll(events.filter((x) => String(x.applicationId) !== idStr)),
      jobsRepository.saveAll(jobs.filter((x) => String(x.applicationId) !== idStr)),
    ]);
    if (a.cvId) {
      await deleteCv(a.cvId);
    }
    return NextResponse.json({ success: true, message: 'Application deleted.' });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Could not delete candidate.' }, { status: 500 });
  }
}
