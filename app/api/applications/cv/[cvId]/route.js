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

    const format = new URL(request.url).searchParams.get('format');
    if (format === 'html') {
      // Readable, script-free document preview for both DOCX and PDF CVs.
      let bodyHtml = '';
      if (ext === '.docx') {
        const mammothModule = await import('mammoth');
        const mammoth = mammothModule.default || mammothModule;
        bodyHtml = (await mammoth.convertToHtml({ buffer: cvFile.bytes })).value;
      } else {
        const pdfModule = await import('pdf-parse/lib/pdf-parse.js');
        const pdfParse = pdfModule.default || pdfModule;
        const parsedPdf = await pdfParse(new Uint8Array(cvFile.bytes));
        const escaped = String(parsedPdf.text || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        bodyHtml = `<pre class="cv-text">${escaped}</pre>`;
      }
      const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  body { margin: 0; padding: 28px; font-family: "Segoe UI", Arial, sans-serif; font-size: 13px; line-height: 1.6; color: #1e293b; background: #fff; }
  h1 { font-size: 22px; margin: 0 0 10px; }
  h2 { font-size: 16px; margin: 18px 0 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
  h3 { font-size: 14px; margin: 14px 0 6px; }
  p { margin: 0 0 8px; }
  ul, ol { margin: 0 0 10px; padding-left: 22px; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0; }
  td, th { border: 1px solid #e2e8f0; padding: 4px 8px; text-align: left; vertical-align: top; }
  a { color: #1d4ed8; }
  img { max-width: 100%; height: auto; }
  .cv-text { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-family: inherit; font-size: 13px; line-height: 1.6; }
</style>
</head>
<body>${bodyHtml}</body>
</html>`;
      return new NextResponse(html, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
        },
      });
    }

    const contentType = ext === '.pdf'
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const disposition = new URL(request.url).searchParams.get('inline') === '1' ? 'inline' : 'attachment';
    const filename = path.basename(cvName || app?.cvName || cvFile.name || `resume${ext}`).replace(/["\r\n]/g, '_');

    const headers = {
      'Content-Type': contentType,
      'Content-Length': String(cvFile.bytes.length),
      'Content-Disposition': `${disposition}; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    };
    // Inline previews are rendered by the browser's built-in viewer, which a CSP would block.
    if (disposition !== 'inline') headers['Content-Security-Policy'] = "default-src 'none'; sandbox";

    return new NextResponse(cvFile.bytes, { headers });
  } catch (err) {
    console.error('CV download error:', err);
    return NextResponse.json({ error: 'Could not download CV.' }, { status: 500 });
  }
}
