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
      skills: Array.isArray(user.skills) ? user.skills : [],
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
    const skills = Array.isArray(body.skills)
      ? [...new Set(body.skills.map((s) => cleanText(String(s), 80)).filter(Boolean))].slice(0, 100)
      : (Array.isArray(user.skills) ? user.skills : []);
    const phone = cleanText(body.phone ?? user.phone, 40);
    const city = cleanText(body.city ?? user.city, 120);

    // CV-only updates (uploading/replacing the resume) are allowed at any time.
    // A full profile save is rejected until every necessary field is filled in.
    const bodyKeys = Object.keys(body || {});
    const isCvOnlyUpdate = bodyKeys.length > 0 && bodyKeys.every((k) => k === 'defaultCvId' || k === 'defaultCvName');
    if (!isCvOnlyUpdate) {
      const missing = [];
      if (!name) missing.push('full name');
      if (!email) missing.push('email address');
      if (!phone) missing.push('phone number');
      if (!city) missing.push('city / location');
      if (!education.degree) missing.push('degree / program');
      if (!education.university) missing.push('university / institute');
      if (!education.year) missing.push('graduation year');
      if (!skills.length) missing.push('at least one skill');
      if (missing.length) {
        return NextResponse.json(
          { error: `Please complete the required profile fields: ${missing.join(', ')}.` },
          { status: 400 }
        );
      }
    }

    const updates = {
      name, email, phone, city,
      linkedin: cleanText(body.linkedin ?? user.linkedin, 240), github: cleanText(body.github ?? user.github, 240), education,
      skills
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
    await applicantsRepository.upsertFromUser(updated || { ...user, ...updates }, { skills });
    return NextResponse.json({ success: true, profile: { ...updates, email: updated.email } });
  } catch (error) {
    if (error.code === 'ENOENT') return NextResponse.json({ error: 'Please upload the CV again.' }, { status: 400 });
    if (error.code === 'EEXIST') return NextResponse.json({ error: 'Email address is already in use.' }, { status: 409 });
    return NextResponse.json({ error: 'Could not save profile.' }, { status: 500 });
  }
}
