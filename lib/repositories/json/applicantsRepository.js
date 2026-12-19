import jsonDb from './db';

const COLLECTION = 'applicants';

export const applicantsRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getById(id) {
    return jsonDb.getById(COLLECTION, id);
  },

  async getByUserId(userId) {
    if (!userId) return null;
    return jsonDb.findOne(COLLECTION, (a) => String(a.userId) === String(userId) || String(a.id) === String(userId));
  },

  async getByEmail(email) {
    if (!email) return null;
    const lower = String(email).toLowerCase().trim();
    return jsonDb.findOne(COLLECTION, (a) => String(a.email || '').toLowerCase() === lower);
  },

  async upsertFromUser(user, extra = {}) {
    if (!user || !user.id) return null;
    const existing = await this.getByUserId(user.id);
    const record = {
      id: existing?.id || `app_profile_${user.id}`,
      userId: String(user.id),
      name: user.name || existing?.name || '',
      email: String(user.email || existing?.email || '').toLowerCase().trim(),
      phone: user.phone || extra.phone || existing?.phone || '',
      city: user.city || extra.location || extra.city || existing?.city || '',
      linkedin: user.linkedin || extra.linkedin || existing?.linkedin || '',
      github: user.github || extra.github || existing?.github || '',
      education: extra.education || user.education || existing?.education || null,
      skills: Array.isArray(extra.skills) && extra.skills.length ? extra.skills : (existing?.skills || []),
      defaultCvId: user.defaultCvId || extra.cvId || existing?.defaultCvId || null,
      defaultCvName: user.defaultCvName || extra.cvName || existing?.defaultCvName || '',
      updatedAt: new Date().toISOString(),
    };
    if (existing) {
      return jsonDb.update(COLLECTION, existing.id, record);
    }
    return jsonDb.insert(COLLECTION, record);
  },

  async delete(id) {
    return jsonDb.remove(COLLECTION, id);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default applicantsRepository;
