import { NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { usersRepository } from '@/lib/repositories';
import { hashPassword } from '@/lib/auth/password';
import { cleanText } from '@/lib/security/sanitize';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const current = await requireRole(['hr']);
    const users = await usersRepository.getAll();
    const crew = users
      .filter((u) => u.role === 'hr')
      .map(({ passwordHash, ...safe }) => ({ ...safe, isCurrentUser: String(safe.id) === String(current.id) }));
    return NextResponse.json({ crew });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not load HR crew.' }, { status: error.status || 500 });
  }
}

export async function POST(request) {
  try {
    const current = await requireRole(['hr']);
    const body = await request.json().catch(() => ({}));
    const name = cleanText(body?.name, 100).trim();
    const email = cleanText(body?.email, 254).trim().toLowerCase();
    const password = String(body?.password || '');

    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Full name is required (at least 2 characters).' }, { status: 400 });
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const existing = await usersRepository.getByEmail(email);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const created = await usersRepository.create({
      name,
      email,
      passwordHash,
      role: 'hr',
      addedBy: current.id,
      preferences: { notifications: { inApp: true, email: true } },
    });

    const { passwordHash: _, ...safeMember } = created;
    return NextResponse.json({ member: safeMember, message: 'HR crew member added.' }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not add HR crew member.' }, { status: error.status || 500 });
  }
}

export async function DELETE(request) {
  try {
    const current = await requireRole(['hr']);
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Crew member ID is required.' }, { status: 400 });
    if (String(id) === String(current.id)) {
      return NextResponse.json({ error: 'You cannot delete your own active HR account.' }, { status: 400 });
    }
    const target = await usersRepository.getById(id);
    if (!target || target.role !== 'hr') {
      return NextResponse.json({ error: 'HR crew member not found.' }, { status: 404 });
    }
    await usersRepository.delete(id);
    return NextResponse.json({ success: true, message: 'HR crew member removed.' });
  } catch (error) {
    return NextResponse.json({ error: error.message || 'Could not remove HR crew member.' }, { status: error.status || 500 });
  }
}
