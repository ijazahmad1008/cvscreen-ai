import { NextResponse } from 'next/server';
import { z } from 'zod';
import { usersRepository } from '@/lib/repositories';
import { verifyPassword } from '@/lib/auth/password';
import { signSession, getSessionCookieOptions } from '@/lib/auth/session';
import { rateLimit } from '@/lib/security/rateLimit';

// Store the outcome only. An audit outage must not prevent a valid login.
async function recordLogin(userId, portal, success) {
  if (process.env.DATA_DRIVER?.trim().toLowerCase() !== 'supabase') return;
  try {
    const url = process.env.SUPABASE_URL.trim().replace(/\/+$/, '');
    const key = process.env.SUPABASE_SECRET_KEY.trim();
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) return;
    const headers = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
    if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
    const result = await fetch(url + '/rest/v1/cvscreen_logins', {
      method: 'POST', cache: 'no-store', redirect: 'error', headers,
      signal: AbortSignal.timeout(2000),
      body: JSON.stringify({ user_id: userId, portal, success }),
    });
    if (!result.ok) console.warn('Login audit unavailable', result.status);
  } catch {
    console.warn('Login audit unavailable');
  }
}

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(254).transform(v => v.toLowerCase()),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  portal: z.enum(['applicant', 'admin']).optional().default('applicant'),
});

export async function POST(request) {
  const throttle = rateLimit(request, 'login', { limit: 30, windowMs: 15 * 60_000 });
  if (!throttle.allowed) return NextResponse.json({ error: 'Too many login attempts. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(throttle.retryAfter) } });
  try {
    const body = await request.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: result.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { email, password, portal } = result.data;
    const user = await usersRepository.getByEmail(email);

    if (!user) {
      await recordLogin(null, portal, false);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      await recordLogin(user.id, portal, false);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Role check depending on portal
    if (portal === 'admin' && user.role !== 'hr') {
      await recordLogin(user.id, portal, false);
      return NextResponse.json(
        { error: 'Access denied: HR account required for this portal' },
        { status: 403 }
      );
    }

    if (portal === 'applicant' && user.role !== 'applicant') {
      await recordLogin(user.id, portal, false);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Sign session
    const token = await signSession({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    const cookieOptions = getSessionCookieOptions(portal === 'admin' ? 'hr' : 'applicant', request);
    response.cookies.set(cookieOptions.name, token, cookieOptions);

    await recordLogin(user.id, portal, true);
    return response;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred during login' },
      { status: 500 }
    );
  }
}
