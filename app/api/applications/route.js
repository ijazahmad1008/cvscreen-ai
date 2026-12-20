import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, positionsRepository, applicantsRepository } from '@/lib/repositories';
import { enqueueScreening } from '@/lib/services/screeningQueue';
import { getCvMetadata } from '@/lib/services/cvStorage';
import { rateLimit } from '@/lib/security/rateLimit';
import { cleanText } from '@/lib/security/sanitize';

export const runtime = 'nodejs';

function toApplicantView(app) {
  if (!app) return app;
  const {
    screeningScore,
    screeningProvider,
    screeningError,
    screeningStartedAt,
    screeningCompletedAt,
    flags,
    rejectionReason,
    ...safeApp
  } = app;
  return safeApp;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant portal access required.' }, { status: 403 });
    const applications = await applicationsRepository.getByUserId(user.id);
    return NextResponse.json({
      applications: applications
        .sort((a,b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
        .map(toApplicantView),
    });
  } catch {
    return NextResponse.json({ error: 'Could not load applications.' }, { status: 500 });
  }
}

const safeLink = (value, max = 300) => {
  const text = cleanText(typeof value === 'string' ? value : '', max);
  return /^\s*(javascript|data|vbscript):/i.test(text) ? '' : text;
};

export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant portal access required.' }, { status: 403 });
    const body = await request.json();
    const { positionId, applicationId, data, action } = body || {};
    if (!positionId || !data || !['draft','submit'].includes(action)) {
      return NextResponse.json({ error: 'Application data is incomplete.' }, { status: 400 });
    }
    // Drafts are cheap and frequent; only final submissions get the strict limit.
    const throttle = action === 'submit'
      ? rateLimit(request, 'application-submit', { limit: 6, windowMs: 60 * 60_000 })
      : rateLimit(request, 'application-draft', { limit: 60, windowMs: 60 * 60_000 });
    if (!throttle.allowed) return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(throttle.retryAfter) } });
    const position = await positionsRepository.getById(positionId);
    if (!position || !['open','active'].includes(String(position.status).toLowerCase())) {
      return NextResponse.json({ error: 'This internship is not accepting applications.' }, { status: 400 });
    }
    let application = applicationId ? await applicationsRepository.getById(applicationId) : null;
    if (application && String(application.userId) !== String(user.id)) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }
    if (application && application.status !== 'draft') {
      return NextResponse.json({ error: 'This application has already been submitted.' }, { status: 409 });
    }
    const existingSubmitted = await applicationsRepository.findByUserAndPosition(user.id, positionId);
    if (existingSubmitted && existingSubmitted.status !== 'draft' && existingSubmitted.id !== applicationId) {
      return NextResponse.json({ error: 'You have already submitted an application for this position.' }, { status: 409 });
    }
    const cgpaType = ['CGPA', 'Percentage'].includes(data.education?.cgpaType) ? data.education.cgpaType : 'CGPA';
    const cleanData = {
      personal: {
        name: cleanText(data.personal?.name, 100),
        email: cleanText(data.personal?.email, 254).toLowerCase(),
        phone: cleanText(data.personal?.phone, 40),
        location: cleanText(data.personal?.location, 160),
        linkedin: safeLink(data.personal?.linkedin),
        github: safeLink(data.personal?.github),
      },
      education: {
        degree: cleanText(data.education?.degree, 120),
        university: cleanText(data.education?.university, 160),
        graduationYear: cleanText(String(data.education?.graduationYear || ''), 8),
        cgpa: cleanText(String(data.education?.cgpa ?? ''), 10),
        cgpaType,
        coursework: cleanText(data.education?.coursework, 1000),
      },
      experience: Array.isArray(data.experience) ? data.experience.slice(0, 30).map((item) => ({
        organization: cleanText(item?.organization, 120),
        role: cleanText(item?.role, 120),
        duration: cleanText(item?.duration, 60),
        description: cleanText(item?.description, 1500),
      })) : [],
      projects: Array.isArray(data.projects) ? data.projects.slice(0, 30).map((item) => ({
        name: cleanText(item?.name, 120),
        description: cleanText(item?.description, 1500),
        link: safeLink(item?.link),
      })) : [],
      certifications: Array.isArray(data.certifications) ? data.certifications.slice(0, 50).map(item => cleanText(typeof item === 'string' ? item : item?.name, 160)).filter(Boolean) : [],
      noExperience: data.noExperience === true,
      skills: Array.isArray(data.skills) ? data.skills.slice(0, 100).map(skill => cleanText(String(skill), 80)).filter(Boolean) : [],
      coverNote: cleanText(data.coverNote, 500),
      cvId: typeof data.cvId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.cvId) ? data.cvId : null,
      cvName: cleanText(String(data.cvName || '').replace(/[^a-zA-Z0-9._-]/g, '_'), 180),
      positionId, userId: user.id, source: 'form',
    };
    if (action === 'submit') {
      const p = cleanData.personal;
      const e = cleanData.education;
      const missing = [];
      if (!p.name?.trim()) missing.push('Full name');
      if (!p.email?.trim()) missing.push('Email address');
      if (!p.phone?.trim()) missing.push('Phone number');
      if (!p.location?.trim()) missing.push('City / location');
      if (!cleanData.cvId) missing.push('CV / Resume');
      if (!e.degree?.trim()) missing.push('Degree / program');
      if (!e.university?.trim()) missing.push('University / institute');
      if (!e.graduationYear) missing.push('Graduation year');
      if (!cleanData.skills.length) missing.push('At least one skill');
      if (body.confirmed !== true) missing.push('Confirmation');
      if (missing.length) {
        return NextResponse.json({ error: `Please complete before submitting: ${missing.join(', ')}.` }, { status: 400 });
      }
      const cvMetadata = await getCvMetadata(cleanData.cvId);
      if (!cvMetadata) return NextResponse.json({ error: 'Please upload your CV again before submitting.' }, { status: 400 });
      if (String(cvMetadata.userId) !== String(user.id)) return NextResponse.json({ error: 'The uploaded CV does not belong to your account.' }, { status: 403 });
      cleanData.status = 'submitted';
      cleanData.submittedAt = new Date().toISOString();
    } else {
      cleanData.status = 'draft';
    }
    if (application) {
      application = await applicationsRepository.update(application.id, cleanData);
    } else {
      application = await applicationsRepository.create(cleanData);
    }
    try {
      await applicantsRepository.upsertFromUser(user, {
        ...cleanData.personal,
        education: cleanData.education,
        skills: cleanData.skills,
        cvId: cleanData.cvId,
        cvName: cleanData.cvName,
      });
    } catch (syncErr) {
      console.error('Applicant profile sync warning:', syncErr.message);
    }
    if (action === 'submit' && application.cvId) {
      // Await screening so serverless deployments (e.g. Vercel) never cut off screening early.
      try {
        await enqueueScreening(application.id, { requestedBy: 'application-submit' });
      } catch (error) {
        console.error('Initial screening error:', error.message);
      }
    }
    return NextResponse.json({ application: toApplicantView(application) }, { status: 200 });
  } catch (err) {
    console.error('Application save error:', err);
    return NextResponse.json({ error: 'Could not save the application. Please try again.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant portal access required.' }, { status: 403 });

    const applicationId = new URL(request.url).searchParams.get('applicationId') || '';
    if (!applicationId) return NextResponse.json({ error: 'Application reference is required.' }, { status: 400 });

    const application = await applicationsRepository.getById(applicationId);
    if (!application) return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    if (String(application.userId) !== String(user.id)) {
      return NextResponse.json({ error: 'You can only discard your own applications.' }, { status: 403 });
    }
    if (application.status !== 'draft') {
      return NextResponse.json({ error: 'Only incomplete draft applications can be discarded.' }, { status: 400 });
    }

    await applicationsRepository.delete(applicationId);
    return NextResponse.json({ success: true, message: 'Draft application discarded.' });
  } catch (err) {
    console.error('Application discard error:', err);
    return NextResponse.json({ error: 'Could not discard the application. Please try again.' }, { status: 500 });
  }
}
