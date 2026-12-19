import jsonDb from './db';

const COLLECTION = 'screenings';

export const screeningsRepository = {
  async getByApplicationId(applicationId) {
    return jsonDb.findOne(COLLECTION, (s) => String(s.applicationId) === String(applicationId));
  },

  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async upsert(screening) {
    const normalized = {
      ...screening,
      finalScore: screening.score ?? screening.finalScore,
    };
    const existing = await jsonDb.findOne(COLLECTION, (s) => String(s.applicationId) === String(normalized.applicationId));
    if (existing) {
      return jsonDb.update(COLLECTION, existing.id, normalized);
    }
    return jsonDb.insert(COLLECTION, normalized);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default screeningsRepository;
