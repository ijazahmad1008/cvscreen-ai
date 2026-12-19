import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cleanText } from '@/lib/security/sanitize';
import { validateCvFile } from '@/lib/security/fileValidation';
import { rateLimit } from '@/lib/security/rateLimit';

function buildMinimalZipWithEntries(entryNames) {
  // Build a minimal valid PKZIP local header + central directory containing the given entry names
  const parts = [Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00])];
  for (const name of entryNames) {
    const nameBuf = Buffer.from(name, 'utf8');
    const cd = Buffer.alloc(46 + nameBuf.length);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    nameBuf.copy(cd, 46);
    parts.push(cd);
  }
  return Buffer.concat(parts);
}

describe('Security & Validation Module', () => {
  it('cleanText strips script tags, control chars, normalizes unicode, and enforces maxLength', () => {
    assert.equal(cleanText('  Hello <script>alert(1)</script>World\u0000\u0007  '), 'Hello World');
    assert.equal(cleanText('1234567890', 5), '12345');
    assert.equal(cleanText(null), '');
    assert.equal(cleanText(12345), '');
    assert.equal(cleanText('ＡＢＣ', 10), 'ABC');
  });

  it('validateCvFile accepts real PDF signature including Test_Candidate_CV.pdf', () => {
    const samplePdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
    const res = validateCvFile({ name: 'resume.pdf', type: 'application/pdf', bytes: samplePdf, size: samplePdf.length });
    assert.equal(res.valid, true);
    assert.equal(res.ext, '.pdf');

    const testPdfPath = path.resolve(process.cwd(), '..', 'Test_Candidate_CV.pdf');
    if (fs.existsSync(testPdfPath)) {
      const realBytes = fs.readFileSync(testPdfPath);
      const realRes = validateCvFile({
        name: 'Test_Candidate_CV.pdf',
        type: 'application/pdf',
        bytes: realBytes,
        size: realBytes.length,
      });
      assert.equal(realRes.valid, true);
    }
  });

  it('validateCvFile accepts valid DOCX archive with Content_Types and word/document.xml', () => {
    const validDocx = buildMinimalZipWithEntries(['[Content_Types].xml', 'word/document.xml']);
    const res = validateCvFile({
      name: 'candidate_cv.docx',
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      bytes: validDocx,
      size: validDocx.length,
    });
    assert.equal(res.valid, true);
    assert.equal(res.ext, '.docx');
  });

  it('validateCvFile rejects fake PDFs, spoofed ZIPs, unsupported extensions, and oversize files', () => {
    const fakePdf = Buffer.from('NOT A REAL PDF FILE CONTENT');
    assert.equal(validateCvFile({ name: 'fake.pdf', type: 'application/pdf', bytes: fakePdf, size: fakePdf.length }).valid, false);

    const fakeDocx = buildMinimalZipWithEntries(['readme.txt']);
    assert.equal(validateCvFile({ name: 'fake.docx', type: 'application/octet-stream', bytes: fakeDocx, size: fakeDocx.length }).valid, false);

    const exe = Buffer.from('MZ1234567890');
    assert.equal(validateCvFile({ name: 'malware.exe', type: 'application/octet-stream', bytes: exe, size: exe.length }).valid, false);

    const tiny = Buffer.from('%PDF');
    assert.equal(validateCvFile({ name: 'tiny.pdf', type: 'application/pdf', bytes: tiny, size: tiny.length }).valid, false);

    const validHeader = Buffer.from('%PDF-1.4\n123456');
    assert.equal(validateCvFile({ name: 'huge.pdf', type: 'application/pdf', bytes: validHeader, size: 5 * 1024 * 1024 }).valid, false);

    // Photo files and renamed photos must give clear, easy-to-understand PDF/DOCX messages
    const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    const photoRes = validateCvFile({ name: 'selfie.jpg', type: 'image/jpeg', bytes: jpegBytes, size: jpegBytes.length });
    assert.equal(photoRes.valid, false);
    assert.match(photoRes.error, /photos|image/i);
    assert.match(photoRes.error, /PDF.*DOCX|PDF.*Word/i);

    const renamedPhotoRes = validateCvFile({ name: 'photo.pdf', type: 'application/pdf', bytes: jpegBytes, size: jpegBytes.length });
    assert.equal(renamedPhotoRes.valid, false);
    assert.match(renamedPhotoRes.error, /PDF.*DOCX|PDF.*Word/i);
  });

  it('rateLimit enforces per-client thresholds and isolates clients by IP/key', () => {
    const mkReq = (ip) => ({ headers: new Headers({ 'x-forwarded-for': ip }) });
    const key = `unit-test-${Date.now()}`;
    const r1 = rateLimit(mkReq('10.0.0.1'), key, { limit: 2, windowMs: 60_000 });
    const r2 = rateLimit(mkReq('10.0.0.1'), key, { limit: 2, windowMs: 60_000 });
    const r3 = rateLimit(mkReq('10.0.0.1'), key, { limit: 2, windowMs: 60_000 });
    const otherIp = rateLimit(mkReq('10.0.0.2'), key, { limit: 2, windowMs: 60_000 });

    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.ok(r3.retryAfter >= 1);
    assert.equal(otherIp.allowed, true);
  });
});
