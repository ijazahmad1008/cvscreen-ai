import jsonDb from './db';

const COLLECTION = 'messages';

export const messagesRepository = {
  async getAll() {
    const items = await jsonDb.getAll(COLLECTION);
    return items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async getByRecipientUserId(userId) {
    if (!userId) return [];
    const items = await jsonDb.find(COLLECTION, (m) => String(m.recipientUserId) === String(userId));
    return items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async getByApplicationId(applicationId) {
    if (!applicationId) return [];
    const items = await jsonDb.find(COLLECTION, (m) => String(m.applicationId) === String(applicationId));
    return items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  async create(message) {
    return jsonDb.insert(COLLECTION, {
      channel: 'portal',
      read: false,
      ...message,
      createdAt: message.createdAt || new Date().toISOString(),
    });
  },

  async delete(id) {
    return jsonDb.remove(COLLECTION, id);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default messagesRepository;
