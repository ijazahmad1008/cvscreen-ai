/**
 * Authenticity validator that verifies whether extracted PDF/DOCX text belongs
 * to a genuine CV/Resume rather than an academic assignment, lab report,
 * exam paper, invoice, or unrelated document.
 */

const MIN_CV_TEXT_CHARS = 80;

const CV_SECTION_PATTERNS = [
  { key: 'education', regex: /(?:^|\n)\s*(?:education|academic\s+background|academic\s+qualifications?|qualifications?|education\s*&\s*qualifications?)\s*[:\-]?\s*(?:\n|$)/i },
  { key: 'skills', regex: /(?:^|\n)\s*(?:skills|technical\s+skills|core\s+skills|key\s+skills|core\s+competencies|skills\s*&\s*tools|technologies)\s*[:\-]?\s*(?:\n|$)/i },
  { key: 'experience', regex: /(?:^|\n)\s*(?:experience|work\s+experience|professional\s+experience|employment|employment\s+history|internships?|internship\s+experience|career\s+history)\s*[:\-]?\s*(?:\n|$)/i },
  { key: 'projects', regex: /(?:^|\n)\s*(?:projects?|selected\s+projects?|academic\s+projects?|personal\s+projects?|key\s+projects?|notable\s+projects?|portfolio)\s*[:\-]?\s*(?:\n|$)/i },
  { key: 'certifications', regex: /(?:^|\n)\s*(?:certifications?|certificates?|courses?|licenses?\s*&\s*certifications?|courses?\s*&\s*certifications?|training|awards?\s*&\s*honors?|achievements?)\s*[:\-]?\s*(?:\n|$)/i },
  { key: 'summary', regex: /(?:^|\n)\s*(?:summary|professional\s+summary|career\s+summary|profile|objective|career\s+objective|about\s+me)\s*[:\-]?\s*(?:\n|$)/i },
  { key: 'extras', regex: /(?:^|\n)\s*(?:languages?|references?|volunteer(?:ing)?|extracurricular|publications?|interests?)\s*[:\-]?\s*(?:\n|$)/i },
];

// Fallback inline label check (for single-line / compact PDFs where headings share a line with text)
const INLINE_CV_LABELS = [
  { key: 'education', regex: /\b(?:education|academic\s+background|qualifications?)\b/i },
  { key: 'skills', regex: /\b(?:technical\s+skills|core\s+skills|skills\s*[:\-]|key\s+skills)\b/i },
  { key: 'experience', regex: /\b(?:work\s+experience|professional\s+experience|internship\s+experience|employment\s+history)\b/i },
  { key: 'projects', regex: /\b(?:selected\s+projects|academic\s+projects|personal\s+projects|projects\s*[:\-])\b/i },
  { key: 'certifications', regex: /\b(?:certifications?\s*[:\-]|certificates?\s*[:\-]|licenses?\s*&\s*certifications?)\b/i },
  { key: 'summary', regex: /\b(?:professional\s+summary|career\s+objective|curriculum\s+vitae)\b/i },
];

const ASSIGNMENT_PATTERNS = [
  { label: 'assignment / homework header', regex: /\b(?:assignment|homework)\s*(?:no\.?|number|#|:)?\s*(?:\d+|[ivx]+\b)/i },
  { label: 'submitted to', regex: /\bsubmitted\s+to\s*[:\-]/i },
  { label: 'submitted by', regex: /\bsubmitted\s+by\s*[:\-]/i },
  { label: 'numbered question', regex: /(?:^|\n)\s*(?:question|q\.?)\s*(?:no\.?|#)?\s*[1-9]\s*[:.)]/i },
  { label: 'lab / semester report', regex: /\b(?:lab\s*(?:report|manual|task|assignment|experiment|number|performance)|semester\s+project\s+report|evaluation\s+rubric|\[\s*clo\s*[\-–]?\s*\d|plo\s*[\-–]?\s*\d)\b/i },
  { label: 'exam / quiz / marks', regex: /\b(?:mid[\s-]?term\s+exam|final\s+exam|quiz\s*#?\s*\d+|total\s+marks\s*[:\-]|obtained\s+marks|course\s+instructor\s*[:\-]|course\s+code\s*[:\-]|roll\s*(?:no\.?|number)\s*[:\-]|reg(?:istration)?\s*(?:no\.?|number)\s*[:\-])\b/i },
  { label: 'academic paper structure', regex: /(?:^|\n)\s*(?:table\s+of\s+contents|literature\s+review|problem\s+statement|chapter\s+[1-9]\b|methodology\s*$|abstract\s*$)/im },
];

const FINANCIAL_PATTERNS = [
  { label: 'invoice / receipt', regex: /\b(?:tax\s+invoice|invoice\s*(?:no\.?|#)|receipt\s*(?:no\.?|#)|bill\s+to\s*[:\-]|amount\s+due|subtotal\s*[:\-]|bank\s+statement|salary\s+slip|pay\s*slip)\b/i },
];

const BROAD_SKILL_TOKENS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'sql', 'mysql', 'postgresql',
  'mongodb', 'react', 'next.js', 'node.js', 'express', 'html', 'css', 'tailwind', 'php',
  'flask', 'django', 'rest api', 'git', 'github', 'docker', 'kubernetes', 'aws', 'azure',
  'linux', 'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy',
  'scikit-learn', 'nlp', 'power bi', 'tableau', 'excel', 'figma', 'ui/ux', 'cybersecurity',
  'networking', 'data structures', 'algorithms', 'oop', 'agile', 'firebase', 'flutter', 'dart',
  'unity', 'unreal', 'blender', 'maya', 'photoshop', 'illustrator', 'after effects', 'angular',
  'vue', 'laravel', 'spring boot', 'kotlin', 'swift', 'ms office', 'communication', 'leadership',
  'marketing', 'seo', 'accounting', 'project management', 'graphic design', '3d modeling',
];

export function validateCvDocumentContent(rawText) {
  const text = String(rawText || '').replace(/\u0000/g, '').trim();
  if (text.length < MIN_CV_TEXT_CHARS) {
    return {
      isValidCv: false,
      reason: 'insufficient_text',
      score: 0,
      error:
        'This file looks like a photo, scanned image, or empty document instead of a readable CV. Please upload your CV as a text-based PDF (.pdf) or Word (.docx) file.',
    };
  }

  const matchedSections = new Set();
  for (const { key, regex } of CV_SECTION_PATTERNS) {
    if (regex.test(text)) matchedSections.add(key);
  }
  for (const { key, regex } of INLINE_CV_LABELS) {
    if (regex.test(text)) matchedSections.add(key);
  }

  const hasExplicitCvTitle = /\b(?:curriculum\s+vitae|resume)\b/i.test(text.slice(0, 600));
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
  const hasPhone = /(?:\+?\d[\d\s().-]{7,}\d)/.test(text);
  const hasProfileLink = /(?:linkedin\.com\/(?:in|pub)\/|github\.com\/)/i.test(text);
  const hasContact = hasEmail || hasPhone || hasProfileLink;

  const hasEducationEvidence =
    /\b(?:B\.?S\.?|B\.?Sc\.?|M\.?S\.?|M\.?Sc\.?|Ph\.?D\.?|Bachelor|Master|B\.E\.?|B\.Tech|M\.Phil|BBA|MBA|CGPA|GPA|University|Institute|College|Intermediate|Matriculation)\b/i.test(
      text
    );

  const lower = text.toLowerCase();
  let skillMatches = 0;
  for (const token of BROAD_SKILL_TOKENS) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i').test(lower)) {
      skillMatches += 1;
    }
  }

  const assignmentHits = ASSIGNMENT_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.label);
  const financialHits = FINANCIAL_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.label);

  let cvScore = 0;
  if (hasExplicitCvTitle) cvScore += 3;
  cvScore += Math.min(8, matchedSections.size * 2);
  if (hasEmail || hasPhone) cvScore += 2;
  if (hasProfileLink) cvScore += 1;
  if (hasEducationEvidence) cvScore += 2;
  if (skillMatches >= 3) cvScore += 2;
  else if (skillMatches >= 1) cvScore += 1;

  // Reject financial documents (invoices, receipts, payslips)
  if (financialHits.length >= 1 && !(hasExplicitCvTitle && matchedSections.size >= 3)) {
    return {
      isValidCv: false,
      reason: 'financial_document',
      score: cvScore,
      detectedSignals: financialHits,
      error:
        'This file appears to be an invoice, receipt, or financial document rather than a CV/Resume. Please upload your genuine CV or Resume (PDF or DOCX).',
    };
  }

  // Reject academic assignments, lab reports, quizzes, exams, or research papers
  if (assignmentHits.length >= 2 && !(hasExplicitCvTitle && matchedSections.size >= 4)) {
    return {
      isValidCv: false,
      reason: 'academic_assignment',
      score: cvScore,
      detectedSignals: assignmentHits,
      error:
        'This file appears to be an academic assignment, lab report, or exam document rather than a CV/Resume. Please upload your genuine CV or Resume (PDF or DOCX).',
    };
  }

  if (assignmentHits.length === 1 && !(matchedSections.size >= 3 && hasContact && cvScore >= 7)) {
    return {
      isValidCv: false,
      reason: 'academic_assignment',
      score: cvScore,
      detectedSignals: assignmentHits,
      error:
        'This file appears to be an assignment or non-CV academic document. Please upload an authentic CV or Resume containing your contact info, education, skills, and experience/projects.',
    };
  }

  // Require authentic CV structure (at least 2 CV sections + score >= 5 + real identity/education/skills)
  const hasCoreEvidence = hasContact || hasEducationEvidence || skillMatches >= 2;
  if (matchedSections.size < 2 || cvScore < 5 || !hasCoreEvidence) {
    return {
      isValidCv: false,
      reason: 'not_a_cv',
      score: cvScore,
      sectionsFound: Array.from(matchedSections),
      error:
        'The uploaded file does not appear to be an authentic CV or Resume (missing standard CV sections such as Education, Skills, Experience, Projects, or Contact Information). Please upload your genuine CV/Resume.',
    };
  }

  return {
    isValidCv: true,
    reason: 'valid_cv',
    score: cvScore,
    sectionsFound: Array.from(matchedSections),
    skillMatches,
  };
}

export default validateCvDocumentContent;
