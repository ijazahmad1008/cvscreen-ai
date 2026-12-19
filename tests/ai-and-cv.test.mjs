import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { extractTextFromBuffer, extractFieldsFromText } from '@/lib/services/cvParser';
import { validateCvDocumentContent } from '@/lib/services/cvValidator';
import { createFallbackScreening } from '@/lib/ai/fallback';
import { enrichScreeningWithGemini } from '@/lib/ai/gemini';
import { tokenizeHighlightedCvText } from '@/lib/utils/cvHighlight';
import {
  APP_TIMEZONE,
  getPktDateKey,
  getPktYear,
  formatPktAxisDate,
  getPktWindowBounds,
  formatPktDate,
  formatPktShortDateTime,
  formatPktDateTime,
} from '@/lib/utils/timezone';
import { extractedCvSchema, screeningResultSchema, geminiEnrichmentSchema } from '@/lib/validation/screeningSchemas';

const SAMPLE_CV_TEXT = `
Ayesha Siddiqui
Email: ayesha.dev@example.com | Phone: +92 300 9876543
Location: Lahore, Pakistan
LinkedIn: https://linkedin.com/in/ayesha-siddiqui
GitHub: https://github.com/ayesha-dev

Summary
Aspiring software engineer eager to be part of an innovative full-stack engineering team.

Education
BS Computer Science
Institute of Space Technology
Graduation: 2026 | CGPA: 3.82/4.00
Coursework: Data Structures, Algorithms, Operating Systems, Databases

Technical Skills
JavaScript, React, Next.js, Node.js, Python, PostgreSQL, Docker, Git, REST APIs

Experience
Software Engineering Intern - TechNova Labs (Summer 2025)
Built REST APIs and React dashboards for internal recruitment analytics.

Projects
Smart Campus Portal - Built with Next.js, Node.js, and PostgreSQL for 1,500 students.

Certifications
AWS Certified Cloud Practitioner
Meta Front-End Developer Certificate
`;

describe('AI Screening, CV Extraction & Highlighting Module', () => {
  it('extracts structured fields accurately from CV text without false-matching "be" as B.E. degree', () => {
    const parsed = extractFieldsFromText(SAMPLE_CV_TEXT);
    assert.equal(parsed.name, 'Ayesha Siddiqui');
    assert.equal(parsed.email, 'ayesha.dev@example.com');
    assert.ok(parsed.phone.includes('300'));
    assert.equal(parsed.location, 'Lahore, Pakistan');
    assert.ok(parsed.linkedin.includes('linkedin.com/in/ayesha-siddiqui'));
    assert.ok(parsed.github.includes('github.com/ayesha-dev'));
    assert.equal(parsed.education.length, 1);
    assert.equal(parsed.education[0].degree, 'BS Computer Science');
    assert.equal(parsed.education[0].university, 'Institute of Space Technology');
    assert.equal(parsed.education[0].graduationYear, '2026');
    assert.equal(parsed.education[0].cgpa, '3.82');
    assert.ok(parsed.skills.includes('JavaScript'));
    assert.ok(parsed.skills.includes('React'));
    assert.ok(parsed.skills.includes('Next.js'));
    assert.ok(parsed.skills.includes('PostgreSQL'));
    assert.ok(parsed.projects.length >= 1);
    assert.ok(parsed.certifications.length >= 1);
  });

  it('extracts text cleanly from real PDF file Test_Candidate_CV.pdf (<4KB Buffer pool safe)', async () => {
    const testPdfPath = path.resolve(process.cwd(), '..', 'Test_Candidate_CV.pdf');
    assert.equal(fs.existsSync(testPdfPath), true, 'Expected Test_Candidate_CV.pdf in workspace root');
    const bytes = fs.readFileSync(testPdfPath);
    const text = await extractTextFromBuffer(bytes, '.pdf');
    assert.ok(text.trim().length > 200, `Expected >200 extracted characters, got ${text.trim().length}`);
    const fields = extractFieldsFromText(text);
    assert.ok(fields.skills.length >= 3, 'Expected at least 3 extracted technical skills');
    assert.ok(fields.education.length >= 1, 'Expected education entry extracted from PDF');
  });

  it('rejects unsupported CV extensions in extractTextFromBuffer', async () => {
    await assert.rejects(() => extractTextFromBuffer(Buffer.from('hello'), '.txt'), /Unsupported CV format/);
  });

  it('calculates exact weighted criteria scores, handles skill synonyms, and assigns recommendations', () => {
    const position = {
      title: 'Software Engineering Intern',
      department: 'Engineering',
      requiredSkills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL'],
      preferredSkills: ['Docker', 'Kubernetes'],
      eligibility: 'BS Computer Science or Software Engineering',
    };
    const criteria = {
      autoFlagThreshold: 80,
      items: [
        { key: 'education', label: 'Education & Academics', weight: 20, enabled: true },
        { key: 'skills', label: 'Technical Skills & Tools', weight: 30, enabled: true },
        { key: 'projects', label: 'Projects & Coursework', weight: 20, enabled: true },
        { key: 'experience', label: 'Internship / Experience', weight: 20, enabled: true },
        { key: 'certifications', label: 'Certifications & Courses', weight: 10, enabled: true },
      ],
    };
    const extracted = extractFieldsFromText(SAMPLE_CV_TEXT);
    const strongApp = {
      education: extracted.education[0],
      skills: ['js', 'reactjs', 'nodejs', 'postgres', 'docker', 'k8s'], // tests synonym matching
      experience: [{ organization: 'TechNova', role: 'Software Intern', duration: '3 months', description: 'Built APIs' }],
      projects: [{ name: 'Smart Campus Portal', description: 'Built with React and PostgreSQL' }],
      certifications: ['AWS Certified Cloud Practitioner'],
    };

    const result = createFallbackScreening({
      application: strongApp,
      position,
      criteria,
      extraction: { text: SAMPLE_CV_TEXT, extracted, needsManualReview: false },
    });

    assert.ok(result.score >= 85, `Expected strong candidate score >= 85, got ${result.score}`);
    assert.equal(result.recommendation, 'priority_review');
    const skillsRow = result.breakdown.find((b) => b.key === 'skills');
    assert.equal(skillsRow.score, 100);
    assert.deepEqual(skillsRow.missing, []);

    // Scanned / low-text CV must always be flagged for manual review
    const scanned = createFallbackScreening({
      application: { education: {}, skills: [], experience: [], projects: [], certifications: [] },
      position,
      criteria,
      extraction: { text: 'short text', extracted: {}, needsManualReview: true },
    });
    assert.equal(scanned.needsManualReview, true);
    assert.equal(scanned.recommendation, 'manual_review');
    assert.ok(scanned.gaps.some((g) => g.includes('< 200 chars')));
  });

  it('normalizes score accurately when custom criteria weights do not sum to 100 or some are disabled', () => {
    const position = { title: 'Backend Intern', requiredSkills: ['Python'], preferredSkills: [] };
    const criteria = {
      autoFlagThreshold: 75,
      items: [
        { key: 'skills', label: 'Skills', weight: 50, enabled: true },
        { key: 'education', label: 'Education', weight: 50, enabled: false },
      ],
    };
    const result = createFallbackScreening({
      application: { skills: ['Python'] },
      position,
      criteria,
      extraction: { text: 'Python backend engineer '.repeat(20), extracted: { skills: ['Python'] }, needsManualReview: false },
    });
    assert.equal(result.score, 100);
    assert.equal(result.breakdown.length, 1);
  });

  it('enrichScreeningWithGemini falls back safely without throwing when API key is missing or fails', async () => {
    const fallback = createFallbackScreening({
      application: { skills: ['Python'] },
      position: { title: 'Python Intern', requiredSkills: ['Python'] },
      criteria: { autoFlagThreshold: 80, items: [{ key: 'skills', label: 'Skills', weight: 100, enabled: true }] },
      extraction: { text: 'Python engineer with experience '.repeat(15), extracted: { skills: ['Python'] }, needsManualReview: false },
    });
    const prevKey = process.env.GEMINI_API_KEY;
    try {
      delete process.env.GEMINI_API_KEY;
      const outNoKey = await enrichScreeningWithGemini({
        application: { skills: ['Python'] },
        position: { title: 'Python Intern', requiredSkills: ['Python'] },
        extraction: { text: 'Python engineer '.repeat(20), needsManualReview: false },
        fallback,
      });
      assert.equal(outNoKey.provider, 'deterministic-fallback');
      assert.equal(outNoKey.score, fallback.score);
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('tokenizeHighlightedCvText highlights GPA, skills, education, and contact info cleanly and preserves text', () => {
    const tokens = tokenizeHighlightedCvText(SAMPLE_CV_TEXT, ['Next.js', 'PostgreSQL']);
    assert.equal(tokens.map((t) => t.text).join(''), SAMPLE_CV_TEXT);
    assert.ok(tokens.some((t) => t.type === 'gpa' && t.text.includes('3.82')));
    assert.ok(tokens.some((t) => t.type === 'skill' && /next\.js/i.test(t.text)));
    assert.ok(tokens.some((t) => t.type === 'skill' && /postgresql/i.test(t.text)));
    assert.ok(tokens.some((t) => t.type === 'education' && /BS Computer Science/i.test(t.text)));
    assert.ok(tokens.some((t) => t.type === 'contact' && t.text.includes('ayesha.dev@example.com')));
    // Ensure common word "be" is NOT falsely highlighted as education
    assert.equal(tokens.some((t) => t.type === 'education' && t.text.toLowerCase() === 'be'), false);
  });

  it('Zod screening schemas enforce strict bounds and reject invalid payloads', () => {
    assert.ok(extractedCvSchema.parse({ name: 'Ali', skills: ['React'] }));
    assert.ok(geminiEnrichmentSchema.parse({ summary: 'Strong fit.', strengths: ['React'], gaps: [] }));
    assert.throws(() => screeningResultSchema.parse({ score: 150, breakdown: [], strengths: [], gaps: [], summary: 'x', recommendation: 'review', autoFlagThreshold: 80, needsManualReview: false, provider: 'test', disclaimer: 'x', screenedAt: 'now' }));
    assert.throws(() => screeningResultSchema.parse({ score: 80, breakdown: [], strengths: [], gaps: [], summary: 'x', recommendation: 'hire_now', autoFlagThreshold: 80, needsManualReview: false, provider: 'test', disclaimer: 'x', screenedAt: 'now' }));
  });

  it('validateCvDocumentContent accepts genuine CVs and rejects assignments, lab reports, invoices, random essays, and empty files', async () => {
    // 1. Valid structured CV
    const okSample = validateCvDocumentContent(SAMPLE_CV_TEXT);
    assert.equal(okSample.isValidCv, true);

    // 2. Real Test_Candidate_CV.pdf
    const testPdfPath = path.resolve(process.cwd(), '..', 'Test_Candidate_CV.pdf');
    const pdfText = await extractTextFromBuffer(fs.readFileSync(testPdfPath), '.pdf');
    const okPdf = validateCvDocumentContent(pdfText);
    assert.equal(okPdf.isValidCv, true, `Expected Test_Candidate_CV.pdf to pass validation, got ${JSON.stringify(okPdf)}`);

    // 3. Minimal valid game/mobile intern CV with SELECTED PROJECTS & CERTIFICATES
    const gameDevCv = `
Hamza Tariq
Email: hamza.tariq@example.com | +92 321 5551234
Islamabad, Pakistan

Education
B.S. Software Engineering
COMSATS University Islamabad | 2026 | CGPA: 3.45 / 4.00

Technical Skills
Flutter, Dart, Unity, Unreal Engine, Blender, Photoshop, C#

Selected Projects
Endless Runner 3D - Built mobile game in Unity and Blender.

Internship Experience
Game Dev Intern at StudioX (Summer 2025)

Certificates
Unity Certified Associate
`;
    const okGame = validateCvDocumentContent(gameDevCv);
    assert.equal(okGame.isValidCv, true);

    // Also verify upgraded cvParser extracts new skills, dotted degree, and sections without bleed
    const parsedGame = extractFieldsFromText(gameDevCv);
    assert.ok(parsedGame.skills.includes('Flutter'));
    assert.ok(parsedGame.skills.includes('Unity'));
    assert.ok(parsedGame.skills.includes('Unreal Engine'));
    assert.ok(parsedGame.skills.includes('Blender'));
    assert.ok(parsedGame.skills.includes('Photoshop'));
    assert.ok(parsedGame.education.length >= 1 && /B\.S\./i.test(parsedGame.education[0].degree));
    assert.ok(parsedGame.projects.length >= 1);
    assert.ok(parsedGame.experience.length >= 1);
    assert.ok(parsedGame.certifications.length >= 1);

    // 4. University Assignment (MUST REJECT!)
    const assignmentText = `
Data Structures and Algorithms
Assignment #3
Submitted by: Student Name
Submitted to: Dr. Kamran Ali
Roll No: 22-CS-104 | Course Code: CS-201 | Total Marks: 20

Question 1: Implement a Binary Search Tree in C++ and Python with insertion and deletion.
Question 2: Analyze the time complexity of AVL tree rotations and provide pseudocode.
`;
    const badAssignment = validateCvDocumentContent(assignmentText);
    assert.equal(badAssignment.isValidCv, false);
    assert.equal(badAssignment.reason, 'academic_assignment');

    // 5. Lab Report (MUST REJECT!)
    const labReportText = `
Operating Systems Lab Report 4
Course Instructor: Engr. Usman
Submitted by: Ali Raza (Reg No: 2023-SE-019)
Objective: Understand Linux process scheduling and thread synchronization.
Methodology: We compiled C programs using gcc on Ubuntu Linux and measured turnaround time.
`;
    const badLab = validateCvDocumentContent(labReportText);
    assert.equal(badLab.isValidCv, false);
    assert.equal(badLab.reason, 'academic_assignment');

    // 6. Invoice / Receipt (MUST REJECT!)
    const invoiceText = `
TAX INVOICE
Invoice No: INV-2026-0891
Bill To: SectionSoft Pvt Ltd, Islamabad
Subtotal: PKR 45,000
Amount Due: PKR 45,000
Thank you for your business. Please remit payment within 15 days.
`;
    const badInvoice = validateCvDocumentContent(invoiceText);
    assert.equal(badInvoice.isValidCv, false);
    assert.equal(badInvoice.reason, 'financial_document');

    // 7. Random non-CV prose / essay (MUST REJECT!)
    const randomEssay = `
The Impact of Climate Change on Mountain Ecosystems in Northern Pakistan.
Glaciers in the Karakoram and Himalayan ranges are experiencing measurable seasonal shifts.
Over the past two decades, local communities have observed earlier spring snowmelt and changes in river discharge patterns affecting agriculture downstream.
`;
    const badEssay = validateCvDocumentContent(randomEssay);
    assert.equal(badEssay.isValidCv, false);
    assert.equal(badEssay.reason, 'not_a_cv');

    // 8. Scanned / empty file (<80 chars) (MUST REJECT!)
    const badEmpty = validateCvDocumentContent('   Resume   ');
    assert.equal(badEmpty.isValidCv, false);
    assert.equal(badEmpty.reason, 'insufficient_text');
  });

  it('recalculates exact score when criteria weights shift to 100% certifications and 0% others', () => {
    const position = {
      title: 'Software Engineering Intern',
      department: 'Engineering',
      requiredSkills: ['JavaScript', 'React', 'Node.js'],
      preferredSkills: ['PostgreSQL'],
      eligibility: 'BS Software Engineering',
    };
    const appWithoutCerts = {
      education: { degree: 'BS Software Engineering', university: 'IST', cgpa: '3.8' },
      skills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL'],
      projects: [{ name: 'E-Commerce App', description: 'Built with React and Node.js' }],
      experience: [{ organization: 'DevLab', role: 'Intern', description: 'Software engineer intern' }],
      certifications: [],
    };
    const extractionNoCerts = {
      text: 'BS Software Engineering student skilled in JavaScript, React, Node.js, PostgreSQL. Built E-Commerce project and worked as software intern.',
      extracted: { skills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL'], certifications: [] },
      needsManualReview: false,
    };

    const certOnlyCriteria = {
      autoFlagThreshold: 80,
      items: [
        { key: 'education', label: 'Education & Academics', weight: 0, enabled: true },
        { key: 'skills', label: 'Technical Skills & Tools', weight: 0, enabled: true },
        { key: 'projects', label: 'Projects & Coursework', weight: 0, enabled: true },
        { key: 'experience', label: 'Internship / Experience', weight: 0, enabled: true },
        { key: 'certifications', label: 'Certifications & Courses', weight: 100, enabled: true },
      ],
    };

    const resZero = createFallbackScreening({
      application: appWithoutCerts,
      position,
      criteria: certOnlyCriteria,
      extraction: extractionNoCerts,
    });
    assert.equal(resZero.score, 0, 'Candidate with 0 certifications must score 0 when certifications weight is 100%');
    // Gaps should only include the active weighted criterion, not 0-weight criteria
    assert.ok(resZero.gaps.every((g) => g.startsWith('Certifications')));

    const skillsOnlyCriteria = {
      autoFlagThreshold: 80,
      items: [
        { key: 'education', label: 'Education & Academics', weight: 0, enabled: true },
        { key: 'skills', label: 'Technical Skills & Tools', weight: 100, enabled: true },
        { key: 'projects', label: 'Projects & Coursework', weight: 0, enabled: true },
        { key: 'experience', label: 'Internship / Experience', weight: 0, enabled: true },
        { key: 'certifications', label: 'Certifications & Courses', weight: 0, enabled: true },
      ],
    };

    const resHundred = createFallbackScreening({
      application: appWithoutCerts,
      position,
      criteria: skillsOnlyCriteria,
      extraction: extractionNoCerts,
    });
    assert.equal(resHundred.score, 100, 'Candidate matching all required+preferred skills must score 100 when skills weight is 100%');
  });

  it('formats dates and day boundaries in Pakistan Standard Time (Asia/Karachi, UTC+5)', () => {
    assert.equal(APP_TIMEZONE, 'Asia/Karachi');

    // 07:38:43 UTC must render as 12:38 PM PKT (+5 hours)
    const middayUtc = '2026-12-18T07:38:43.303Z';
    assert.equal(getPktDateKey(middayUtc), '2026-12-18');
    assert.equal(formatPktDate(middayUtc), 'Dec 18, 2026');
    assert.equal(formatPktShortDateTime(middayUtc), 'Dec 18, 12:38 PM PKT');
    assert.equal(formatPktDateTime(middayUtc), 'Dec 18, 2026, 12:38 PM PKT');

    // 19:30 UTC crosses midnight into next day (12:30 AM PKT)
    const midnightCrossUtc = '2026-12-18T19:30:00.000Z';
    assert.equal(getPktDateKey(midnightCrossUtc), '2026-12-19');
    assert.equal(formatPktDate(midnightCrossUtc), 'Dec 19, 2026');
    assert.equal(formatPktShortDateTime(midnightCrossUtc), 'Dec 19, 12:30 AM PKT');

    const bounds = getPktWindowBounds(new Date(midnightCrossUtc).getTime());
    assert.equal(bounds.todayKey, '2026-12-19');
    assert.equal(formatPktAxisDate('2026-12-19'), 'Dec 19');

    // New Year Eve 20:00 UTC is already 2027-01-01 01:00 AM PKT
    assert.equal(getPktYear('2026-12-31T20:00:00.000Z'), 2027);
  });
});
