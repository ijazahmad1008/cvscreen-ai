import { getFirestoreDb } from './client';
import { getPktYear } from '@/lib/utils/timezone';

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

function docToItem(doc) {
  const data = doc.data() || {};
  return { ...data, id: data.id || doc.id };
}

export const firebaseDb = {
  async getAll(collection) {
    const db = getFirestoreDb();
    const snap = await db.collection(collection).get();
    return snap.docs.map(docToItem);
  },

  async getById(collection, id) {
    if (!id) return null;
    const db = getFirestoreDb();
    const doc = await db.collection(collection).doc(String(id)).get();
    if (!doc.exists) return null;
    return docToItem(doc);
  },

  async find(collection, predicateFn) {
    const items = await this.getAll(collection);
    return items.filter(predicateFn);
  },

  async findOne(collection, predicateFn) {
    const items = await this.getAll(collection);
    return items.find(predicateFn) || null;
  },

  async insert(collection, item) {
    const db = getFirestoreDb();
    const id = String(item.id || `id_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
    const newItem = stripUndefined({
      ...item,
      id,
      createdAt: item.createdAt || new Date().toISOString(),
    });
    await db.collection(collection).doc(id).set(newItem);
    return newItem;
  },

  async update(collection, id, updates) {
    if (!id) return null;
    const db = getFirestoreDb();
    const ref = db.collection(collection).doc(String(id));
    const snap = await ref.get();
    if (!snap.exists) return null;
    const updated = stripUndefined({
      ...docToItem(snap),
      ...updates,
      id: String(id),
      updatedAt: new Date().toISOString(),
    });
    await ref.set(updated);
    return updated;
  },

  async remove(collection, id) {
    if (!id) return false;
    const db = getFirestoreDb();
    const ref = db.collection(collection).doc(String(id));
    const snap = await ref.get();
    if (!snap.exists) return false;
    await ref.delete();
    return true;
  },

  async saveAll(collection, items) {
    const db = getFirestoreDb();
    const colRef = db.collection(collection);
    const existingSnap = await colRef.get();
    const keepIds = new Set();

    const ops = [];
    for (const raw of Array.isArray(items) ? items : []) {
      const id = String(raw.id || `id_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
      keepIds.add(id);
      ops.push({ type: 'set', ref: colRef.doc(id), data: stripUndefined({ ...raw, id }) });
    }
    for (const doc of existingSnap.docs) {
      if (!keepIds.has(doc.id)) {
        ops.push({ type: 'delete', ref: doc.ref });
      }
    }

    // Firestore batch limit is 500 writes per batch
    for (let i = 0; i < ops.length; i += 400) {
      const batch = db.batch();
      for (const op of ops.slice(i, i + 400)) {
        if (op.type === 'set') batch.set(op.ref, op.data);
        else batch.delete(op.ref);
      }
      await batch.commit();
    }
    return items;
  },

  async nextCounter(name = 'applications') {
    const db = getFirestoreDb();
    const ref = db.collection('counters').doc(String(name));
    const year = getPktYear();

    const value = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      let nextVal = 1;
      if (snap.exists) {
        const data = snap.data() || {};
        nextVal = data.year === year ? Number(data.value || 0) + 1 : 1;
      }
      tx.set(ref, { id: String(name), name: String(name), value: nextVal, year, updatedAt: new Date().toISOString() });
      return nextVal;
    });

    return `APP-${year}-${String(value).padStart(5, '0')}`;
  },

  async getSingleton(docName) {
    const db = getFirestoreDb();
    const snap = await db.collection('app_config').doc(String(docName)).get();
    return snap.exists ? snap.data() : null;
  },

  async saveSingleton(docName, data) {
    const db = getFirestoreDb();
    const clean = stripUndefined({ ...data, updatedAt: new Date().toISOString() });
    await db.collection('app_config').doc(String(docName)).set(clean);
    return clean;
  },
};

export default firebaseDb;
