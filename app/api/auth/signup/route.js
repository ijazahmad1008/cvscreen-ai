import { NextResponse } from 'next/server';
import { z } from 'zod';
import { usersRepository, applicantsRepository } from '@/lib/repositories';
import { hashPassword } from '@/lib/auth/password';
import { signSession, getSessionCookieOptions } from '@/lib/auth/session';
import { rateLimit } from '@/lib/security/rateLimit';
import { cleanText } from '@/lib/security/sanitize';

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).transform(v => cleanText(v, 100)),
  email: z.string().trim().email('Please enter a valid email address').max(254).transform(v => v.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().max(40).optional().default('').transform(v => cleanText(v, 40)),
  city: z.string().max(100).optional().default('').transform(v => cleanText(v, 100)),
});

export async function POST(request) {
  const throttle = rateLimit(request, 'signup', { limit: 30, windowMs: 60 * 60_000 });
  if (!throttle.allowed) return NextResponse.json({ error: 'Too many signup attempts. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(throttle.retryAfter) } });
  try {
    const body = await request.json();
    const result = signupSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: result.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, email, password, phone, city } = result.data;

    // Check existing email
    const existing = await usersRepository.getByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // New signups are strictly role 'applicant' (SPEC Section 6)
    const newUser = await usersRepository.create({
      name,
      email,
      passwordHash,
      role: 'applicant',
      phone,
      city,
      linkedin: '',
      github: '',
      education: null,
      defaultCvId: null,
    });

    await applicantsRepository.upsertFromUser(newUser);

    // Automatically sign session for immediate login
    const token = await signSession({
      sub: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });

    const cookieOptions = getSessionCookieOptions('applicant', request);
    response.cookies.set(cookieOptions.name, token, cookieOptions);

    return response;
  } catch (err) {
    console.error('Signup error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred during signup' },
      { status: 500 }
    );
  }
}
