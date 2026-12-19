/**
 * Pure, XSS-safe tokenizer that highlights key CV evidence (GPA/CGPA, skills,
 * degree/education, and contact links) inside extracted CV text.
 */

const DEFAULT_SKILLS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'SQL', 'MySQL', 'PostgreSQL',
  'MongoDB', 'React', 'Next.js', 'Node.js', 'Express', 'HTML', 'CSS', 'Tailwind CSS', 'PHP',
  'Flask', 'Django', 'REST APIs', 'Git', 'GitHub', 'Docker', 'Kubernetes', 'AWS', 'Azure',
  'Linux', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Pandas', 'NumPy',
  'Scikit-learn', 'NLP', 'Power BI', 'Tableau', 'Excel', 'Figma', 'UI/UX', 'Cybersecurity',
  'Networking', 'Data Structures', 'Algorithms', 'OOP', 'Agile', 'Firebase',
];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function tokenizeHighlightedCvText(rawText, skills = []) {
  const text = String(rawText || '');
  if (!text) return [];

  const skillSet = [...new Set([...(Array.isArray(skills) ? skills : []), ...DEFAULT_SKILLS])]
    .map((s) => String(s || '').trim())
    .filter((s) => s.length >= 2)
    .sort((a, b) => b.length - a.length);

  const rules = [
    {
      type: 'gpa',
      regex: /\b(?:CGPA|GPA)\s*[:\-]?\s*[0-4](?:\.\d{1,2})?(?:\s*\/\s*4(?:\.00?)?)?|\b[0-3]\.\d{1,2}\s*\/\s*4(?:\.00?)?|\b\d{2,3}(?:\.\d{1,2})?%/gi,
    },
    {
      type: 'contact',
      regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/(?:in|pub)\/[A-Za-z0-9._%-]+\/?|github\.com\/[A-Za-z0-9._-]+\/?)/gi,
    },
    {
      type: 'education',
      regex: /\b(?:BS|BSc|MS|MSc|PhD|Bachelor|Master|B\.E\.?|B\.Tech|M\.Phil)(?:\s+(?:in\s+)?(?:Computer Science|Software Engineering|Artificial Intelligence|Data Science|Information Technology|Cybersecurity|Electrical Engineering|Engineering))?|\b(?:University|Institute of [A-Za-z ]+|College)\b/gi,
    },
  ];

  if (skillSet.length) {
    const pattern = skillSet.map(escapeRegex).join('|');
    rules.push({
      type: 'skill',
      regex: new RegExp(`(?<![A-Za-z0-9+#])(?:${pattern})(?![A-Za-z0-9+#])`, 'gi'),
    });
  }

  const matches = [];
  for (const rule of rules) {
    let m;
    rule.regex.lastIndex = 0;
    while ((m = rule.regex.exec(text)) !== null) {
      if (!m[0]) break;
      matches.push({ start: m.index, end: m.index + m[0].length, type: rule.type, text: m[0] });
    }
  }

  // Sort by start offset, preferring higher-priority / longer matches on overlap
  const priority = { gpa: 0, contact: 1, education: 2, skill: 3 };
  matches.sort((a, b) => a.start - b.start || priority[a.type] - priority[b.type] || (b.end - b.start) - (a.end - a.start));

  const tokens = [];
  let cursor = 0;
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.start > cursor) {
      tokens.push({ type: 'plain', text: text.slice(cursor, match.start) });
    }
    tokens.push({ type: match.type, text: match.text });
    cursor = match.end;
  }
  if (cursor < text.length) {
    tokens.push({ type: 'plain', text: text.slice(cursor) });
  }
  return tokens;
}
