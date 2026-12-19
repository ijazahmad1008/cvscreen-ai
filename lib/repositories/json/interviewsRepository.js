import jsonDb from './db';

const COLLECTION = 'interviews';

export const interviewsRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getByApplicationId(applicationId) {
    return jsonDb.find(COLLECTION, (i) => String(i.applicationId) === String(applicationId));
  },

  async create(interview) {
    return jsonDb.insert(COLLECTION, {
      status: 'scheduled',
      ...interview,
    });
  },

  async update(id, updates) {
    return jsonDb.update(COLLECTION, id, updates);
  },

  async delete(id) {
    return jsonDb.remove(COLLECTION, id);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default interviewsRepository;
