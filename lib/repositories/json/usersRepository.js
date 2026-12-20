import supabaseDb, { useSupabase } from '../supabase/db';
import jsonDb from './db';

const COLLECTION = 'users';

export const usersRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getById(id) {
    return jsonDb.getById(COLLECTION, id);
  },

  async getByEmail(email) {
    if (!email) return null;
    const lower = email.toLowerCase().trim();
    if (useSupabase()) return supabaseDb.userByEmail(lower);
    return jsonDb.findOne(COLLECTION, (u) => u.email.toLowerCase() === lower);
  },

  async create(user) {
    return jsonDb.insert(COLLECTION, {
      ...user,
      email: user.email.toLowerCase().trim(),
    });
  },

  async update(id, updates) {
    if (updates.email) {
      updates.email = updates.email.toLowerCase().trim();
    }
    return jsonDb.update(COLLECTION, id, updates);
  },

  async delete(id) {
    return jsonDb.remove(COLLECTION, id);
  },

  async saveAll(users) {
    return jsonDb.saveAll(COLLECTION, users);
  },
};

export default usersRepository;
