import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { usersRepository } from '@/lib/repositories';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant access required.' }, { status: 403 });
  return NextResponse.json({ settings: {
    emailNotifications: user.preferences?.emailNotifications !== false,
    applicationUpdates: user.preferences?.applicationUpdates !== false,
    profileVisibility: user.preferences?.profileVisibility === true,
    theme: user.preferences?.theme || 'system'
  }});
}

export async function PATCH(request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant access required.' }, { status: 403 });
    const body = await request.json();
    if (typeof body.emailNotifications !== 'boolean' || typeof body.applicationUpdates !== 'boolean' || typeof body.profileVisibility !== 'boolean' || !['system','light','dark'].includes(body.theme)) {
      return NextResponse.json({ error: 'Invalid settings.' }, { status: 400 });
    }
    const preferences = { ...(user.preferences || {}), emailNotifications: body.emailNotifications, applicationUpdates: body.applicationUpdates, profileVisibility: body.profileVisibility, theme: body.theme };
    await usersRepository.update(user.id, { preferences });
    return NextResponse.json({ success: true, settings: preferences });
  } catch { return NextResponse.json({ error: 'Could not save settings.' }, { status: 500 }); }
}
