import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function walkJsx(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkJsx(full));
    else if (entry.name.endsWith('.jsx')) out.push(full);
  }
  return out;
}

describe('UI Components & Static Regression Guard Module', () => {
  it('verifies fake comments, nonsensical hero tagline, and AI em-dashes are removed from public landing & layout', () => {
    const landingPath = path.join(ROOT, 'components', 'landing', 'LandingPageClient.jsx');
    const layoutPath = path.join(ROOT, 'app', 'layout.jsx');
    const landingSrc = fs.readFileSync(landingPath, 'utf8');
    const layoutSrc = fs.readFileSync(layoutPath, 'utf8');
    assert.equal(/What Our Users Say/i.test(landingSrc), false, 'Fake testimonials heading still found');
    assert.equal(/const TESTIMONIALS/i.test(landingSrc), false, 'Fake TESTIMONIALS array still found');
    assert.equal(/Smarter Hiring/i.test(landingSrc), false, 'Smarter Hiring tagline still found on landing');
    assert.equal(/Smarter Hiring/i.test(layoutSrc), false, 'Smarter Hiring tagline still found in layout');
    assert.equal(landingSrc.includes('—'), false, 'Em-dash still found in landing page');
    assert.equal(landingSrc.includes('–'), false, 'En-dash still found in landing page');
    assert.equal(/positions\.filter\([^)]+\)\.length\s*\|\|\s*[12]/.test(landingSrc), false, 'Fake fallback position counts still found on landing page');
    assert.ok(landingSrc.includes('Currently Open Internships'), 'Live open internships section missing on landing page');
    assert.ok(landingSrc.includes('Core Engineering'), 'Core Engineering & Creative Domains section missing on landing page');
    assert.ok(landingSrc.includes('Executive Leadership'), 'Executive Leadership & Global Impact section missing on landing page');
    assert.equal(/How SectionSoft|Everything You Need to Apply|AI Analysis|Transparent AI|CV Screening|\bAI\b/.test(landingSrc), false, 'AI/screening wording or removed sections still found on public landing page');
    assert.equal(/AI-Powered|CV Screening/.test(layoutSrc), false, 'AI/CV Screening wording still found in layout metadata');
    const brandSrc = fs.readFileSync(path.join(ROOT, 'components', 'ui', 'BrandLogo.jsx'), 'utf8');
    assert.equal(/>\s*AI\s*</.test(brandSrc), false, 'AI badge still found next to SectionSoft in BrandLogo');
    const extractSrc = fs.readFileSync(path.join(ROOT, 'app', 'api', 'applications', 'extract', 'route.js'), 'utf8');
    assert.equal(/message:\s*['"][^'"]*(?:AI-powered|AI extracted|local parser|GEMINI_API_KEY)/i.test(extractSrc), false, 'Internal AI/parser wording still exposed to applicants in extract route');
    assert.ok(landingSrc.includes('/images/company-hero.jpg'), 'Company hero image missing in landing page');
    assert.equal(fs.existsSync(path.join(ROOT, 'public', 'images', 'company-hero.jpg')), true, 'public/images/company-hero.jpg missing');
    assert.equal(fs.existsSync(path.join(ROOT, 'public', 'images', 'sectionsoft-logo.jpg')), true, 'public/images/sectionsoft-logo.jpg missing');
    assert.equal(fs.existsSync(path.join(ROOT, 'app', 'icon.png')), true, 'app/icon.png favicon missing');
    assert.equal(fs.existsSync(path.join(ROOT, 'lib', 'data', 'companyProfile.js')), true, 'companyProfile.js missing');
    assert.equal(fs.existsSync(path.join(ROOT, 'app', '(public)', 'about', 'page.jsx')), true, 'About & Help page missing');

    // Applicant login and track pages must not expose demo auto-fill credentials
    const loginSrc = fs.readFileSync(path.join(ROOT, 'app', '(public)', 'login', 'page.jsx'), 'utf8');
    assert.equal(/Demo Applicant Account|handleDemoFill|applicant@demo\.com/i.test(loginSrc), false, 'Applicant demo auto-fill still found on /login');
    const trackSrc = fs.readFileSync(path.join(ROOT, 'components', 'track', 'TrackClient.jsx'), 'utf8');
    assert.equal(/handleQuickDemo|applicant@demo\.com/i.test(trackSrc), false, 'Demo quick-fill still found on /track');
  });

  it('verifies every PascalCase JSX component tag across all components/ and app/ JSX files is imported or declared', () => {
    const allJsxFiles = [
      ...walkJsx(path.join(ROOT, 'components')),
      ...walkJsx(path.join(ROOT, 'app')),
    ];
    assert.ok(allJsxFiles.length >= 50);
    const missing = [];
    const builtins = new Set(['React', 'Fragment', 'Suspense']);

    for (const file of allJsxFiles) {
      const src = fs.readFileSync(file, 'utf8');
      const declared = new Set(builtins);

      // Capture imported identifiers (default & named)
      for (const m of src.matchAll(/import\s+([A-Z][A-Za-z0-9_]*)\s*(?:,|\s+from)/g)) declared.add(m[1]);
      for (const m of src.matchAll(/import[\s\S]*?\{([^}]+)\}\s*from/g)) {
        for (const part of m[1].split(',')) {
          const clean = part.trim().split(/\s+as\s+/).pop().trim();
          if (clean) declared.add(clean);
        }
      }
      // Capture locally declared components / destructured prop icons
      for (const m of src.matchAll(/(?:function|const|let|var|class)\s+([A-Z][A-Za-z0-9_]*)\b/g)) declared.add(m[1]);
      for (const m of src.matchAll(/:\s*([A-Z][A-Za-z0-9_]*)\b/g)) declared.add(m[1]);
      for (const m of src.matchAll(/(?:\{|\[|,)\s*([A-Z][A-Za-z0-9_]*)\s*(?:=|,|\}|\])/g)) declared.add(m[1]);

      // Scan JSX opening tags like <RefreshCw ... />
      for (const m of src.matchAll(/<([A-Z][A-Za-z0-9_]*)(?=[\s/>])/g)) {
        const tag = m[1];
        if (!declared.has(tag)) {
          missing.push(`${path.relative(ROOT, file)}: <${tag}> is not imported or declared`);
        }
      }
    }

    assert.deepEqual(missing, [], `Unresolved JSX component references:\n${missing.join('\n')}`);
  });

  it('verifies CandidateDossier includes CV highlighting and RefreshCw import', () => {
    const src = fs.readFileSync(path.join(ROOT, 'components', 'admin', 'CandidateDossier.jsx'), 'utf8');
    assert.ok(src.includes('tokenizeHighlightedCvText'));
    assert.ok(src.includes('RefreshCw'));
    assert.ok(src.includes('GPA / Score'));
  });

  it('prevents Next.js Router Cache apply->login redirect loop across signup, login, and apply links', () => {
    const positionsSrc = fs.readFileSync(path.join(ROOT, 'components', 'positions', 'PositionsClient.jsx'), 'utf8');
    const landingSrc = fs.readFileSync(path.join(ROOT, 'components', 'landing', 'LandingPageClient.jsx'), 'utf8');
    const posDetailSrc = fs.readFileSync(path.join(ROOT, 'app', '(public)', 'positions', '[id]', 'page.jsx'), 'utf8');
    assert.ok(positionsSrc.includes('prefetch={false}'), 'PositionsClient /apply links must disable prefetch');
    assert.ok(landingSrc.includes('prefetch={false}'), 'LandingPageClient /apply links must disable prefetch');
    assert.ok(posDetailSrc.includes('prefetch={false}'), 'Position detail /apply links must disable prefetch');

    const loginSrc = fs.readFileSync(path.join(ROOT, 'app', '(public)', 'login', 'page.jsx'), 'utf8');
    const signupSrc = fs.readFileSync(path.join(ROOT, 'app', '(public)', 'signup', 'page.jsx'), 'utf8');
    assert.ok(loginSrc.includes('window.location.assign'), 'Applicant login must use full navigation to clear Router Cache');
    assert.ok(signupSrc.includes('window.location.assign'), 'Applicant signup must use full navigation to clear Router Cache');
    assert.ok(signupSrc.includes('useSearchParams'), 'Applicant signup must preserve redirect query param');
    assert.ok(signupSrc.includes('Suspense'), 'Applicant signup must wrap useSearchParams in Suspense');

    const proxySrc = fs.readFileSync(path.join(ROOT, 'proxy.js'), 'utf8');
    assert.ok(
      proxySrc.includes("searchParams.get('expired') === '1'"),
      'Proxy must clear stale applicant cookie on expired=1'
    );
  });
});
