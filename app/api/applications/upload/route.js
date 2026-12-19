import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getCurrentUser } from '@/lib/auth/guards';
import { validateCvFile } from '@/lib/security/fileValidation';
import { rateLimit } from '@/lib/security/rateLimit';
import { saveCv } from '@/lib/services/cvStorage';
import { extractTextFromBuffer } from '@/lib/services/cvParser';
import { validateCvDocumentContent } from '@/lib/services/cvValidator';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const throttle = rateLimit(request, 'cv-upload', { limit: 8, windowMs: 60_000 });
    if (!throttle.allowed) return NextResponse.json({ error: 'Too many uploads. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(throttle.retryAfter) } });
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
    if (user.role !== 'applicant') return NextResponse.json({ error: 'Applicant portal access required.' }, { status: 403 });
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') return NextResponse.json({ error: 'Please select a CV file in PDF (.pdf) or Word (.docx) format.' }, { status: 400 });
    if (file.size < 8 || file.size > 4 * 1024 * 1024) return NextResponse.json({ error: 'This file is too large or empty. Please upload a PDF (.pdf) or Word (.docx) CV smaller than 4 MB.' }, { status: 400 });
    const name = String(file.name || 'resume').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
    const bytes = Buffer.from(await file.arrayBuffer());
    const validation = validateCvFile({ name, type: file.type, bytes, size: file.size });
    if (!validation.valid) return NextResponse.json({ error: validation.error }, { status: 400 });
    const ext = validation.ext;

    // Extract text immediately and verify that the document is a genuine CV/Resume
    let extractedText = '';
    try {
      extractedText = await extractTextFromBuffer(bytes, ext);
    } catch (parseErr) {
      console.error('CV readability check failed:', parseErr.message);
      return NextResponse.json(
        { error: 'Could not read text from this file. Please upload a valid, non-corrupted PDF or DOCX CV/Resume.' },
        { status: 422 }
      );
    }

    const authenticity = validateCvDocumentContent(extractedText);
    if (!authenticity.isValidCv) {
      return NextResponse.json(
        { error: authenticity.error, reason: authenticity.reason },
        { status: 422 }
      );
    }

    const id = randomUUID();
    await saveCv({ cvId: id, ext, name, bytes, userId: user.id });
    return NextResponse.json({ cvId: id, cvName: name, message: 'Authentic CV verified and uploaded successfully.' });
  } catch (err) {
    console.error('CV upload error:', err);
    return NextResponse.json({ error: 'Upload failed. Please try again.' }, { status: 500 });
  }
}
