import jsonDb from './db';

const COLLECTION = 'applications';

export const applicationsRepository = {
  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async getById(id) {
    return jsonDb.getById(COLLECTION, id);
  },

  async getByTrackingId(trackingId) {
    if (!trackingId) return null;
    const clean = trackingId.toUpperCase().trim();
    return jsonDb.findOne(COLLECTION, (a) => a.trackingId && a.trackingId.toUpperCase() === clean);
  },

  async getByUserId(userId) {
    return jsonDb.find(COLLECTION, (a) => String(a.userId) === String(userId));
  },

  async getByPositionId(positionId) {
    return jsonDb.find(COLLECTION, (a) => String(a.positionId) === String(positionId));
  },

  async findByUserAndPosition(userId, positionId) {
    if (!userId || !positionId) return null;
    return jsonDb.findOne(
      COLLECTION,
      (a) => String(a.userId) === String(userId) && String(a.positionId) === String(positionId)
    );
  },

  async create(application) {
    const trackingId = application.trackingId || (await jsonDb.nextCounter('applications'));
    return jsonDb.insert(COLLECTION, {
      trackingId,
      status: 'submitted',
      source: 'form',
      flags: {
        needsManualReview: false,
        priority: false,
      },
      submittedAt: new Date().toISOString(),
      ...application,
    });
  },

  async update(id, updates) {
    return jsonDb.update(COLLECTION, id, updates);
  },

  async updateStatus(id, newStatus) {
    return jsonDb.update(COLLECTION, id, { status: newStatus });
  },

  async delete(id) {
    return jsonDb.remove(COLLECTION, id);
  },

  async saveAll(applications) {
    return jsonDb.saveAll(COLLECTION, applications);
  },
};

export default applicationsRepository;
