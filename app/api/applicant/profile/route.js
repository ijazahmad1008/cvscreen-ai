import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { usersRepository, applicantsRepository } from '@/lib/repositories';
import { cleanText } from '@/lib/security/sanitize';
import { getCvMetadata } from '@/lib/services/cvStorage';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant access required.' }, { status: 403 });
    return NextResponse.json({ profile: {
      name: user.name || '', email: user.email || '', phone: user.phone || '', city: user.city || '',
      linkedin: user.linkedin || '', github: user.github || '', education: user.education || {},
      defaultCvId: user.defaultCvId || '', defaultCvName: user.defaultCvName || ''
    }});
  } catch { return NextResponse.json({ error: 'Could not load profile.' }, { status: 500 }); }
}

export async function PATCH(request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant access required.' }, { status: 403 });
    const body = await request.json();
    const name = cleanText(body?.name ?? user.name, 100);
    const email = cleanText(body?.email ?? user.email, 254).toLowerCase();
    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid name and email address.' }, { status: 400 });
    }
    const existingEmailUser = await usersRepository.getByEmail(email);
    if (existingEmailUser && String(existingEmailUser.id) !== String(user.id)) return NextResponse.json({ error: 'That email address is already in use.' }, { status: 409 });
    const education = body.education && typeof body.education === 'object' ? {
      degree: cleanText(body.education.degree, 120), university: cleanText(body.education.university, 160),
      year: cleanText(String(body.education.year || ''), 8), cgpa: cleanText(String(body.education.cgpa || ''), 12)
    } : (user.education || {});
    const updates = {
      name, email, phone: cleanText(body.phone ?? user.phone, 40), city: cleanText(body.city ?? user.city, 120),
      linkedin: cleanText(body.linkedin ?? user.linkedin, 240), github: cleanText(body.github ?? user.github, 240), education
    };
    if (body.defaultCvId !== undefined) {
      const cvId = String(body.defaultCvId || '');
      if (cvId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cvId)) {
        return NextResponse.json({ error: 'Invalid CV reference.' }, { status: 400 });
      }
      if (cvId) {
        const metadata = await getCvMetadata(cvId);
        if (!metadata) return NextResponse.json({ error: 'Please upload the CV again.' }, { status: 400 });
        if (String(metadata.userId) !== String(user.id)) return NextResponse.json({ error: 'That CV does not belong to your account.' }, { status: 403 });
      }
      updates.defaultCvId = cvId || null;
      updates.defaultCvName = cleanText(body.defaultCvName, 180);
    }
    const updated = await usersRepository.update(user.id, updates);
    await applicantsRepository.upsertFromUser(updated || { ...user, ...updates });
    return NextResponse.json({ success: true, profile: { ...updates, email: updated.email } });
  } catch (error) {
    if (error.code === 'ENOENT') return NextResponse.json({ error: 'Please upload the CV again.' }, { status: 400 });
    if (error.code === 'EEXIST') return NextResponse.json({ error: 'Email address is already in use.' }, { status: 409 });
    return NextResponse.json({ error: 'Could not save profile.' }, { status: 500 });
  }
}
