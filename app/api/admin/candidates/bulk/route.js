import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import {
  applicationsRepository,
  screeningsRepository,
  extractionsRepository,
  statusEventsRepository,
  interviewsRepository,
  messagesRepository,
  jobsRepository,
} from '@/lib/repositories';
import { deleteCv } from '@/lib/services/cvStorage';

export const runtime = 'nodejs';

export async function POST(req) {
  const u = await getCurrentUser();
  if (!u || u.role !== 'hr') return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const ids = [...new Set((b.ids || []).map(String))];
  if (!ids.length) return NextResponse.json({ error: 'Select at least one candidate.' }, { status: 400 });

  if (b.action === 'export') {
    const apps = await Promise.all(ids.map((id) => applicationsRepository.getById(id)));
    return NextResponse.json({ rows: apps.filter(Boolean) });
  }

  if (b.action === 'delete') {
    try {
      const idSet = new Set(ids);
      const apps = await applicationsRepository.getAll();
      const toDelete = apps.filter((a) => idSet.has(String(a.id)));
      await applicationsRepository.saveAll(apps.filter((a) => !idSet.has(String(a.id))));
      const [screenings, extractions, interviews, messages, events, jobs] = await Promise.all([
        screeningsRepository.getAll(),
        extractionsRepository.getAll(),
        interviewsRepository.getAll(),
        messagesRepository.getAll(),
        statusEventsRepository.getAll(),
        jobsRepository.getAll(),
      ]);
      await Promise.all([
        screeningsRepository.saveAll(screenings.filter((x) => !idSet.has(String(x.applicationId)))),
        extractionsRepository.saveAll(extractions.filter((x) => !idSet.has(String(x.applicationId)))),
        interviewsRepository.saveAll(interviews.filter((x) => !idSet.has(String(x.applicationId)))),
        messagesRepository.saveAll(messages.filter((x) => !idSet.has(String(x.applicationId)))),
        statusEventsRepository.saveAll(events.filter((x) => !idSet.has(String(x.applicationId)))),
        jobsRepository.saveAll(jobs.filter((x) => !idSet.has(String(x.applicationId)))),
      ]);
      for (const a of toDelete) {
        if (!a.cvId) continue;
        await deleteCv(a.cvId);
      }
      return NextResponse.json({ deleted: toDelete.length });
    } catch (err) {
      console.error('Bulk delete error:', err);
      return NextResponse.json({ error: err.message || 'Could not delete selected candidates.' }, { status: 500 });
    }
  }

  if (!['shortlist', 'reject'].includes(b.action)) {
    return NextResponse.json({ error: 'Invalid bulk action.' }, { status: 400 });
  }
  if (b.action === 'reject' && !String(b.reason || '').trim()) {
    return NextResponse.json({ error: 'A rejection reason is required.' }, { status: 400 });
  }

  const results = [];
  for (const id of ids) {
    const a = await applicationsRepository.getById(id);
    if (!a) continue;
    const to = b.action === 'shortlist' ? 'shortlisted' : 'rejected';
    await applicationsRepository.update(id, { status: to, rejectionReason: to === 'rejected' ? b.reason : null });
    await statusEventsRepository.logEvent({ applicationId: id, from: a.status, to, by: u.id, reason: to === 'rejected' ? b.reason : '' });
    await messagesRepository.create({
      recipientUserId: a.userId || null,
      recipientEmail: a.personal?.email || '',
      senderId: u.id,
      senderName: u.name || 'HR Team',
      applicationId: id,
      trackingId: a.trackingId || '',
      type: 'status_update',
      subject: `Application status updated: ${to}`,
      body: `Your application status has been updated to ${to}.`,
      channel: 'portal',
    });
    results.push(id);
  }
  return NextResponse.json({ updated: results.length, skipped: ids.length - results.length });
}
