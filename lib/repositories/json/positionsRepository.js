import jsonDb from './db';

const COLLECTION = 'positions';

export const positionsRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getById(id) {
    return jsonDb.getById(COLLECTION, id);
  },

  async getActive() {
    return jsonDb.find(COLLECTION, (p) => p.status === 'open' || p.status === 'active');
  },

  async find(filterFn) {
    return jsonDb.find(COLLECTION, filterFn);
  },

  async create(position) {
    return jsonDb.insert(COLLECTION, {
      status: 'open',
      requiredSkills: [],
      preferredSkills: [],
      openings: 1,
      ...position,
    });
  },

  async update(id, updates) {
    return jsonDb.update(COLLECTION, id, updates);
  },

  async delete(id) {
    return jsonDb.remove(COLLECTION, id);
  },

  async saveAll(positions) {
    return jsonDb.saveAll(COLLECTION, positions);
  },
};

export default positionsRepository;
