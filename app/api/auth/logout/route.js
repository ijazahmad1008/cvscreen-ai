import { NextResponse } from 'next/server';
import { getSessionCookieOptions, LEGACY_COOKIE_NAME } from '@/lib/auth/session';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const referer = request.headers.get('referer') || '';
  const portal = body?.portal === 'hr' || body?.portal === 'admin'
    ? 'hr'
    : body?.portal === 'applicant'
      ? 'applicant'
      : referer.includes('/admin')
        ? 'hr'
        : 'applicant';

  const response = NextResponse.json({ success: true, message: 'Logged out successfully', portal });
  const cookieOptions = getSessionCookieOptions(portal);

  // Expire ONLY this portal's cookie (and clean up any legacy shared cookie)
  response.cookies.set(cookieOptions.name, '', {
    ...cookieOptions,
    maxAge: 0,
    expires: new Date(0),
  });
  response.cookies.set(LEGACY_COOKIE_NAME, '', {
    ...cookieOptions,
    name: LEGACY_COOKIE_NAME,
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
