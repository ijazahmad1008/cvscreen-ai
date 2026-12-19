import { screeningResultSchema } from '@/lib/validation/screeningSchemas';

const normalize = (value) => String(value || '').toLowerCase().trim();
const list = (value) => (Array.isArray(value) ? value : []);

const SKILL_SYNONYMS = {
  javascript: ['js', 'ecmascript', 'es6'],
  typescript: ['ts'],
  python: ['py', 'python3'],
  'machine learning': ['ml'],
  'deep learning': ['dl'],
  'artificial intelligence': ['ai'],
  react: ['react.js', 'reactjs'],
  'next.js': ['nextjs', 'next'],
  'node.js': ['nodejs', 'node'],
  postgresql: ['postgres', 'psql'],
  'scikit-learn': ['sklearn', 'scikit learn'],
  'rest apis': ['rest', 'restful', 'rest api', 'restful apis'],
  'ui/ux': ['ui ux', 'ux/ui', 'user interface', 'user experience'],
  aws: ['amazon web services'],
  kubernetes: ['k8s'],
  'tailwind css': ['tailwindcss', 'tailwind'],
  'c#': ['csharp'],
  'c++': ['cpp'],
  nlp: ['natural language processing'],
  'power bi': ['powerbi'],
};

function getAliases(term) {
  const norm = normalize(term);
  const aliases = new Set([norm]);
  for (const [canonical, variants] of Object.entries(SKILL_SYNONYMS)) {
    if (norm === canonical || variants.includes(norm)) {
      aliases.add(canonical);
      variants.forEach((v) => aliases.add(v));
    }
  }
  return Array.from(aliases);
}

function containsTerm(text, term) {
  const lowerText = normalize(text);
  return getAliases(term).some((alias) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return escaped && new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`, 'i').test(lowerText);
  });
}

function matchesSkill(skillList, cvText, targetSkill) {
  const aliases = getAliases(targetSkill);
  const inSkillList = skillList.some((s) => aliases.includes(normalize(s)));
  return inSkillList || containsTerm(cvText, targetSkill);
}

function scoreEducation(application, extracted, cvText, position) {
  const eduEntries = Array.isArray(extracted.education)
    ? extracted.education
    : extracted.education
    ? [extracted.education]
    : [];
  const primaryEdu = {
    ...(eduEntries[0] || {}),
    ...(application.education && typeof application.education === 'object' ? application.education : {}),
  };

  const eduText = normalize(
    `${primaryEdu.degree || ''} ${primaryEdu.university || ''} ${primaryEdu.coursework || ''} ${cvText}`
  );
  const posText = normalize(`${position.title || ''} ${position.department || ''} ${position.eligibility || ''}`);

  const degreeKeywords = ['computer science', 'software engineering', 'artificial intelligence', 'data science', 'information technology', 'engineering', 'analytics', 'cybersecurity', 'design', 'bs', 'bsc', 'bachelor', 'ms', 'msc', 'master'];
  const relevantKeywords = degreeKeywords.filter((kw) => posText.includes(kw));
  const checkSet = relevantKeywords.length ? relevantKeywords : ['computer science', 'software', 'engineering', 'data', 'bachelor', 'bs', 'bsc', 'master'];
  const matchedKeywords = checkSet.filter((kw) => eduText.includes(kw));
  const degreeRelevance = primaryEdu.degree
    ? Math.min(100, Math.round(50 + (matchedKeywords.length / Math.max(1, checkSet.length)) * 50))
    : matchedKeywords.length
    ? 60
    : 20;

  let cgpaScore = primaryEdu.degree ? 50 : 25;
  const rawCgpa = parseFloat(primaryEdu.cgpa);
  if (!Number.isNaN(rawCgpa) && rawCgpa > 0) {
    if (String(primaryEdu.cgpaType || '').toLowerCase() === 'percentage' || rawCgpa > 4.0) {
      cgpaScore = Math.max(0, Math.min(100, Math.round(rawCgpa)));
    } else {
      cgpaScore = Math.max(0, Math.min(100, Math.round((rawCgpa / 4.0) * 100)));
    }
  }

  const componentScore = Math.round(degreeRelevance * 0.5 + cgpaScore * 0.5);
  return {
    componentScore,
    matched: primaryEdu.degree ? [primaryEdu.degree] : matchedKeywords.slice(0, 2),
    missing: primaryEdu.degree ? [] : ['Degree or CGPA details could not be verified'],
  };
}

function scoreDomainEvidence({ entries, text, position, keywords, label }) {
  const domainTerms = uniqueDomainTerms(position);
  const combined = normalize(`${JSON.stringify(entries)} ${text}`);
  const domainMatches = domainTerms.filter((term) => containsTerm(combined, term));
  const count = list(entries).length;
  const hasActionKeywords = keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(combined));

  let componentScore = 20;
  if (count > 0 || hasActionKeywords) {
    const base = Math.min(60, count * 25 + (hasActionKeywords ? 25 : 0));
    const domainBonus = domainTerms.length
      ? Math.round((domainMatches.length / Math.min(4, domainTerms.length)) * 40)
      : 25;
    componentScore = Math.min(100, Math.max(35, base + domainBonus));
  }

  return {
    componentScore,
    matched: domainMatches.length
      ? domainMatches.slice(0, 4)
      : count > 0 || hasActionKeywords
      ? [`${label} evidence provided`]
      : [],
    missing: count === 0 && !hasActionKeywords ? [`Evidence for ${label.toLowerCase()} was limited`] : [],
  };
}

function uniqueDomainTerms(position) {
  const terms = [
    ...list(position.requiredSkills),
    ...list(position.preferredSkills),
    ...String(position.department || '').split(/\s+/),
  ]
    .map((t) => String(t || '').trim())
    .filter((t) => t.length >= 2);
  return [...new Set(terms)];
}

export function createFallbackScreening({ application, position, criteria, extraction }) {
  const cvText = normalize(extraction?.text);
  const extracted = extraction?.extracted || {};
  const skills = [...list(application.skills), ...list(extracted.skills)].map(normalize);
  const required = list(position.requiredSkills);
  const preferred = list(position.preferredSkills);
  const criteriaItems = list(criteria?.items).filter((item) => item.enabled !== false);
  const defaults = [
    { key: 'education', label: 'Education & Academics', weight: 20 },
    { key: 'skills', label: 'Technical Skills & Tools', weight: 30 },
    { key: 'projects', label: 'Projects & Coursework', weight: 20 },
    { key: 'experience', label: 'Internship / Experience', weight: 20 },
    { key: 'certifications', label: 'Certifications & Courses', weight: 10 },
  ];
  const items = criteriaItems.length ? criteriaItems : defaults;
  const evidence = [];
  const gaps = [];
  const breakdown = [];
  let weightedSum = 0;

  const needsManualReview = Boolean(extraction?.needsManualReview);
  if (needsManualReview) {
    gaps.push('Scanned or low-text CV detected (< 200 chars); manual HR review recommended.');
  }

  for (const item of items) {
    const weight = Math.max(0, Number(item.weight) || 0);
    let componentScore = 0;
    let matched = [];
    let missing = [];

    if (item.key === 'skills') {
      const targets = required.length ? required : preferred;
      matched = targets.filter((skill) => matchesSkill(skills, cvText, skill));
      missing = targets.filter((skill) => !matched.includes(skill));
      const requiredRatio = targets.length ? matched.length / targets.length : skills.length ? 0.65 : 0;
      const preferredMatches = preferred.filter((skill) => matchesSkill(skills, cvText, skill)).length;
      const preferredRatio = preferred.length ? preferredMatches / preferred.length : requiredRatio;
      componentScore = Math.min(100, Math.round(requiredRatio * 80 + preferredRatio * 20));
    } else if (item.key === 'education') {
      const res = scoreEducation(application, extracted, cvText, position);
      componentScore = res.componentScore;
      matched = res.matched;
      missing = res.missing;
    } else if (item.key === 'projects') {
      const projectEntries = [...list(application.projects), ...list(extracted.projects)];
      const res = scoreDomainEvidence({
        entries: projectEntries,
        text: cvText,
        position,
        keywords: ['project', 'developed', 'built', 'implemented', 'designed', 'deployed'],
        label: item.label,
      });
      componentScore = res.componentScore;
      matched = res.matched;
      missing = res.missing;
    } else if (item.key === 'experience') {
      const expEntries = [...list(application.experience), ...list(extracted.experience)];
      const res = scoreDomainEvidence({
        entries: expEntries,
        text: cvText,
        position,
        keywords: ['intern', 'internship', 'experience', 'employment', 'worked', 'developer', 'engineer'],
        label: item.label,
      });
      componentScore = res.componentScore;
      matched = res.matched;
      missing = res.missing;
    } else {
      const certs = [
        ...new Set([...list(application.certifications), ...list(extracted.certifications)].map((c) => String(c).trim()).filter(Boolean)),
      ];
      const domainTerms = uniqueDomainTerms(position);
      const relevantCerts = certs.filter(
        (cert) => !domainTerms.length || domainTerms.some((term) => containsTerm(cert, term)) || /\b(certified|certificate|course|specialization|aws|google|meta|coursera|udemy)\b/i.test(cert)
      );
      const hasPositiveCertMention = /(?<!\bno\s)\b(?:certified\s+[a-z]+|certification\s+in|certificate\s+of|course\s+completion)\b/i.test(cvText);
      const relevantCount = relevantCerts.length || (hasPositiveCertMention ? 1 : 0);
      componentScore = Math.min(100, relevantCount * 50);
      if (relevantCount > 0) matched = relevantCerts.length ? relevantCerts.slice(0, 4) : ['Certification mentioned in CV'];
      else missing = ['No relevant certifications detected'];
    }

    const points = Math.round(((weight * componentScore) / 100) * 100) / 100;
    weightedSum += weight * componentScore;
    if (weight > 0) {
      if (matched.length) evidence.push(...matched.map((entry) => `${item.label}: ${entry}`));
      if (missing.length) gaps.push(...missing.map((entry) => `${item.label}: ${entry}`));
    }
    breakdown.push({
      key: item.key,
      label: item.label,
      weight,
      enabled: item.enabled !== false,
      score: componentScore,
      points,
      matched,
      missing,
    });
  }

  const totalWeight = breakdown.reduce((sum, item) => sum + item.weight, 0) || 100;
  const score = Math.max(0, Math.min(100, Math.round(weightedSum / totalWeight)));
  const threshold = Number(criteria?.autoFlagThreshold ?? 80);
  const summary = needsManualReview
    ? 'Limited readable CV text was extracted (< 200 characters). Manual HR review of the attached CV file is recommended.'
    : score >= threshold
    ? 'The application shows a strong initial alignment with the position criteria. HR review is recommended.'
    : score >= 60
    ? 'The application shows partial alignment with the position criteria. Review the evidence and gaps before deciding.'
    : 'The available application and CV evidence shows limited alignment with the configured criteria. Manual review is recommended.';

  const recommendation = needsManualReview
    ? 'manual_review'
    : score >= threshold
    ? 'priority_review'
    : score >= 60
    ? 'review'
    : 'manual_review';

  return screeningResultSchema.parse({
    score,
    breakdown,
    strengths: [...new Set(evidence)].slice(0, 10),
    gaps: [...new Set(gaps)].slice(0, 10),
    summary,
    recommendation,
    autoFlagThreshold: threshold,
    needsManualReview,
    provider: 'deterministic-fallback',
    disclaimer: 'Automated screening is advisory only. HR makes all hiring decisions.',
    screenedAt: new Date().toISOString(),
  });
}
