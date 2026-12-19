import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { getJwtSecretKey } from './secret';

export const APPLICANT_COOKIE_NAME = 'cvscreen_applicant_session';
export const HR_COOKIE_NAME = 'cvscreen_hr_session';
export const LEGACY_COOKIE_NAME = 'cvscreen_session';

export function normalizePortal(portal) {
  return portal === 'hr' || portal === 'admin' ? 'hr' : 'applicant';
}

export function getCookieName(portal = 'applicant') {
  return normalizePortal(portal) === 'hr' ? HR_COOKIE_NAME : APPLICANT_COOKIE_NAME;
}

export async function signSession(payload, expiresIn = '7d') {
  const secretKey = getJwtSecretKey();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey);
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const secretKey = getJwtSecretKey();
    const { payload } = await jwtVerify(token, secretKey);
    return payload;
  } catch (err) {
    return null;
  }
}

export function getSessionCookieOptions(portal = 'applicant', request = null) {
  const forwardedProto = request?.headers?.get?.('x-forwarded-proto');
  const urlIsHttps = String(request?.url || '').trim().toLowerCase().startsWith('https://');
  const envIsHttps = String(process.env.APP_URL || '').trim().toLowerCase().startsWith('https://');
  const isHttps = forwardedProto
    ? forwardedProto.split(',')[0].trim().toLowerCase() === 'https'
    : request
    ? urlIsHttps
    : envIsHttps;
  return {
    name: getCookieName(portal),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
  };
}

export async function getSession(portal) {
  try {
    let resolvedPortal = portal ? normalizePortal(portal) : null;
    if (!resolvedPortal) {
      const hdrs = await headers();
      const headerPortal = hdrs.get('x-cvscreen-portal');
      resolvedPortal = headerPortal === 'hr' ? 'hr' : 'applicant';
    }
    const cookieStore = await cookies();
    const cookieName = getCookieName(resolvedPortal);
    const token = cookieStore.get(cookieName)?.value;
    if (!token) return null;
    const payload = await verifySession(token);
    if (!payload) return null;
    if (resolvedPortal === 'hr' && payload.role !== 'hr') return null;
    if (resolvedPortal === 'applicant' && payload.role !== 'applicant') return null;
    return payload;
  } catch (err) {
    return null;
  }
}

export const SESSION_KEY = APPLICANT_COOKIE_NAME;
