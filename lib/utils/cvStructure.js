/**
 * Pure helpers that turn raw CV section lines (as extracted from PDF/DOCX text)
 * into structured experience and project entries the application form can render.
 */

const DATE_RANGE_RE =
  /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{4})\s*(?:[-–—]|to)\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{4}|present|current)/i;

const COMPANY_SUFFIX_RE =
  /(?:ltd|limited|inc|corp|corporation|technologies|technology|tech|systems|solutions|university|institute|company|enterprises|bank|studio|studios|labs?|group)\s*\.?\s*$/i;

const ROLE_HINT_RE =
  /\b(?:intern|internship|developer|engineer|manager|analyst|designer|lead|assistant|consultant|architect|officer|executive|specialist|trainee|coordinator|administrator|researcher|teacher|instructor|director|head)\b/i;

function isBulletLine(line) {
  return /^[-•*·▪◦]/.test(String(line).trim());
}

function cleanup(value) {
  return String(value)
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when a non-bullet line is likely a header (role/company) rather than prose. */
function looksLikeHeader(line) {
  if (!line || line.length > 90) return false;
  if (/^[a-z]/.test(line)) return false;
  if (!DATE_RANGE_RE.test(line) && /:\s*\S/.test(line)) return false;
  return true;
}

function resolveHeader(headers) {
  const list = headers
    .flatMap((h) => String(h).split(/\s+[-–|·]\s+|\s+at\s+/i))
    .map((s) => s.trim())
    .filter(Boolean);
  if (!list.length) return { role: '', organization: '' };
  const company = list.find((l) => COMPANY_SUFFIX_RE.test(l));
  if (company) {
    return { organization: company, role: list.find((l) => l !== company) || '' };
  }
  const roleFirst = list.find((l) => ROLE_HINT_RE.test(l));
  if (roleFirst) {
    return { role: roleFirst, organization: list.find((l) => l !== roleFirst) || '' };
  }
  return { role: list[0], organization: list[1] || '' };
}

/** Turns raw experience-section lines into structured entries the form can render. */
export function structureExperience(lines) {
  const entries = [];
  let cur = null;

  const startEntry = () => {
    cur = { header: [], duration: '', description: [] };
  };
  const flush = () => {
    if (!cur) return;
    const { role, organization } = resolveHeader(cur.header);
    entries.push({
      organization,
      role,
      duration: cur.duration,
      description: cur.description.join('\n'),
    });
    cur = null;
  };

  for (const raw of lines) {
    const line = String(raw).replace(/^[-•*·▪◦]\s*/, '').trim();
    if (!line) continue;
    const bullet = isBulletLine(raw);
    const dateMatch = raw.match(DATE_RANGE_RE);

    if (!bullet && dateMatch) {
      const rest = cleanup(raw.replace(dateMatch[0], ' '));
      const parts = rest.split(/\s+[-–|·]\s+|\s+at\s+/i).map((p) => p.trim()).filter(Boolean);
      if (!cur || cur.duration || cur.description.length) {
        flush();
        startEntry();
      }
      cur.duration = dateMatch[0].replace(/\s+/g, ' ').trim();
      cur.header.push(...parts);
      continue;
    }

    if (!bullet && looksLikeHeader(line)) {
      if (!cur) startEntry();
      else if (cur.duration || cur.description.length) {
        flush();
        startEntry();
      }
      cur.header.push(line);
      continue;
    }

    if (cur) cur.description.push(line);
  }
  flush();

  return entries
    .filter((entry) => entry.role || entry.organization || entry.description)
    .slice(0, 20);
}

/** Turns raw project-section lines into named project cards. */
export function structureProjects(lines) {
  const entries = [];
  let current = null;
  const flush = () => {
    if (current) entries.push({ ...current, description: current.description.join('\n') });
    current = null;
  };

  for (const raw of lines) {
    const line = String(raw).replace(/^[-•*·▪◦]\s*/, '').trim();
    if (!line) continue;
    if (!isBulletLine(raw)) {
      flush();
      const linkMatch = line.match(/https?:\/\/\S+/);
      const name = line
        .replace(/\([^)]*\)/g, '')
        .replace(/https?:\/\/\S+/g, '')
        .replace(/\s+[-–|]\s+.*$/, '')
        .trim()
        .slice(0, 120);
      current = { name, description: [], link: linkMatch ? linkMatch[0] : '' };
    } else if (current) {
      current.description.push(line);
    }
  }
  flush();
  return entries.filter((p) => p.name || p.description.length).slice(0, 20);
}
