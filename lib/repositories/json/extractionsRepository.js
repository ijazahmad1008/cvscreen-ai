import jsonDb from './db';

const COLLECTION = 'extractions';

export const extractionsRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getByApplicationId(applicationId) {
    return jsonDb.findOne(COLLECTION, (e) => String(e.applicationId) === String(applicationId));
  },

  async upsert(extraction) {
    const existing = await jsonDb.findOne(COLLECTION, (e) => String(e.applicationId) === String(extraction.applicationId));
    if (existing) {
      return jsonDb.update(COLLECTION, existing.id, extraction);
    }
    return jsonDb.insert(COLLECTION, extraction);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default extractionsRepository;
