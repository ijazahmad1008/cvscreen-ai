import supabaseDb, { useSupabase } from '@/lib/repositories/supabase/db';
import fs from 'fs/promises';
import path from 'path';
import nodemailer from 'nodemailer';
import firebaseDb from '@/lib/repositories/firebase/db';

const remoteDb = () => useSupabase() ? supabaseDb : firebaseDb;
const useRemote = () => useSupabase() || String(process.env.DATA_DRIVER || 'json').trim().toLowerCase() === 'firebase';
const getSmtpFile = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), 'storage', 'data'), 'smtp.json');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildInterviewEmailPayload({
  candidateName,
  candidateEmail,
  positionTitle,
  date,
  time,
  mode,
  meetingLink,
  location,
  deadline,
  notes,
}) {
  const safeName = String(candidateName || 'Candidate').trim();
  const safePosition = String(positionTitle || 'Internship Position').trim();
  const placeLabel = mode === 'On-site' ? 'Location' : 'Meeting Link';
  const placeValue = mode === 'On-site' ? String(location || 'TBA').trim() : String(meetingLink || 'See Applicant Portal').trim();
  const cleanDeadline = String(deadline || '').trim();
  const cleanNotes = String(notes || '').trim();

  const subject = `Interview Invitation: ${safePosition} | SectionSoft`;
  const textLines = [
    `Hello ${safeName},`,
    '',
    `You have been invited to an interview for ${safePosition}.`,
    '',
    'Interview Timetable & Details:',
    `- Date: ${date}`,
    `- Time: ${time}`,
    `- Mode: ${mode}`,
    `- ${placeLabel}: ${placeValue}`,
  ];
  if (cleanDeadline) textLines.push(`- Response / Confirmation Deadline: ${cleanDeadline}`);
  if (cleanNotes) {
    textLines.push('', `Message from HR:`, cleanNotes);
  }
  textLines.push('', 'You can also view these details anytime inside your SectionSoft Applicant Portal.', '', 'Best regards,', 'HR Recruitment Team, SectionSoft (Islamabad Campus)');
  const text = textLines.join('\n');

  const safeUrl = mode !== 'On-site' && /^https?:\/\//i.test(placeValue) ? placeValue : '';
  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
      <h2 style="margin: 0 0 12px; color: #44267A;">Interview Invitation | SectionSoft</h2>
      <p>Hello <strong>${escapeHtml(safeName)}</strong>,</p>
      <p>You have been invited to an interview for <strong>${escapeHtml(safePosition)}</strong>.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #f8fafc; border-radius: 8px;">
        <tr><td style="padding: 8px 12px; font-weight: bold;">Date</td><td style="padding: 8px 12px;">${escapeHtml(date)}</td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold;">Time</td><td style="padding: 8px 12px;">${escapeHtml(time)}</td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold;">Mode</td><td style="padding: 8px 12px;">${escapeHtml(mode)}</td></tr>
        <tr><td style="padding: 8px 12px; font-weight: bold;">${escapeHtml(placeLabel)}</td><td style="padding: 8px 12px;">${safeUrl ? `<a href="${escapeHtml(safeUrl)}">${escapeHtml(safeUrl)}</a>` : escapeHtml(placeValue)}</td></tr>
        ${cleanDeadline ? `<tr><td style="padding: 8px 12px; font-weight: bold;">Response Deadline</td><td style="padding: 8px 12px; color: #b91c1c; font-weight: bold;">${escapeHtml(cleanDeadline)}</td></tr>` : ''}
      </table>
      ${cleanNotes ? `<div style="padding: 12px; background: #eff6ff; border-left: 4px solid #2563eb; margin: 12px 0;"><strong>Message from HR:</strong><br/>${escapeHtml(cleanNotes).replace(/\n/g, '<br/>')}</div>` : ''}
      <p style="font-size: 13px; color: #475569;">You can also review your full schedule and status anytime in your Applicant Portal.</p>
      <p style="font-size: 13px; color: #475569;">Best regards,<br/>HR Recruitment Team, SectionSoft (Islamabad Campus)<br/>Bahria Town Phase 4, Islamabad · sectionsoft.com</p>
    </div>
  `.trim();

  const mailtoUrl = candidateEmail
    ? `mailto:${encodeURIComponent(String(candidateEmail).trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`
    : '';

  return {
    to: String(candidateEmail || '').trim(),
    subject,
    text,
    html,
    mailtoUrl,
  };
}

export async function getSmtpConfig() {
  let stored = {};
  try {
    stored = useRemote()
      ? (await remoteDb().getSingleton('smtp')) || {}
      : JSON.parse(await fs.readFile(getSmtpFile(), 'utf8'));
  } catch {
    stored = {};
  }
  const host = String(stored.host || process.env.SMTP_HOST || '').trim();
  const port = Number(stored.port || process.env.SMTP_PORT || 587);
  const secure = typeof stored.secure === 'boolean' ? stored.secure : String(process.env.SMTP_SECURE || '') === 'true';
  const user = String(stored.user || process.env.SMTP_USER || '').trim();
  const pass = String(stored.pass || process.env.SMTP_PASS || '').trim();
  const from = String(stored.from || process.env.SMTP_FROM || user || 'SectionSoft <info@sectionsoft.com>').trim();

  return {
    configured: Boolean(host && user && pass),
    host,
    port: Number.isFinite(port) && port > 0 ? port : 587,
    secure,
    user,
    pass,
    from,
  };
}

export async function saveSmtpConfig({ host, port, secure, user, pass, from }) {
  const existing = await getSmtpConfig();
  const next = {
    host: String(host || '').trim(),
    port: Number(port) || 587,
    secure: Boolean(secure),
    user: String(user || '').trim(),
    pass: pass !== undefined && String(pass).trim() !== '' ? String(pass).trim() : existing.pass,
    from: String(from || '').trim(),
    updatedAt: new Date().toISOString(),
  };
  if (useRemote()) {
    await remoteDb().saveSingleton('smtp', next);
  } else {
    const smtpFile = getSmtpFile();
    await fs.mkdir(path.dirname(smtpFile), { recursive: true });
    const tmp = `${smtpFile}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(next, null, 2), { encoding: 'utf8', mode: 0o600 });
    await fs.rename(tmp, smtpFile);
  }
  return {
    configured: Boolean(next.host && next.user && next.pass),
    host: next.host,
    port: next.port,
    secure: next.secure,
    user: next.user,
    from: next.from,
  };
}

export async function sendMailIfConfigured({ to, subject, text, html }) {
  const cfg = await getSmtpConfig();
  if (!cfg.configured) {
    return { status: 'portal_only' };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
    });
    await transporter.sendMail({
      from: cfg.from || cfg.user,
      to,
      subject,
      text,
      html,
    });
    return { status: 'sent' };
  } catch (err) {
    console.error('SMTP email send failed:', err.message);
    return { status: 'failed', error: err.message };
  }
}
