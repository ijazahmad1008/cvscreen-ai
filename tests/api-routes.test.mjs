import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { __setMockHeaders, __setMockCookies, __resetMocks } from 'next/headers';
import { POST as signupPOST } from '@/app/api/auth/signup/route';
import { POST as loginPOST } from '@/app/api/auth/login/route';
import { GET as positionsGET, POST as positionsPOST } from '@/app/api/admin/positions/route';
import { GET as interviewsGET, POST as interviewsPOST, PATCH as interviewsPATCH, DELETE as interviewsDELETE } from '@/app/api/admin/interviews/route';
import { PATCH as candidatePATCH, DELETE as candidateDELETE } from '@/app/api/admin/candidates/[id]/route';
import { PUT as criteriaPUT } from '@/app/api/admin/criteria/[positionId]/route';
import { POST as uploadPOST } from '@/app/api/applications/upload/route';
import { GET as notificationsGET } from '@/app/api/applicant/notifications/route';
import { GET as trackGET } from '@/app/api/track/route';
import {
  usersRepository,
  applicantsRepository,
  applicationsRepository,
  screeningsRepository,
  extractionsRepository,
  messagesRepository,
  emailLogsRepository,
} from '@/lib/repositories';
import { hashPassword } from '@/lib/auth/password';
import { APPLICANT_COOKIE_NAME, HR_COOKIE_NAME, signSession } from '@/lib/auth/session';

function jsonReq(url, method, body, headers = {}) {
  return new Request(url, {
    method,
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `198.51.100.${Math.floor(Math.random() * 200) + 1}`, ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function buildMinimalPdfBuffer(lines) {
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const textOps = lines.map((line, i) => `1 0 0 1 50 ${760 - i * 18} Tm (${esc(line)}) Tj`).join('\n');
  const stream = `BT\n/F1 11 Tf\n${textOps}\nET\n`;
  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream\nendobj\n`,
  ];
  let body = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(body, 'utf8'));
    body += obj;
  }
  const xrefPos = Buffer.byteLength(body, 'utf8');
  body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(body, 'utf8');
}

describe('API Route Handlers Module (Auth, Positions, Interviews, Messages, Track, Candidates)', () => {
  let tmpRoot;
  let prevDriver;
  let prevDataDir;
  let prevCvDir;
  let hrUser;
  let hrToken;
  let applicantUser;
  let applicantToken;
  let createdPositionId;
  let createdApp;

  before(async () => {
    prevDriver = process.env.DATA_DRIVER;
    prevDataDir = process.env.DATA_DIR;
    prevCvDir = process.env.CV_DIR;

    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cvscreen-api-unit-'));
    process.env.DATA_DRIVER = 'json';
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.CV_DIR = path.join(tmpRoot, 'cvs');

    // Seed one HR account and one legacy admin account to test strict HR-only enforcement
    hrUser = await usersRepository.create({
      name: 'HR Manager',
      email: 'hr-test@cvscreen.ai',
      passwordHash: await hashPassword('Reviewer123!'),
      role: 'hr',
    });
    await usersRepository.create({
      name: 'Legacy Admin',
      email: 'admin-legacy@cvscreen.ai',
      passwordHash: await hashPassword('Admin123!'),
      role: 'admin',
    });
    hrToken = await signSession({ sub: hrUser.id, email: hrUser.email, name: hrUser.name, role: 'hr' });
  });

  afterEach(() => {
    __resetMocks();
  });

  after(() => {
    if (prevDriver === undefined) delete process.env.DATA_DRIVER; else process.env.DATA_DRIVER = prevDriver;
    if (prevDataDir === undefined) delete process.env.DATA_DIR; else process.env.DATA_DIR = prevDataDir;
    if (prevCvDir === undefined) delete process.env.CV_DIR; else process.env.CV_DIR = prevCvDir;
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('POST /api/auth/signup registers applicant, populates applicants table, sets applicant cookie, and blocks duplicates', async () => {
    const res = await signupPOST(jsonReq('http://localhost/api/auth/signup', 'POST', {
      name: 'Zainab Khan',
      email: 'zainab@example.com',
      password: 'Password123!',
      phone: '+923111234567',
      city: 'Islamabad',
    }));
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.equal(data.user.role, 'applicant');
    assert.ok(res.cookies.get(APPLICANT_COOKIE_NAME)?.value);

    applicantUser = data.user;
    applicantToken = await signSession({ sub: applicantUser.id, email: applicantUser.email, name: applicantUser.name, role: 'applicant' });

    // Dedicated applicants collection automatically populated
    const applicantRow = await applicantsRepository.getByUserId(applicantUser.id);
    assert.ok(applicantRow);
    assert.equal(applicantRow.email, 'zainab@example.com');

    // Duplicate email rejected with 409
    const dupRes = await signupPOST(jsonReq('http://localhost/api/auth/signup', 'POST', {
      name: 'Zainab Duplicate',
      email: 'zainab@example.com',
      password: 'Password123!',
    }));
    assert.equal(dupRes.status, 409);
  });

  it('POST /api/auth/login enforces strict HR vs Applicant portal isolation and blocks legacy admin login', async () => {
    // HR logs into HR portal -> sets HR cookie
    const hrOk = await loginPOST(jsonReq('http://localhost/api/auth/login', 'POST', {
      email: 'hr-test@cvscreen.ai',
      password: 'Reviewer123!',
      portal: 'admin',
    }));
    assert.equal(hrOk.status, 200);
    assert.ok(hrOk.cookies.get(HR_COOKIE_NAME)?.value);

    // Legacy admin account blocked from HR portal
    const adminBlocked = await loginPOST(jsonReq('http://localhost/api/auth/login', 'POST', {
      email: 'admin-legacy@cvscreen.ai',
      password: 'Admin123!',
      portal: 'admin',
    }));
    assert.equal(adminBlocked.status, 403);

    // Applicant blocked from HR portal
    const appOnHr = await loginPOST(jsonReq('http://localhost/api/auth/login', 'POST', {
      email: 'zainab@example.com',
      password: 'Password123!',
      portal: 'admin',
    }));
    assert.equal(appOnHr.status, 403);

    // HR blocked from Applicant portal
    const hrOnApp = await loginPOST(jsonReq('http://localhost/api/auth/login', 'POST', {
      email: 'hr-test@cvscreen.ai',
      password: 'Reviewer123!',
      portal: 'applicant',
    }));
    assert.equal(hrOnApp.status, 401);
  });

  it('GET/POST /api/admin/positions enforces HR auth and persists salary, timing, and skills', async () => {
    // Applicant cannot access HR positions API
    __setMockHeaders({ 'x-cvscreen-portal': 'hr' });
    __setMockCookies({ [APPLICANT_COOKIE_NAME]: applicantToken });
    const unauth = await positionsGET();
    assert.equal(unauth.status, 401);

    // HR can create and list positions
    __setMockCookies({ [HR_COOKIE_NAME]: hrToken });
    const createRes = await positionsPOST(jsonReq('http://localhost/api/admin/positions', 'POST', {
      title: 'Full Stack Intern',
      department: 'Engineering',
      location: 'Remote',
      workMode: 'Remote',
      duration: '3 Months',
      timing: 'Mon-Fri 9 AM - 5 PM',
      stipend: 'PKR 40,000 / month',
      openings: 2,
      deadline: '2027-02-01',
      description: 'Build Next.js web applications.',
      requiredSkills: ['JavaScript', 'React'],
      status: 'open',
    }));
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    createdPositionId = created.position.id;
    assert.equal(created.position.stipend, 'PKR 40,000 / month');
    assert.equal(created.position.timing, 'Mon-Fri 9 AM - 5 PM');

    const listRes = await positionsGET();
    assert.equal(listRes.status, 200);
    assert.equal((await listRes.json()).positions.length, 1);
  });

  it('POST/PATCH/GET /api/admin/interviews delivers to portal + messages + email_logs + Track API + Applicant Notifications', async () => {
    createdApp = await applicationsRepository.create({
      userId: applicantUser.id,
      positionId: createdPositionId,
      status: 'shortlisted',
      submittedAt: new Date().toISOString(),
      personal: { name: 'Zainab Khan', email: 'zainab@example.com', phone: '+923111234567', location: 'Islamabad' },
      skills: ['JavaScript', 'React'],
    });

    // HR schedules interview with deadline + immediate email trigger
    __setMockHeaders({ 'x-cvscreen-portal': 'hr' });
    __setMockCookies({ [HR_COOKIE_NAME]: hrToken });
    const postRes = await interviewsPOST(jsonReq('http://localhost/api/admin/interviews', 'POST', {
      applicationId: createdApp.id,
      date: '2026-12-29',
      time: '15:00',
      mode: 'Google Meet',
      meetingLink: 'https://meet.google.com/xyz-abcd-efg',
      deadline: '2026-12-27',
      notes: 'Please confirm your slot before the deadline.',
      sendEmail: true,
    }));
    assert.equal(postRes.status, 200);
    const postData = await postRes.json();
    assert.equal(postData.interview.deadline, '2026-12-27');
    assert.ok(postData.mailtoUrl.includes('zainab%40example.com'));

    // Explicit Trigger Email action (PATCH)
    const patchRes = await interviewsPATCH(jsonReq('http://localhost/api/admin/interviews', 'PATCH', {
      action: 'send_email',
      interviewId: postData.interview.id,
    }));
    assert.equal(patchRes.status, 200);
    const patchData = await patchRes.json();
    assert.ok(patchData.mailtoUrl.includes('2026-12-27'));

    // Verify GET returns interviews + emailLogs
    const getRes = await interviewsGET();
    const getData = await getRes.json();
    assert.equal(getData.interviews.length, 1);
    assert.ok(getData.emailLogs.length >= 2);
    assert.ok((await messagesRepository.getByRecipientUserId(applicantUser.id)).length >= 2);
    assert.ok((await emailLogsRepository.getByApplicationId(createdApp.id)).length >= 2);

    // Applicant receives notification with schedule, link & deadline
    __setMockHeaders({ 'x-cvscreen-portal': 'applicant' });
    __setMockCookies({ [APPLICANT_COOKIE_NAME]: applicantToken });
    const notifRes = await notificationsGET();
    assert.equal(notifRes.status, 200);
    const notifData = await notifRes.json();
    assert.ok(notifData.notifications.some((n) => n.description.includes('2026-12-29') && n.description.includes('2026-12-27')));

    // Public Track API returns schedule + deadline for matching email, 404 for wrong email
    const trackOk = await trackGET(jsonReq(`http://localhost/api/track?id=${encodeURIComponent(createdApp.trackingId)}&email=zainab@example.com`, 'GET'));
    assert.equal(trackOk.status, 200);
    const trackData = await trackOk.json();
    assert.equal(trackData.interview.deadline, '2026-12-27');
    assert.equal(trackData.interview.meetingLink, 'https://meet.google.com/xyz-abcd-efg');

    const trackWrongEmail = await trackGET(jsonReq(`http://localhost/api/track?id=${encodeURIComponent(createdApp.trackingId)}&email=other@example.com`, 'GET'));
    assert.equal(trackWrongEmail.status, 404);

    // HR can delete interview
    __setMockHeaders({ 'x-cvscreen-portal': 'hr' });
    __setMockCookies({ [HR_COOKIE_NAME]: hrToken });
    const delIv = await interviewsDELETE(jsonReq(`http://localhost/api/admin/interviews?id=${encodeURIComponent(postData.interview.id)}`, 'DELETE'));
    assert.equal(delIv.status, 200);
  });

  it('PATCH/DELETE /api/admin/candidates/[id] updates status, records messages/notes, and cascades delete cleanly', async () => {
    __setMockHeaders({ 'x-cvscreen-portal': 'hr' });
    __setMockCookies({ [HR_COOKIE_NAME]: hrToken });

    const statusRes = await candidatePATCH(
      jsonReq(`http://localhost/api/admin/candidates/${createdApp.id}`, 'PATCH', { action: 'status', status: 'selected', note: 'Offer extended' }),
      { params: Promise.resolve({ id: createdApp.id }) }
    );
    assert.equal(statusRes.status, 200);
    assert.equal((await applicationsRepository.getById(createdApp.id)).status, 'selected');

    const noteRes = await candidatePATCH(
      jsonReq(`http://localhost/api/admin/candidates/${createdApp.id}`, 'PATCH', { action: 'note', content: 'Excellent coding round' }),
      { params: Promise.resolve({ id: createdApp.id }) }
    );
    assert.equal(noteRes.status, 200);

    const delRes = await candidateDELETE(
      jsonReq(`http://localhost/api/admin/candidates/${createdApp.id}`, 'DELETE'),
      { params: Promise.resolve({ id: createdApp.id }) }
    );
    assert.equal(delRes.status, 200);
    assert.equal(await applicationsRepository.getById(createdApp.id), null);
    assert.equal((await messagesRepository.getByApplicationId(createdApp.id)).length, 0);
  });

  it('PUT /api/admin/criteria/[positionId] immediately rescores position candidates and updates both score and finalScore', async () => {
    // Create a submitted application with strong required skills (JavaScript, React) and ZERO certifications
    const app = await applicationsRepository.create({
      userId: applicantUser.id,
      positionId: createdPositionId,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      personal: { name: 'Rescore Candidate', email: 'rescore@example.com', phone: '+923001112233', location: 'Islamabad' },
      education: { degree: 'BS Software Engineering', university: 'IST', graduationYear: '2026', cgpa: '3.7' },
      skills: ['JavaScript', 'React'],
      projects: [{ name: 'Portal', description: 'Built with React and JavaScript' }],
      experience: [],
      certifications: [],
      screeningStatus: 'completed',
      screeningScore: 44,
    });
    await extractionsRepository.upsert({
      applicationId: app.id,
      cvId: 'cv_fake_1',
      text: 'Rescore Candidate. BS Software Engineering from IST. Skills: JavaScript, React. Built Portal project with React.',
      extracted: {
        skills: ['JavaScript', 'React'],
        education: [{ degree: 'BS Software Engineering', university: 'IST', cgpa: '3.7' }],
        projects: [{ name: 'Portal', description: 'Built with React' }],
        experience: [],
        certifications: [],
      },
      needsManualReview: false,
    });
    // Seed a legacy screening record with stale finalScore: 44 to verify our fix overwrites finalScore
    await screeningsRepository.upsert({
      applicationId: app.id,
      positionId: createdPositionId,
      score: 44,
      finalScore: 44,
      recommendation: 'manual_review',
      breakdown: [],
    });

    __setMockHeaders({ 'x-cvscreen-portal': 'hr' });
    __setMockCookies({ [HR_COOKIE_NAME]: hrToken });

    // 1. Change criteria to Certifications = 100%, all other 4 criteria = 0%
    const certOnlyRes = await criteriaPUT(
      jsonReq(`http://localhost/api/admin/criteria/${createdPositionId}`, 'PUT', {
        autoFlagThreshold: 80,
        items: [
          { key: 'education', weight: 0, enabled: true },
          { key: 'skills', weight: 0, enabled: true },
          { key: 'projects', weight: 0, enabled: true },
          { key: 'experience', weight: 0, enabled: true },
          { key: 'certifications', weight: 100, enabled: true },
        ],
      }),
      { params: Promise.resolve({ positionId: createdPositionId }) }
    );
    assert.equal(certOnlyRes.status, 200);
    const certOnlyBody = await certOnlyRes.json();
    assert.equal(certOnlyBody.rescoredCount, 1);

    const updatedApp0 = await applicationsRepository.getById(app.id);
    const updatedScr0 = await screeningsRepository.getByApplicationId(app.id);
    assert.equal(updatedApp0.screeningScore, 0);
    assert.equal(updatedScr0.score, 0);
    assert.equal(updatedScr0.finalScore, 0);

    // 2. Change criteria to Technical Skills = 100%, all other 4 criteria = 0%
    const skillsOnlyRes = await criteriaPUT(
      jsonReq(`http://localhost/api/admin/criteria/${createdPositionId}`, 'PUT', {
        autoFlagThreshold: 80,
        items: [
          { key: 'education', weight: 0, enabled: true },
          { key: 'skills', weight: 100, enabled: true },
          { key: 'projects', weight: 0, enabled: true },
          { key: 'experience', weight: 0, enabled: true },
          { key: 'certifications', weight: 0, enabled: true },
        ],
      }),
      { params: Promise.resolve({ positionId: createdPositionId }) }
    );
    assert.equal(skillsOnlyRes.status, 200);
    const updatedApp100 = await applicationsRepository.getById(app.id);
    const updatedScr100 = await screeningsRepository.getByApplicationId(app.id);
    assert.equal(updatedApp100.screeningScore, 100);
    assert.equal(updatedScr100.score, 100);
    assert.equal(updatedScr100.finalScore, 100);
  });

  it('POST /api/applications/upload rejects non-CV assignment PDFs with 422 and accepts authentic CVs with 200', async () => {
    __setMockHeaders({ 'x-cvscreen-portal': 'applicant' });
    __setMockCookies({ [APPLICANT_COOKIE_NAME]: applicantToken });

    // 1. Build a real PDF containing a university assignment (NOT a CV)
    const assignmentPdfBytes = buildMinimalPdfBuffer([
      'CS-201 Data Structures and Algorithms',
      'Assignment #3',
      'Submitted by: Ali Ahmad',
      'Submitted to: Dr. Kamran Khan',
      'Roll No: 22-CS-105 | Total Marks: 25',
      'Question 1: Implement a Binary Search Tree in C++ with insert and delete.',
      'Question 2: Compare the time complexity of Merge Sort and Quick Sort.',
    ]);
    const badForm = new FormData();
    badForm.append('file', new File([assignmentPdfBytes], 'DS_Assignment_3.pdf', { type: 'application/pdf' }));
    const badReq = new Request('http://localhost/api/applications/upload', {
      method: 'POST',
      headers: { 'x-forwarded-for': '198.51.100.211' },
      body: badForm,
    });
    const badRes = await uploadPOST(badReq);
    assert.equal(badRes.status, 422);
    const badData = await badRes.json();
    assert.equal(badData.reason, 'academic_assignment');
    assert.match(badData.error, /assignment|CV|Resume/i);

    // 2. Upload real authentic CV PDF (Test_Candidate_CV.pdf)
    const testPdfPath = path.resolve(process.cwd(), '..', 'Test_Candidate_CV.pdf');
    const cvBytes = fs.readFileSync(testPdfPath);
    const goodForm = new FormData();
    goodForm.append('file', new File([cvBytes], 'Test_Candidate_CV.pdf', { type: 'application/pdf' }));
    const goodReq = new Request('http://localhost/api/applications/upload', {
      method: 'POST',
      headers: { 'x-forwarded-for': '198.51.100.212' },
      body: goodForm,
    });
    const goodRes = await uploadPOST(goodReq);
    assert.equal(goodRes.status, 200);
    const goodData = await goodRes.json();
    assert.ok(goodData.cvId);
    assert.equal(goodData.cvName, 'Test_Candidate_CV.pdf');
  });
});
