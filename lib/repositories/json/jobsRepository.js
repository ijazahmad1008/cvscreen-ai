import jsonDb from './db';

const COLLECTION = 'jobs';

export const jobsRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getById(id) {
    return jsonDb.getById(COLLECTION, id);
  },

  async findPending() {
    return jsonDb.find(COLLECTION, (job) => job.status === 'pending' || job.status === 'running');
  },

  async create(jobData) {
    return jsonDb.insert(COLLECTION, {
      status: 'pending',
      attempts: 0,
      maxAttempts: 2,
      lastError: null,
      ...jobData,
    });
  },

  async update(id, updates) {
    return jsonDb.update(COLLECTION, id, updates);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default jobsRepository;
