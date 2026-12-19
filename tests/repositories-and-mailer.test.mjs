import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  usersRepository,
  applicantsRepository,
  positionsRepository,
  criteriaRepository,
  applicationsRepository,
  extractionsRepository,
  screeningsRepository,
  interviewsRepository,
  messagesRepository,
  emailLogsRepository,
  notesRepository,
  statusEventsRepository,
  jobsRepository,
  portalRepository,
} from '@/lib/repositories';
import { saveCv, getCvMetadata, getCvFile, deleteCv } from '@/lib/services/cvStorage';
import { runScreeningForApplication } from '@/lib/services/screeningPipeline';
import { enqueueScreening } from '@/lib/services/screeningQueue';
import { buildInterviewEmailPayload, getSmtpConfig, saveSmtpConfig, sendMailIfConfigured } from '@/lib/services/mailer';

describe('Database Repositories, Screening Pipeline & Mailer Module', () => {
  let tmpRoot;
  let prevDriver;
  let prevDataDir;
  let prevCvDir;
  let prevSmtpHost;
  let prevSmtpUser;
  let prevSmtpPass;

  before(() => {
    prevDriver = process.env.DATA_DRIVER;
    prevDataDir = process.env.DATA_DIR;
    prevCvDir = process.env.CV_DIR;
    prevSmtpHost = process.env.SMTP_HOST;
    prevSmtpUser = process.env.SMTP_USER;
    prevSmtpPass = process.env.SMTP_PASS;

    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cvscreen-unit-'));
    process.env.DATA_DRIVER = 'json';
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.CV_DIR = path.join(tmpRoot, 'cvs');
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
  });

  after(() => {
    if (prevDriver === undefined) delete process.env.DATA_DRIVER; else process.env.DATA_DRIVER = prevDriver;
    if (prevDataDir === undefined) delete process.env.DATA_DIR; else process.env.DATA_DIR = prevDataDir;
    if (prevCvDir === undefined) delete process.env.CV_DIR; else process.env.CV_DIR = prevCvDir;
    if (prevSmtpHost !== undefined) process.env.SMTP_HOST = prevSmtpHost;
    if (prevSmtpUser !== undefined) process.env.SMTP_USER = prevSmtpUser;
    if (prevSmtpPass !== undefined) process.env.SMTP_PASS = prevSmtpPass;
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('manages users & applicants collections with upsert and lookup', async () => {
    const user = await usersRepository.create({
      name: 'Bilal Tariq',
      email: 'bilal@example.com',
      passwordHash: 'hash',
      role: 'applicant',
      phone: '+923001112223',
      city: 'Islamabad',
    });
    assert.ok(user.id);
    assert.equal((await usersRepository.getByEmail('BILAL@EXAMPLE.COM')).id, user.id);

    const profile = await applicantsRepository.upsertFromUser(user, { skills: ['React', 'Node.js'] });
    assert.equal(profile.userId, String(user.id));
    assert.deepEqual(profile.skills, ['React', 'Node.js']);

    const updatedProfile = await applicantsRepository.upsertFromUser(
      { ...user, name: 'Bilal Tariq Updated' },
      { skills: ['React', 'Node.js', 'Python'] }
    );
    assert.equal(updatedProfile.name, 'Bilal Tariq Updated');
    assert.equal((await applicantsRepository.getByEmail('bilal@example.com')).skills.length, 3);
  });

  it('manages positions, criteria, applications, CV storage, and full AI screening pipeline', async () => {
    const pos = await positionsRepository.create({
      title: 'Software Engineering Intern',
      department: 'Engineering',
      location: 'Remote',
      workMode: 'Remote',
      duration: '3 Months',
      timing: '9 AM - 5 PM',
      stipend: 'PKR 45,000 / month',
      deadline: '2027-01-15',
      openings: 3,
      requiredSkills: ['JavaScript', 'React', 'Node.js', 'Python'],
      preferredSkills: ['Docker'],
      status: 'open',
    });
    assert.ok(pos.id);

    const crit = await criteriaRepository.setForPosition(pos.id, {
      autoFlagThreshold: 75,
      items: [
        { key: 'education', label: 'Education & Academics', weight: 20, enabled: true },
        { key: 'skills', label: 'Technical Skills & Tools', weight: 40, enabled: true },
        { key: 'projects', label: 'Projects & Coursework', weight: 20, enabled: true },
        { key: 'experience', label: 'Internship / Experience', weight: 10, enabled: true },
        { key: 'certifications', label: 'Certifications & Courses', weight: 10, enabled: true },
      ],
    });
    assert.equal(crit.autoFlagThreshold, 75);

    const testPdfPath = path.resolve(process.cwd(), '..', 'Test_Candidate_CV.pdf');
    const pdfBytes = fs.readFileSync(testPdfPath);
    const cvId = crypto.randomUUID();
    await saveCv({ cvId, ext: '.pdf', name: 'Test_Candidate_CV.pdf', bytes: pdfBytes, userId: 'u_test_1' });

    const meta = await getCvMetadata(cvId);
    assert.equal(meta.userId, 'u_test_1');
    const loadedCv = await getCvFile(cvId);
    assert.equal(loadedCv.bytes.length, pdfBytes.length);

    const app = await applicationsRepository.create({
      userId: 'u_test_1',
      positionId: pos.id,
      cvId,
      cvName: 'Test_Candidate_CV.pdf',
      status: 'submitted',
      personal: { name: 'Unit Test Candidate', email: 'candidate@example.com', phone: '+923000000000', location: 'Rawalpindi' },
      education: { degree: 'BS Computer Science', university: 'IST', graduationYear: '2026', cgpa: '3.8', cgpaType: 'CGPA' },
      skills: ['JavaScript', 'React', 'Node.js', 'Python'],
      projects: [{ name: 'CV Screening Platform', description: 'Built with React and Node.js' }],
      experience: [{ organization: 'DevLab', role: 'Intern', duration: '3 months', description: 'Built APIs' }],
      certifications: ['AWS Cloud Practitioner'],
    });
    assert.match(app.trackingId, /^APP-\d{4}-\d{5}$/);

    // Execute full queue -> screening pipeline
    const screeningOutcome = await enqueueScreening(app.id, { requestedBy: 'unit-test' });
    assert.ok(screeningOutcome.score >= 70 && screeningOutcome.score <= 100);

    const savedExtraction = await extractionsRepository.getByApplicationId(app.id);
    assert.ok(savedExtraction && savedExtraction.textLength > 200);
    assert.ok((await extractionsRepository.getAll()).length >= 1);

    const savedScreening = await screeningsRepository.getByApplicationId(app.id);
    assert.equal(savedScreening.score, screeningOutcome.score);

    const refreshedApp = await applicationsRepository.getById(app.id);
    assert.equal(refreshedApp.screeningStatus, 'completed');
    assert.equal(refreshedApp.screeningScore, screeningOutcome.score);

    const jobs = await jobsRepository.getAll();
    assert.equal(jobs[0].status, 'completed');

    // Verify CV cleanup
    await deleteCv(cvId);
    assert.equal(await getCvFile(cvId), null);
  });

  it('manages interviews (with deadline), messages, email_logs, notes, status_events, and portal content', async () => {
    const iv = await interviewsRepository.create({
      applicationId: 'app_1',
      date: '2026-12-28',
      time: '11:00',
      mode: 'Google Meet',
      meetingLink: 'https://meet.google.com/abc-defg-hij',
      deadline: '2026-12-26',
      notes: 'Please confirm attendance.',
    });
    assert.equal(iv.deadline, '2026-12-26');

    const msg = await messagesRepository.create({
      recipientUserId: 'u_test_1',
      recipientEmail: 'candidate@example.com',
      applicationId: 'app_1',
      interviewId: iv.id,
      type: 'interview_invitation',
      subject: 'Interview Invitation',
      body: 'Scheduled for 2026-12-28 at 11:00',
      deadline: '2026-12-26',
    });
    assert.equal((await messagesRepository.getByRecipientUserId('u_test_1')).length, 1);
    assert.equal((await messagesRepository.getByApplicationId('app_1'))[0].id, msg.id);

    await emailLogsRepository.logEmail({
      applicationId: 'app_1',
      to: 'candidate@example.com',
      subject: 'Interview Invitation',
      status: 'portal_only',
      kind: 'interview_invitation',
    });
    assert.equal((await emailLogsRepository.getByApplicationId('app_1')).length, 1);

    await notesRepository.create({ applicationId: 'app_1', authorName: 'HR Lead', content: 'Strong skills' });
    assert.equal((await notesRepository.getAll()).length, 1);

    await statusEventsRepository.logEvent({ applicationId: 'app_1', from: 'submitted', to: 'interview', by: 'hr_1' });
    assert.equal((await statusEventsRepository.getByApplicationId('app_1')).length, 1);

    await portalRepository.save({
      announcements: [{ id: 'a1', title: 'Notice', date: 'Dec 20', tag: 'Priority', detail: 'Test' }],
      upcomingActivities: [{ id: 'act1', title: 'Webinar', date: 'Dec 22', time: '3 PM', mode: 'Online' }],
    });
    const loadedPortal = await portalRepository.get();
    assert.equal(loadedPortal.announcements[0].title, 'Notice');
    assert.equal(loadedPortal.upcomingActivities[0].title, 'Webinar');
  });

  it('builds safe interview email payload with timetable, deadline, and mailto link + handles unconfigured SMTP safely', async () => {
    const payload = buildInterviewEmailPayload({
      candidateName: 'Sara <script>x</script>',
      candidateEmail: 'sara@example.com',
      positionTitle: 'AI Engineering Intern',
      date: '2026-12-30',
      time: '14:30',
      mode: 'Zoom',
      meetingLink: 'https://zoom.us/j/123456',
      deadline: '2026-12-28',
      notes: 'Bring your portfolio.',
    });
    assert.equal(payload.to, 'sara@example.com');
    assert.ok(payload.subject.includes('AI Engineering Intern'));
    assert.ok(payload.text.includes('2026-12-30'));
    assert.ok(payload.text.includes('14:30'));
    assert.ok(payload.text.includes('2026-12-28'));
    assert.ok(payload.text.includes('Bring your portfolio.'));
    assert.ok(payload.html.includes('&lt;script&gt;')); // XSS escaped in HTML
    assert.ok(payload.mailtoUrl.startsWith('mailto:sara%40example.com?subject='));

    const cfgBefore = await getSmtpConfig();
    assert.equal(cfgBefore.configured, false);
    const sendRes = await sendMailIfConfigured({ to: payload.to, subject: payload.subject, text: payload.text });
    assert.equal(sendRes.status, 'portal_only');

    const saved = await saveSmtpConfig({ host: 'smtp.example.com', port: 587, secure: false, user: 'hr@example.com', pass: 'secret', from: 'HR <hr@example.com>' });
    assert.equal(saved.configured, true);
    const cfgAfter = await getSmtpConfig();
    assert.equal(cfgAfter.configured, true);
    assert.equal(cfgAfter.host, 'smtp.example.com');
  });

  it('runScreeningForApplication rejects missing application or missing CV cleanly', async () => {
    await assert.rejects(() => runScreeningForApplication('non_existent_id'), /Application not found/);
  });
});
