import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { getJwtSecretKey } from '@/lib/auth/secret';

const APPLICANT_COOKIE_NAME = 'cvscreen_applicant_session';
const HR_COOKIE_NAME = 'cvscreen_hr_session';

async function readCookieSession(request, cookieName, expectedRole) {
  const token = request.cookies.get(cookieName)?.value;
  if (!token) return null;
  try {
    const secretKey = getJwtSecretKey();
    const verified = await jwtVerify(token, secretKey);
    const payload = verified.payload;
    if (expectedRole && payload?.role !== expectedRole) return null;
    return payload;
  } catch {
    return null;
  }
}

function nextWithPortal(request, portal) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-cvscreen-portal', portal);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  // 1. Static assets pass straight through
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/static') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 2. API routes: attach portal header so server guards pick the exact portal cookie
  if (pathname.startsWith('/api')) {
    const portal = pathname.startsWith('/api/admin') ? 'hr' : 'applicant';
    return nextWithPortal(request, portal);
  }

  // 3a. Hide internal design-system demo page
  if (pathname === '/demo' || pathname.startsWith('/demo/')) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // 3b. Clean shortcut /hr -> HR Portal (uses HR session only)
  if (pathname === '/hr' || pathname === '/hr/') {
    const hrSession = await readCookieSession(request, HR_COOKIE_NAME, 'hr');
    return NextResponse.redirect(new URL(hrSession ? '/admin/dashboard' : '/admin/login', request.url));
  }

  // 3. HR portal protection (/admin/*) — completely independent from Applicant session
  if (pathname.startsWith('/admin')) {
    const hrSession = await readCookieSession(request, HR_COOKIE_NAME, 'hr');

    if (pathname === '/admin/login') {
      if (request.nextUrl.searchParams.get('expired') === '1') {
        const res = nextWithPortal(request, 'hr');
        res.cookies.delete(HR_COOKIE_NAME);
        return res;
      }
      if (hrSession) {
        return NextResponse.redirect(new URL('/admin/dashboard', request.url));
      }
      return nextWithPortal(request, 'hr');
    }

    if (!hrSession) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    return nextWithPortal(request, 'hr');
  }

  // 4. Applicant & Public portal — completely independent from HR session
  const applicantSession = await readCookieSession(request, APPLICANT_COOKIE_NAME, 'applicant');

  const applicantProtectedRoutes = ['/applications', '/profile', '/resume', '/settings', '/apply'];
  const isApplicantProtected = applicantProtectedRoutes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isApplicantProtected) {
    if (!applicantSession) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return nextWithPortal(request, 'applicant');
  }

  // 5. Applicant Auth routes (/login, /signup) - clear stale cookie if expired=1;
  // anyone already signed in is sent straight on instead of seeing the auth forms again.
  if (pathname === '/login' || pathname === '/signup') {
    if (request.nextUrl.searchParams.get('expired') === '1') {
      const res = nextWithPortal(request, 'applicant');
      res.cookies.delete(APPLICANT_COOKIE_NAME);
      return res;
    }
    if (applicantSession) {
      const requested = request.nextUrl.searchParams.get('redirect') || '';
      const isSafeRedirect =
        requested.startsWith('/') &&
        !requested.startsWith('//') &&
        !requested.startsWith('/login') &&
        !requested.startsWith('/signup') &&
        !requested.startsWith('/admin');
      return NextResponse.redirect(new URL(isSafeRedirect ? requested : '/applications', request.url));
    }
    return nextWithPortal(request, 'applicant');
  }

  return nextWithPortal(request, 'applicant');
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
