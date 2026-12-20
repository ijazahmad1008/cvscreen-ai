import supabaseDb, { useSupabase } from '../supabase/db';
import fs from 'fs';
import path from 'path';
import firebaseDb from '../firebase/db';
import { getPktYear } from '@/lib/utils/timezone';

const remoteDb = () => useSupabase() ? supabaseDb : firebaseDb;
const useRemote = () => useSupabase() || String(process.env.DATA_DRIVER || 'json').trim().toLowerCase() === 'firebase';
const getDataDir = () => process.env.DATA_DIR || path.join(process.cwd(), 'storage', 'data');

// In-process lock per collection to serialize writes
const locks = new Map();

async function withLock(collection, fn) {
  let lockPromise = locks.get(collection) || Promise.resolve();
  let release;
  const newLock = new Promise((resolve) => {
    release = resolve;
  });
  const chainedLock = lockPromise.then(() => newLock);
  locks.set(collection, chainedLock);

  await lockPromise;
  try {
    return await fn();
  } finally {
    release();
    // Only clear the lock when no later operation has chained behind this one.
    if (locks.get(collection) === chainedLock) {
      locks.delete(collection);
    }
  }
}

function getFilePath(collection) {
  return path.join(getDataDir(), `${collection}.json`);
}

function readCollection(collection) {
  const filePath = getFilePath(collection);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    if (!raw.trim()) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error reading ${collection}.json:`, err);
    return [];
  }
}

function writeCollectionAtomic(collection, items) {
  const dataDir = getDataDir();
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const filePath = getFilePath(collection);
  const tmpPath = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 6)}`;
  const json = JSON.stringify(items, null, 2);
  fs.writeFileSync(tmpPath, json, 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

export const jsonDb = {
  async getAll(collection) {
    if (useRemote()) return remoteDb().getAll(collection);
    return withLock(collection, async () => {
      return readCollection(collection);
    });
  },

  async getById(collection, id) {
    if (useRemote()) return remoteDb().getById(collection, id);
    return withLock(collection, async () => {
      const items = readCollection(collection);
      return items.find((item) => String(item.id) === String(id)) || null;
    });
  },

  async find(collection, predicateFn) {
    if (useRemote()) return remoteDb().find(collection, predicateFn);
    return withLock(collection, async () => {
      const items = readCollection(collection);
      return items.filter(predicateFn);
    });
  },

  async findOne(collection, predicateFn) {
    if (useRemote()) return remoteDb().findOne(collection, predicateFn);
    return withLock(collection, async () => {
      const items = readCollection(collection);
      return items.find(predicateFn) || null;
    });
  },

  async insert(collection, item) {
    if (useRemote()) return remoteDb().insert(collection, item);
    return withLock(collection, async () => {
      const items = readCollection(collection);
      const newItem = {
        ...item,
        id: item.id || `id_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        createdAt: item.createdAt || new Date().toISOString(),
      };
      items.push(newItem);
      writeCollectionAtomic(collection, items);
      return newItem;
    });
  },

  async update(collection, id, updates) {
    if (useRemote()) return remoteDb().update(collection, id, updates);
    return withLock(collection, async () => {
      const items = readCollection(collection);
      const index = items.findIndex((item) => String(item.id) === String(id));
      if (index === -1) return null;

      const updated = {
        ...items[index],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      items[index] = updated;
      writeCollectionAtomic(collection, items);
      return updated;
    });
  },

  async remove(collection, id) {
    if (useRemote()) return remoteDb().remove(collection, id);
    return withLock(collection, async () => {
      const items = readCollection(collection);
      const index = items.findIndex((item) => String(item.id) === String(id));
      if (index === -1) return false;

      items.splice(index, 1);
      writeCollectionAtomic(collection, items);
      return true;
    });
  },

  async saveAll(collection, items) {
    if (useRemote()) return remoteDb().saveAll(collection, items);
    return withLock(collection, async () => {
      writeCollectionAtomic(collection, items);
      return items;
    });
  },

  // Atomic counter for tracking IDs APP-YYYY-NNNNN
  async nextCounter(name = 'applications') {
    if (useRemote()) return remoteDb().nextCounter(name);
    return withLock('counters', async () => {
      const counters = readCollection('counters');
      let counter = counters.find((c) => c.name === name);
      const year = getPktYear();

      if (!counter) {
        counter = { name, value: 1, year };
        counters.push(counter);
      } else if (counter.year !== year) {
        counter.value = 1;
        counter.year = year;
      } else {
        counter.value += 1;
      }

      writeCollectionAtomic('counters', counters);
      const padded = String(counter.value).padStart(5, '0');
      return `APP-${year}-${padded}`;
    });
  },
};

export default jsonDb;
