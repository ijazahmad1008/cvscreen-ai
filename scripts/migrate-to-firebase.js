const fs = require('fs');
const path = require('path');
const { cert, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// Load .env.local manually so running via `npm run migrate:firebase` works directly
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
  throw new Error(
    `Firebase Service Account key not found!\n` +
    `Download your JSON key from Firebase Console -> Project Settings -> Service accounts -> Generate new private key\n` +
    `and save it as:\n  ${resolved}`
  );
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
  console.log('Connecting to Firebase Cloud Firestore...');
  const serviceAccount = loadServiceAccount();
  initializeApp({ credential: cert(serviceAccount) });
  const db = getFirestore();
  db.settings({ ignoreUndefinedProperties: true });

  const dataDir = path.join(process.cwd(), 'storage', 'data');
  const collections = [
    'users',
    'applicants',
    'positions',
    'criteria',
    'applications',
    'extractions',
    'screenings',
    'interviews',
    'messages',
    'notes',
    'status_events',
    'email_logs',
    'jobs',
  ];

  for (const col of collections) {
    const file = path.join(dataDir, `${col}.json`);
    if (!fs.existsSync(file)) continue;
    const items = JSON.parse(fs.readFileSync(file, 'utf8') || '[]');
    if (!Array.isArray(items) || !items.length) {
      console.log(`- ${col}: 0 records (skipped)`);
      continue;
    }
    for (let i = 0; i < items.length; i += 400) {
      const batch = db.batch();
      for (const item of items.slice(i, i + 400)) {
        const id = String(item.id || `id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
        batch.set(db.collection(col).doc(id), stripUndefined({ ...item, id }));
      }
      await batch.commit();
    }
    console.log(`✅ Uploaded ${col}: ${items.length} document(s)`);
  }

  // Counters
  const countersFile = path.join(dataDir, 'counters.json');
  if (fs.existsSync(countersFile)) {
    const counters = JSON.parse(fs.readFileSync(countersFile, 'utf8') || '[]');
    for (const c of counters) {
      const docId = String(c.name || c.id || 'applications');
      await db.collection('counters').doc(docId).set(stripUndefined({ ...c, id: docId, name: docId }));
    }
    console.log(`✅ Uploaded counters: ${counters.length} document(s)`);
  }

  // Singletons (portal & smtp)
  for (const name of ['portal', 'smtp']) {
    const file = path.join(dataDir, `${name}.json`);
    if (!fs.existsSync(file)) continue;
    const obj = JSON.parse(fs.readFileSync(file, 'utf8') || '{}');
    await db.collection('app_config').doc(name).set(stripUndefined(obj));
    console.log(`✅ Uploaded app_config/${name}`);
  }

  // Upload existing CV files (PDF/DOCX) into Firestore cv_files collection
  const cvDir = path.join(process.cwd(), 'storage', 'cvs');
  const CHUNK_SIZE = 500 * 1024;
  if (fs.existsSync(cvDir)) {
    const cvFiles = fs.readdirSync(cvDir).filter((f) => f.endsWith('.pdf') || f.endsWith('.docx'));
    for (const fileName of cvFiles) {
      const ext = path.extname(fileName).toLowerCase();
      const cvId = path.basename(fileName, ext);
      const buffer = fs.readFileSync(path.join(cvDir, fileName));
      let meta = {};
      const metaPath = path.join(cvDir, `${cvId}.json`);
      if (fs.existsSync(metaPath)) {
        try { meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')); } catch {}
      }
      const chunkCount = Math.max(1, Math.ceil(buffer.length / CHUNK_SIZE));
      const docRef = db.collection('cv_files').doc(cvId);
      await docRef.set(stripUndefined({
        cvId,
        userId: meta.userId || null,
        cvName: meta.cvName || fileName,
        ext,
        size: buffer.length,
        chunkCount,
        uploadedAt: meta.uploadedAt || new Date().toISOString(),
      }));
      for (let i = 0; i < chunkCount; i += 1) {
        const slice = buffer.subarray(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        await docRef.collection('chunks').doc(String(i)).set({ index: i, data: Buffer.from(slice) });
      }
      console.log(`✅ Uploaded CV file: ${fileName} (${Math.round(buffer.length / 1024)} KB, ${chunkCount} chunk(s))`);
    }
  }

  console.log('\n🎉 Migration to Firebase Cloud Firestore complete!');
  console.log('Now set DATA_DRIVER=firebase in .env.local and restart the server.');
}

main().catch((err) => {
  console.error('\n❌ Migration failed:', err.message);
  process.exit(1);
});
