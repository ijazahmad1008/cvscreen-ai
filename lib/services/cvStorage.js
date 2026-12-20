import supabaseDb, { useSupabase, putCv, fetchCv, removeCv } from '../repositories/supabase/db';
import fs from 'fs/promises';
import path from 'path';
import { getFirestoreDb } from '@/lib/repositories/firebase/client';

const getCvDir = () => process.env.CV_DIR || path.join(process.cwd(), 'storage', 'cvs');
const CHUNK_SIZE = 500 * 1024; // 500 KB per Firestore doc (well under 1 MB Firestore doc limit)

function useFirebase() {
  return String(process.env.DATA_DRIVER || 'json').trim().toLowerCase() === 'firebase';
}

export async function saveCv({ cvId, ext, name, bytes, userId }) {
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  const uploadedAt = new Date().toISOString();

  if (useSupabase()) {
    const meta = {id:String(cvId),cvId:String(cvId),cvName:name,ext,size:buffer.length,uploadedAt,userId};
    await putCv(meta,buffer);
    return {cvId,cvName:name,ext,size:buffer.length,uploadedAt};
  }
  if (useFirebase()) {
    const db = getFirestoreDb();
    const docRef = db.collection('cv_files').doc(String(cvId));
    const chunkCount = Math.max(1, Math.ceil(buffer.length / CHUNK_SIZE));
    await docRef.set({
      cvId: String(cvId),
      userId: userId != null ? String(userId) : null,
      cvName: String(name || `resume${ext}`),
      ext: String(ext).toLowerCase(),
      size: buffer.length,
      chunkCount,
      uploadedAt,
    });
    for (let i = 0; i < chunkCount; i += 1) {
      const slice = buffer.subarray(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      await docRef.collection('chunks').doc(String(i)).set({
        index: i,
        data: Buffer.from(slice),
      });
    }
    return { cvId, cvName: name, ext, size: buffer.length, uploadedAt };
  }

  const cvDir = getCvDir();
  await fs.mkdir(cvDir, { recursive: true });
  await fs.writeFile(path.join(cvDir, `${cvId}${ext}`), buffer, { flag: 'wx' });
  await fs.writeFile(
    path.join(cvDir, `${cvId}.json`),
    JSON.stringify({ userId, cvName: name, ext, size: buffer.length, uploadedAt }),
    { flag: 'wx', mode: 0o600 }
  );
  return { cvId, cvName: name, ext, size: buffer.length, uploadedAt };
}

export async function getCvMetadata(cvId) {
  if (!cvId) return null;
  if (useSupabase()) return supabaseDb.getById('cv_files',cvId);
  if (useFirebase()) {
    const db = getFirestoreDb();
    const snap = await db.collection('cv_files').doc(String(cvId)).get();
    if (snap.exists) return snap.data();
  }
  try {
    const raw = await fs.readFile(path.join(getCvDir(), `${cvId}.json`), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function getCvFile(cvId) {
  if (!cvId) return null;
  if (useSupabase()) return fetchCv(cvId);
  if (useFirebase()) {
    const db = getFirestoreDb();
    const docRef = db.collection('cv_files').doc(String(cvId));
    const snap = await docRef.get();
    if (snap.exists) {
      const meta = snap.data() || {};
      const chunksSnap = await docRef.collection('chunks').get();
      const sorted = chunksSnap.docs
        .map((d) => d.data())
        .sort((a, b) => Number(a.index || 0) - Number(b.index || 0));
      const buffers = sorted.map((c) => (Buffer.isBuffer(c.data) ? c.data : Buffer.from(c.data)));
      const bytes = Buffer.concat(buffers);
      return {
        cvId: String(cvId),
        bytes,
        ext: String(meta.ext || '.pdf').toLowerCase(),
        name: String(meta.cvName || `${cvId}${meta.ext || '.pdf'}`),
        size: bytes.length,
        userId: meta.userId || null,
      };
    }
  }

  // Fallback to local storage/cvs/
  try {
    const cvDir = getCvDir();
    const files = await fs.readdir(cvDir);
    const fileName = files.find((n) => n === `${cvId}.pdf` || n === `${cvId}.docx`);
    if (!fileName) return null;
    const ext = path.extname(fileName).toLowerCase();
    const bytes = await fs.readFile(path.join(cvDir, fileName));
    let meta = {};
    try {
      meta = JSON.parse(await fs.readFile(path.join(cvDir, `${cvId}.json`), 'utf8'));
    } catch {}
    return {
      cvId: String(cvId),
      bytes,
      ext,
      name: String(meta.cvName || fileName),
      size: bytes.length,
      userId: meta.userId || null,
    };
  } catch {
    return null;
  }
}

export async function deleteCv(cvId) {
  if (!cvId) return;
  if (useSupabase()) return removeCv(cvId);
  if (useFirebase()) {
    try {
      const db = getFirestoreDb();
      const docRef = db.collection('cv_files').doc(String(cvId));
      const chunksSnap = await docRef.collection('chunks').get();
      if (!chunksSnap.empty) {
        const batch = db.batch();
        for (const doc of chunksSnap.docs) batch.delete(doc.ref);
        batch.delete(docRef);
        await batch.commit();
      } else {
        await docRef.delete();
      }
    } catch {}
  }
  const cvDir = getCvDir();
  for (const ext of ['.pdf', '.docx', '.json']) {
    try {
      await fs.unlink(path.join(cvDir, `${cvId}${ext}`));
    } catch {}
  }
}
