import path from 'path';

function hasZipEntry(buffer, entryName) {
  // Inspect the ZIP central directory; DOCX must contain both package and Word document parts.
  const name = Buffer.from(entryName, 'utf8');
  for (let i = 0; i <= buffer.length - name.length - 46; i++) {
    if (buffer.readUInt32LE(i) === 0x02014b50) {
      const nameLength = buffer.readUInt16LE(i + 28);
      const extraLength = buffer.readUInt16LE(i + 30);
      const commentLength = buffer.readUInt16LE(i + 32);
      const candidate = buffer.subarray(i + 46, i + 46 + nameLength);
      if (candidate.equals(name)) return true;
      i += 45 + nameLength + extraLength + commentLength;
    }
  }
  return false;
}

export function validateCvFile({ name, type, bytes, size }) {
  const ext = path.extname(String(name || '')).toLowerCase();
  const isImage =
    String(type || '').toLowerCase().startsWith('image/') ||
    ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.heic', '.heif', '.svg'].includes(ext);
  if (isImage) {
    return { valid: false, error: 'Photos and image files are not accepted. Please upload your CV as a PDF (.pdf) or Word (.docx) document.' };
  }
  if (!['.pdf', '.docx'].includes(ext)) {
    return { valid: false, error: 'Unsupported file format. Please upload your CV as a PDF (.pdf) or Word (.docx) document.' };
  }
  if (!Number.isFinite(size) || size < 8 || size > 4 * 1024 * 1024 || !Buffer.isBuffer(bytes)) {
    return { valid: false, error: 'File must be a valid PDF or DOCX CV smaller than 4 MB.' };
  }
  if (ext === '.pdf') {
    if (bytes.subarray(0, 5).toString('ascii') !== '%PDF-' || (type && !['application/pdf', 'application/octet-stream'].includes(type))) {
      return { valid: false, error: 'Invalid PDF file. Photos or renamed image files are not accepted. Please upload a valid CV in PDF (.pdf) or Word (.docx) format.' };
    }
    return { valid: true, ext, mime: 'application/pdf' };
  }
  const zipSignature = bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && [0x03, 0x05, 0x07].includes(bytes[2]) && [0x04, 0x06, 0x08].includes(bytes[3]);
  const validPackage = zipSignature && hasZipEntry(bytes, '[Content_Types].xml') && hasZipEntry(bytes, 'word/document.xml');
  if (!validPackage || (type && !['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream'].includes(type))) {
    return { valid: false, error: 'Invalid Word (.docx) file. Please upload a valid CV in PDF (.pdf) or Word (.docx) format.' };
  }
  return { valid: true, ext, mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
}
