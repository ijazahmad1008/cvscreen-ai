/**
 * Pure text helpers shared by server-side CV parsing and client-side previews.
 */

const SUMMARY_START_RE =
  /^(?:professional\s+summary|summary|career\s+objective|objective|profile|about\s+me|career\s+profile|personal\s+statement)\s*[:\-]?$/i;

const NEXT_SECTION_RE =
  /^(?:education|academic\s+background|qualifications?|skills|technical\s+skills|core\s+skills|experience|work\s+experience|professional\s+experience|internships?|employment(?:\s+history)?|projects?|certifications?|certificates?|courses?|languages?|references?|interests?|hobbies|achievements?|awards?|honors?|volunteer(?:ing)?|extracurricular|publications?|coursework|contact(?:\s+information)?|personal\s+(?:details|information)|declaration)\s*[:\-]?$/i;

/** Pulls the candidate's professional summary / objective out of CV text. */
export function extractSummaryFromText(rawText) {
  const text = String(rawText || '');
  if (!text.trim()) return '';

  const lines = text.split(/\r?\n/).map((line) => line.trim());
  const startIdx = lines.findIndex((line) => SUMMARY_START_RE.test(line));
  if (startIdx !== -1) {
    const collected = [];
    for (let i = startIdx + 1; i < lines.length; i += 1) {
      const line = lines[i];
      if (!line) {
        if (collected.length) break;
        continue;
      }
      if (NEXT_SECTION_RE.test(line)) break;
      collected.push(line);
      if (collected.join(' ').length > 600) break;
    }
    if (collected.length) return collected.join(' ').slice(0, 600).trim();
  }

  const inline = text.match(
    /(?:professional\s+summary|career\s+objective|summary|objective)\s*[:\-]\s*([^\n]{20,600})/i
  );
  return inline ? inline[1].trim() : '';
}
