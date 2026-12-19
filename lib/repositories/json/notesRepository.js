import jsonDb from './db';

const COLLECTION = 'notes';

export const notesRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getByApplicationId(applicationId) {
    const notes = await jsonDb.find(COLLECTION, (n) => String(n.applicationId) === String(applicationId));
    return notes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async create(note) {
    return jsonDb.insert(COLLECTION, {
      ...note,
      createdAt: new Date().toISOString(),
    });
  },

  async delete(id) {
    return jsonDb.remove(COLLECTION, id);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default notesRepository;
