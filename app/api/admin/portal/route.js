import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { portalRepository } from '@/lib/repositories';
import { cleanText } from '@/lib/security/sanitize';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireRole(['hr']);
    const portal = await portalRepository.get();
    return NextResponse.json({ portal });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not load portal content.' }, { status: error.status || 500 });
  }
}

export async function PUT(request) {
  try {
    await requireRole(['hr']);
    const body = await request.json().catch(() => ({}));
    const announcements = (Array.isArray(body?.announcements) ? body.announcements : [])
      .slice(0, 20)
      .map((item, idx) => ({
        id: cleanText(item?.id || `ann_${Date.now()}_${idx}`, 60),
        title: cleanText(item?.title, 140),
        date: cleanText(item?.date, 60),
        tag: cleanText(item?.tag || 'Notice', 40),
        detail: cleanText(item?.detail, 600),
      }))
      .filter((item) => item.title);

    const upcomingActivities = (Array.isArray(body?.upcomingActivities) ? body.upcomingActivities : [])
      .slice(0, 20)
      .map((item, idx) => ({
        id: cleanText(item?.id || `act_${Date.now()}_${idx}`, 60),
        title: cleanText(item?.title, 140),
        date: cleanText(item?.date, 60),
        time: cleanText(item?.time, 60),
        mode: cleanText(item?.mode, 60),
      }))
      .filter((item) => item.title);

    const portal = await portalRepository.save({ announcements, upcomingActivities });
    return NextResponse.json({ portal, message: 'Portal announcements and activities saved.' });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not save portal content.' }, { status: error.status || 500 });
  }
}
