import jsonDb from './db';

const COLLECTION = 'criteria';

const DEFAULT_CRITERIA_ITEMS = [
  { key: 'education', label: 'Education & Academics', weight: 20, enabled: true },
  { key: 'skills', label: 'Technical Skills & Tools', weight: 30, enabled: true },
  { key: 'projects', label: 'Projects & Coursework', weight: 20, enabled: true },
  { key: 'experience', label: 'Internship / Experience', weight: 20, enabled: true },
  { key: 'certifications', label: 'Certifications & Courses', weight: 10, enabled: true },
];

export const criteriaRepository = {
  async getByPositionId(positionId) {
    const existing = await jsonDb.findOne(COLLECTION, (c) => String(c.positionId) === String(positionId));
    if (existing) return existing;

    // Return sensible defaults if no custom criteria saved yet
    return {
      positionId,
      items: DEFAULT_CRITERIA_ITEMS,
      autoFlagThreshold: 80,
    };
  },

  async setForPosition(positionId, criteriaData) {
    const existing = await jsonDb.findOne(COLLECTION, (c) => String(c.positionId) === String(positionId));
    if (existing) {
      return jsonDb.update(COLLECTION, existing.id, {
        ...criteriaData,
        positionId,
      });
    }

    return jsonDb.insert(COLLECTION, {
      positionId,
      items: criteriaData.items || DEFAULT_CRITERIA_ITEMS,
      autoFlagThreshold: criteriaData.autoFlagThreshold ?? 80,
    });
  },

  async getAll() {
    return jsonDb.getAll(COLLECTION);
  },

  async saveAll(items) {
    return jsonDb.saveAll(COLLECTION, items);
  },
};

export default criteriaRepository;
