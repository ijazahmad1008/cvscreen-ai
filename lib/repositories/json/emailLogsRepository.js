import jsonDb from './db';

const COLLECTION = 'email_logs';

export const emailLogsRepository = {
  async getAll() {
    const logs = await jsonDb.getAll(COLLECTION);
    return logs.sort((a, b) => new Date(b.sentAt || b.createdAt) - new Date(a.sentAt || a.createdAt));
  },

  async getByApplicationId(applicationId) {
    return jsonDb.find(COLLECTION, (l) => String(l.applicationId) === String(applicationId));
  },

  async logEmail(email) {
    return jsonDb.insert(COLLECTION, {
      ...email,
      sentAt: new Date().toISOString(),
      status: email.status || 'sent',
    });
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default emailLogsRepository;
