import jsonDb from './db';

const COLLECTION = 'status_events';

export const statusEventsRepository = {
  async getByApplicationId(applicationId) {
    const events = await jsonDb.find(COLLECTION, (e) => String(e.applicationId) === String(applicationId));
    return events.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  },

  async logEvent({ applicationId, from, to, by, reason = '', note = '' }) {
    return jsonDb.insert(COLLECTION, {
      applicationId,
      from,
      to,
      by,
      reason,
      note,
      createdAt: new Date().toISOString(),
    });
  },

  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default statusEventsRepository;
