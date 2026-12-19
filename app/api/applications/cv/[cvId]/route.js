import { NextResponse } from 'next/server';
import path from 'path';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository } from '@/lib/repositories';
import { getCvFile, getCvMetadata } from '@/lib/services/cvStorage';

export const runtime = 'nodejs';

export async function GET(request, { params }) {
  params = await params;
  try {
    const [hrUser, applicantUser] = await Promise.all([
      getCurrentUser('hr'),
      getCurrentUser('applicant'),
    ]);
    if (!hrUser && !applicantUser) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(params.cvId || '')) {
      return NextResponse.json({ error: 'CV not found.' }, { status: 404 });
    }

    let app = null;
    let cvName = '';
    if (hrUser) {
      const allApps = await applicationsRepository.getAll();
      app = allApps.find((a) => a.cvId === params.cvId);
      cvName = app?.cvName || '';
    }
    if (!app && !cvName && applicantUser) {
      const apps = await applicationsRepository.getByUserId(applicantUser.id);
      app = apps.find((a) => a.cvId === params.cvId);
      cvName = app?.cvName || '';
      if (!app && String(applicantUser.defaultCvId || '') === String(params.cvId)) {
        const metadata = await getCvMetadata(params.cvId);
        if (metadata && String(metadata.userId) === String(applicantUser.id)) {
          cvName = applicantUser.defaultCvName || metadata.cvName || '';
        }
      }
    }
    if (!app && !cvName) return NextResponse.json({ error: 'CV not found.' }, { status: 404 });

    const cvFile = await getCvFile(params.cvId);
    if (!cvFile) return NextResponse.json({ error: 'CV file is no longer available.' }, { status: 404 });

    const ext = cvFile.ext || path.extname(cvName || app?.cvName || '').toLowerCase();
    if (!['.pdf', '.docx'].includes(ext)) {
      return NextResponse.json({ error: 'Unsupported CV format.' }, { status: 400 });
    }
    const contentType = ext === '.pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const disposition = new URL(request.url).searchParams.get('inline') === '1' ? 'inline' : 'attachment';
    const filename = path.basename(cvName || app?.cvName || cvFile.name || `resume${ext}`).replace(/["\r\n]/g, '_');

    return new NextResponse(cvFile.bytes, {
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(cvFile.bytes.length),
        'Content-Disposition': `${disposition}; filename="${filename}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch (err) {
    console.error('CV download error:', err);
    return NextResponse.json({ error: 'Could not download CV.' }, { status: 500 });
  }
}
