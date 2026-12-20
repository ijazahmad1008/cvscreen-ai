import { extractedCvSchema } from '@/lib/validation/screeningSchemas';
import { extractSummaryFromText } from '@/lib/utils/cvText';
import { getCvFile } from './cvStorage';

const SCANNED_CV_CHAR_THRESHOLD = 200;

export async function extractTextFromBuffer(buffer, ext) {
  if (ext === '.pdf') {
    const pdfModule = await import('pdf-parse/lib/pdf-parse.js');
    const pdfParse = pdfModule.default || pdfModule;
    const result = await pdfParse(new Uint8Array(buffer));
    return result.text || '';
  }
  if (ext === '.docx') {
    const mammothModule = await import('mammoth');
    const mammoth = mammothModule.default || mammothModule;
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  }
  throw new Error('Unsupported CV format. Only PDF and DOCX are supported.');
}

function unique(values) {
  return [...new Set(values.map((v) => String(v || '').trim()).filter(Boolean))];
}

function extractName(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const line of lines.slice(0, 8)) {
    if (/@|http|www\.|\+?\d{5,}|resume|curriculum vitae|summary|objective|education|experience|skills|contact|profile|personal details|about me/i.test(line)) continue;
    const cleaned = line.replace(/^name\s*[:\-]\s*/i, '').trim();
    if (/^[A-Za-z][A-Za-z .'-]{2,55}$/.test(cleaned) && cleaned.split(/\s+/).length <= 5) {
      return cleaned;
    }
  }
  return '';
}

function extractLocation(text) {
  const explicit = text.match(/\b(?:location|address|city)\s*[:\-]\s*([^\r\n|]{2,80})/i);
  if (explicit) return explicit[1].trim();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 8);
  for (const line of lines) {
    const cityMatch = line.match(/\b([A-Z][a-z]+(?:\s[A-Z][a-z]+)?,\s*[A-Z][a-zA-Z ]{2,30})\b/);
    if (cityMatch && !/@/.test(cityMatch[1])) return cityMatch[1].trim();
  }
  return '';
}

function extractEmail(text) {
  return (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || [])[0] || '';
}

function extractPhone(text) {
  return (text.match(/(?:\+?\d[\d\s().-]{7,}\d)/) || [])[0]?.trim() || '';
}

function extractLinkedin(text) {
  return (text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:in|pub)\/[A-Za-z0-9._%-]+\/?/i) || [])[0] || '';
}

function extractGithub(text) {
  return (text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9._-]+\/?/i) || [])[0] || '';
}

function extractSkills(text) {
  const catalog = [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'C', 'Go', 'Rust', 'Kotlin', 'Swift', 'Dart', 'PHP', 'R', 'MATLAB',
    'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Firebase', 'Supabase', 'Redis', 'GraphQL',
    'React', 'Next.js', 'React Native', 'Angular', 'Vue.js', 'Node.js', 'Express', 'HTML', 'CSS', 'Tailwind CSS', 'Bootstrap',
    'Flask', 'Django', 'FastAPI', 'Laravel', 'Spring Boot', 'REST APIs',
    'Flutter', 'Unity', 'Unreal Engine', 'Blender', 'Maya', 'Photoshop', 'Illustrator', 'After Effects', 'Figma', 'UI/UX', '3D Modeling',
    'Git', 'GitHub', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'Linux', 'VS Code', 'Postman', 'Jira',
    'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Keras', 'OpenCV', 'Pandas', 'NumPy', 'Scikit-learn', 'NLP', 'Computer Vision',
    'Power BI', 'Tableau', 'Excel', 'MS Office',
    'Cybersecurity', 'Information Security', 'Network Security', 'Networking', 'Cisco Packet Tracer',
    'Data Structures', 'Algorithms', 'OOP', 'Agile', 'QA Testing', 'Selenium', 'Playwright',
    'Web Development', 'Game Development', 'Mobile Development', 'Graphic Design', 'SEO', 'Digital Marketing',
  ];
  const lower = text.toLowerCase();
  return catalog.filter((skill) => {
    const escaped = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i').test(lower);
  });
}

function extractEducation(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const degree = lines.find((line) => /\b(B\.?S\.?|B\.?Sc\.?|Bachelor|Master|M\.?S\.?|M\.?Sc\.?|Ph\.?D\.?|B\.E\.?|B\.Tech|M\.Phil|BBA|MBA)\b/i.test(line)) || '';
  const university = lines.find((line) => /\b(university|institute|college|school)\b/i.test(line)) || '';
  const yearMatch = text.match(/(?:graduation|expected|class of|20\d\d\s*[-–]\s*)(20(?:1\d|2\d|3\d))/i)
    || text.match(/\b(20(?:2\d|3\d))\b/)
    || text.match(/\b(20(?:1\d|2\d|3\d))\b/);
  const year = yearMatch ? yearMatch[1] : '';
  const cgpaMatch = text.match(/\b(?:CGPA|GPA)\s*[:\-]?\s*([0-4](?:\.\d{1,2})?)\b/i)
    || text.match(/\b([0-3]\.\d{1,2}|4\.0{1,2})\s*\/\s*4(?:\.0{1,2})?\b/);
  const pctMatch = !cgpaMatch ? text.match(/\b(?:percentage|marks|grade)\s*[:\-]?\s*(\d{2,3}(?:\.\d{1,2})?)\s*%/i) : null;
  const cgpa = cgpaMatch ? cgpaMatch[1] : pctMatch ? pctMatch[1] : '';
  const cgpaType = pctMatch ? 'Percentage' : 'CGPA';
  const courseworkLine = lines.find((line) => /\bcoursework\s*[:\-]/i.test(line)) || '';
  const coursework = courseworkLine.replace(/^.*?coursework\s*[:\-]\s*/i, '').trim();
  return { degree, university, graduationYear: year, cgpa, cgpaType, coursework };
}

const HEADING_DEFS = [
  {
    key: 'experience',
    regex: /^(?:(?:work|professional|relevant|industry|internship|research|employment)\s+(?:experience|history)|experience(?:\s*(?:&|and|\/)\s*(?:internships?|projects?))?|internships?|employment(?:\s+history)?|career\s+history|professional\s+background)/i,
  },
  {
    key: 'projects',
    regex: /^(?:(?:selected|academic|personal|key|notable|university|major|technical|capstone)\s+)?projects?(?:\s*(?:&|and|\/)\s*(?:experience|internships?))?/i,
  },
  {
    key: 'certifications',
    regex: /^(?:(?:licenses?|courses?|training|awards?)\s*(?:&|and)\s*)?certifications?|^(?:certificates?|courses?|licenses?\s*(?:&|and)\s*certifications?|online\s+courses?|training\s*(?:&|and)\s*certifications?)/i,
  },
  {
    key: 'other',
    regex: /^(?:education|academic\s+background|qualifications?|skills|technical\s+skills|core\s+skills|summary|professional\s+summary|profile|objective|career\s+objective|languages?|references?|interests?|hobbies|achievements?|awards?|honors?|volunteer(?:ing)?|extracurricular|publications?|coursework)/i,
  },
];

/** Detects a section heading even when it shares its line with content (common in PDF text layers). */
function matchHeading(line) {
  for (const def of HEADING_DEFS) {
    const m = line.match(def.regex);
    if (!m) continue;
    const rest = line.slice(m[0].length).trim();
    if (!rest) return { key: def.key, rest: '' };
    if (/^[:\-–|]/.test(rest)) return { key: def.key, rest: rest.replace(/^[:\-–|]\s*/, '') };
    if (/^(?:with|in|of|using|on|at|and|or)\b/i.test(rest)) continue;
    if (/\b(?:19|20)\d{2}\b/.test(rest)) return { key: def.key, rest };
    if (def.key !== 'experience') return { key: def.key, rest };
    if (line.length <= 30) return { key: def.key, rest };
  }
  return null;
}

function extractSections(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const sections = { experience: [], projects: [], certifications: [] };
  let current = '';
  for (const line of lines) {
    const matched = matchHeading(line);
    if (matched) {
      current = matched.key === 'other' ? '' : matched.key;
      if (current && matched.rest) sections[current].push(matched.rest);
    } else if (current && sections[current]) {
      sections[current].push(line);
    }
  }
  return {
    experience: unique(sections.experience),
    projects: unique(sections.projects),
    certifications: unique(sections.certifications),
  };
}

export function extractFieldsFromText(text, application = {}) {
  const sections = extractSections(text);
  const parsedEdu = extractEducation(text);
  const appEdu = application.education && typeof application.education === 'object' ? application.education : {};
  const mergedEdu = {
    degree: String(appEdu.degree || parsedEdu.degree || ''),
    university: String(appEdu.university || parsedEdu.university || ''),
    graduationYear: String(appEdu.graduationYear || parsedEdu.graduationYear || ''),
    cgpa: String(appEdu.cgpa || parsedEdu.cgpa || ''),
    ...((appEdu.cgpaType || parsedEdu.cgpaType) ? { cgpaType: String(appEdu.cgpaType || parsedEdu.cgpaType) } : {}),
    ...((appEdu.coursework || parsedEdu.coursework) ? { coursework: String(appEdu.coursework || parsedEdu.coursework) } : {}),
  };

  return extractedCvSchema.parse({
    name: String(application.personal?.name || extractName(text) || ''),
    email: String(application.personal?.email || extractEmail(text) || ''),
    phone: String(application.personal?.phone || extractPhone(text) || ''),
    location: String(application.personal?.location || extractLocation(text) || ''),
    linkedin: String(application.personal?.linkedin || extractLinkedin(text) || ''),
    github: String(application.personal?.github || extractGithub(text) || ''),
    summary: extractSummaryFromText(text),
    education: Object.values(mergedEdu).some((v) => v && v !== 'CGPA') ? [mergedEdu] : [],
    skills: unique([...(application.skills || []), ...extractSkills(text)]),
    experience: Array.isArray(application.experience) && application.experience.length
      ? application.experience
      : sections.experience,
    projects: Array.isArray(application.projects) && application.projects.length
      ? application.projects
      : sections.projects,
    certifications: unique([
      ...(Array.isArray(application.certifications) ? application.certifications : []),
      ...sections.certifications,
    ]),
  });
}

export async function parseCvForApplication(application) {
  if (!application?.cvId) throw new Error('No CV is attached to this application.');
  const cvFile = await getCvFile(application.cvId);
  if (!cvFile) throw new Error('The uploaded CV file could not be found.');
  const fileName = cvFile.name || `${application.cvId}${cvFile.ext}`;
  const text = (await extractTextFromBuffer(cvFile.bytes, cvFile.ext)).replace(/\u0000/g, '').slice(0, 200000);
  const trimmedLength = text.trim().length;
  const needsManualReview = trimmedLength < SCANNED_CV_CHAR_THRESHOLD;
  const extracted = extractFieldsFromText(text, application);

  return {
    applicationId: application.id,
    cvId: application.cvId,
    fileName,
    text,
    textLength: trimmedLength,
    wordCount: trimmedLength ? text.trim().split(/\s+/).length : 0,
    needsManualReview,
    extracted,
    parser: cvFile.ext === '.pdf' ? 'pdf-parse' : 'mammoth',
    parsedAt: new Date().toISOString(),
  };
}
