const fs = require('fs');
const path = require('path');
const { cert, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// Load .env.local manually so running via `npm run sync:firebase` works directly
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = val;
  }
}

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    return {
      projectId: process.env.FIREBASE_PROJECT_ID.trim(),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL.trim(),
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
  }
  const configuredPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || 'storage/firebase-service-account.json';
  const resolved = path.isAbsolute(configuredPath) ? configuredPath : path.join(process.cwd(), configuredPath);
  if (fs.existsSync(resolved)) {
    return JSON.parse(fs.readFileSync(resolved, 'utf8'));
  }
  throw new Error(`Firebase Service Account key not found at ${resolved}`);
}

function stripUndefined(value) {
  if (value === undefined) return null;
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => (v === undefined ? null : stripUndefined(v)));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (v !== undefined) out[k] = stripUndefined(v);
  }
  return out;
}

async function main() {
  const serviceAccount = loadServiceAccount();
  initializeApp({ credential: cert(serviceAccount) });
  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });

  console.log('Syncing and auditing all Firebase Cloud Firestore collections...\n');

  const [usersSnap, appsSnap, interviewsSnap, statusEventsSnap, existingApplicantsSnap, existingMessagesSnap, portalSnap, smtpSnap] = await Promise.all([
    db.collection('users').get(),
    db.collection('applications').get(),
    db.collection('interviews').get(),
    db.collection('status_events').get(),
    db.collection('applicants').get(),
    db.collection('messages').get(),
    db.collection('app_config').doc('portal').get(),
    db.collection('app_config').doc('smtp').get(),
  ]);

  const users = usersSnap.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id }));
  const apps = appsSnap.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id }));
  const interviews = interviewsSnap.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id }));
  const statusEvents = statusEventsSnap.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id }));
  const existingApplicants = new Map(existingApplicantsSnap.docs.map((d) => [d.id, d.data()]));
  const existingMessages = existingMessagesSnap.docs.map((d) => d.data());

  // 1. Backfill `applicants` collection from live Firestore `users` (role === 'applicant') + latest application details
  const applicantUsers = users.filter((u) => String(u.role || '').toLowerCase() === 'applicant');
  let syncedApplicants = 0;
  for (const u of applicantUsers) {
    const docId = `app_profile_${u.id}`;
    const userApps = apps
      .filter((a) => String(a.userId) === String(u.id))
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
    const latestApp = userApps[0] || {};
    const prev = existingApplicants.get(docId) || {};
    const profileDoc = stripUndefined({
      id: docId,
      userId: String(u.id),
      name: u.name || latestApp.personal?.name || prev.name || '',
      email: String(u.email || latestApp.personal?.email || prev.email || '').toLowerCase().trim(),
      phone: u.phone || latestApp.personal?.phone || prev.phone || '',
      city: u.city || latestApp.personal?.location || prev.city || '',
      linkedin: u.linkedin || latestApp.personal?.linkedin || prev.linkedin || '',
      github: u.github || latestApp.personal?.github || prev.github || '',
      education: latestApp.education || u.education || prev.education || null,
      skills: Array.isArray(latestApp.skills) && latestApp.skills.length ? latestApp.skills : (prev.skills || []),
      defaultCvId: u.defaultCvId || latestApp.cvId || prev.defaultCvId || null,
      defaultCvName: u.defaultCvName || latestApp.cvName || prev.defaultCvName || '',
      applicationsCount: userApps.length,
      createdAt: prev.createdAt || u.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    await db.collection('applicants').doc(docId).set(profileDoc);
    syncedApplicants += 1;
  }
  console.log(`Synced 'applicants' collection: ${syncedApplicants} applicant profile(s)`);

  // 2. Backfill `messages` collection from live scheduled interviews (only if not already present)
  const existingInterviewMsgIds = new Set(existingMessages.filter((m) => m.interviewId).map((m) => String(m.interviewId)));
  let backfilledMessages = 0;
  for (const iv of interviews) {
    if (existingInterviewMsgIds.has(String(iv.id))) continue;
    const app = apps.find((a) => String(a.id) === String(iv.applicationId));
    const docId = `msg_iv_${iv.id}`;
    const where = iv.mode === 'On-site' ? `Location: ${iv.location || 'TBA'}` : `Link: ${iv.meetingLink || 'See Applicant Portal'}`;
    await db.collection('messages').doc(docId).set(stripUndefined({
      id: docId,
      recipientUserId: app?.userId ? String(app.userId) : null,
      recipientEmail: app?.personal?.email || '',
      senderId: iv.createdBy || 'hr',
      senderName: 'HR Team',
      applicationId: String(iv.applicationId),
      interviewId: String(iv.id),
      trackingId: app?.trackingId || '',
      type: 'interview_invitation',
      subject: `Interview Invitation (${iv.mode})`,
      body: `Date: ${iv.date} at ${iv.time} · ${where}${iv.deadline ? ` · Response Deadline: ${iv.deadline}` : ''}${iv.notes ? ` · Message: ${iv.notes}` : ''}`,
      date: iv.date,
      time: iv.time,
      mode: iv.mode,
      meetingLink: iv.meetingLink || '',
      location: iv.location || '',
      deadline: iv.deadline || '',
      channel: 'portal',
      read: false,
      createdAt: iv.createdAt || new Date().toISOString(),
    }));
    backfilledMessages += 1;
  }

  // Also backfill applicant status-update messages from live status_events so `messages` table reflects real history
  const existingMsgIds = new Set(existingMessagesSnap.docs.map((d) => d.id));
  for (const ev of statusEvents) {
    const docId = `msg_ev_${ev.id}`;
    if (existingMsgIds.has(docId)) continue;
    const app = apps.find((a) => String(a.id) === String(ev.applicationId));
    if (!app) continue;
    await db.collection('messages').doc(docId).set(stripUndefined({
      id: docId,
      recipientUserId: app.userId ? String(app.userId) : null,
      recipientEmail: app.personal?.email || '',
      senderId: ev.by || 'hr',
      senderName: 'HR Team',
      applicationId: String(ev.applicationId),
      trackingId: app.trackingId || '',
      type: 'status_update',
      subject: `Application status updated: ${String(ev.to || 'updated').replaceAll('_', ' ')}`,
      body: `Status changed from ${ev.from || 'submitted'} to ${ev.to || 'updated'}.${ev.note ? ` ${ev.note}` : ''}`,
      channel: 'portal',
      read: false,
      createdAt: ev.createdAt || new Date().toISOString(),
    }));
    backfilledMessages += 1;
  }
  console.log(`Synced 'messages' collection: ${backfilledMessages} new message record(s) backfilled`);

  // 3. Ensure app_config singletons exist without overwriting live config
  if (!portalSnap.exists) {
    await db.collection('app_config').doc('portal').set({
      announcements: [],
      upcomingActivities: [],
      updatedAt: new Date().toISOString(),
    });
    console.log('Initialized app_config/portal');
  }
  if (!smtpSnap.exists) {
    await db.collection('app_config').doc('smtp').set({
      host: '',
      port: 587,
      secure: false,
      user: '',
      pass: '',
      from: '',
      updatedAt: new Date().toISOString(),
    });
    console.log('Initialized app_config/smtp');
  }

  // 4. Audit ALL 16 Firestore collections
  const allCollections = [
    'users',
    'applicants',
    'positions',
    'criteria',
    'applications',
    'cv_files',
    'extractions',
    'screenings',
    'interviews',
    'messages',
    'email_logs',
    'notes',
    'status_events',
    'jobs',
    'counters',
    'app_config',
  ];

  console.log('\n--- Live Firestore Collection Audit (16 Collections) ---');
  for (const col of allCollections) {
    const snap = await db.collection(col).get();
    console.log(`  ${col.padEnd(16)} : ${snap.size} document(s)`);
  }
  console.log('\nFirestore collection sync & audit completed cleanly!');
}

main().catch((err) => {
  console.error('Firestore sync failed:', err.message);
  process.exit(1);
});
