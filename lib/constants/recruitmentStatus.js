import {
  formatPktDate,
  formatPktShortDateTime,
} from '@/lib/utils/timezone';

/**
 * Canonical recruitment status metadata shared across the entire SectionSoft HR Portal.
 * Ensures consistent status terminology, sorting order, and WCAG-accessible visual cues.
 */

export const HR_STATUS_META = {
  submitted: {
    key: 'submitted',
    label: 'Submitted',
    order: 1,
    tone: 'info',
    description: 'Application received and queued for review',
  },
  ai_screening: {
    key: 'ai_screening',
    label: 'AI Screening',
    order: 2,
    tone: 'purple',
    description: 'Automated CV evaluation in progress',
  },
  in_review: {
    key: 'in_review',
    label: 'In Review',
    order: 3,
    tone: 'warning',
    description: 'Under active HR evaluation',
  },
  shortlisted: {
    key: 'shortlisted',
    label: 'Shortlisted',
    order: 4,
    tone: 'success',
    description: 'Selected for technical review or interview',
  },
  interview: {
    key: 'interview',
    label: 'Interview',
    order: 5,
    tone: 'primary',
    description: 'Interview scheduled or in progress',
  },
  selected: {
    key: 'selected',
    label: 'Hired',
    order: 6,
    tone: 'teal',
    description: 'Final offer extended / selected',
  },
  rejected: {
    key: 'rejected',
    label: 'Rejected',
    order: 7,
    tone: 'danger',
    description: 'Application closed / not moving forward',
  },
  draft: {
    key: 'draft',
    label: 'Draft',
    order: 0,
    tone: 'neutral',
    description: 'Incomplete applicant draft',
  },
};

export const POSITION_STATUS_META = {
  open: { key: 'open', label: 'Open', tone: 'success' },
  active: { key: 'open', label: 'Open', tone: 'success' },
  draft: { key: 'draft', label: 'Draft', tone: 'warning' },
  closed: { key: 'closed', label: 'Closed', tone: 'neutral' },
};

export const SCREENING_STATUS_META = {
  completed: { key: 'completed', label: 'Completed', tone: 'success' },
  processing: { key: 'processing', label: 'Processing', tone: 'info' },
  pending: { key: 'pending', label: 'Pending', tone: 'warning' },
  failed: { key: 'failed', label: 'Failed', tone: 'danger' },
};

export function getHrStatusMeta(status) {
  const key = String(status || 'submitted').toLowerCase().trim();
  return HR_STATUS_META[key] || { key, label: status || 'Unknown', order: 99, tone: 'neutral', description: '' };
}

export function getHrStatusLabel(status) {
  return getHrStatusMeta(status).label;
}

export function getPositionStatusMeta(status) {
  const key = String(status || 'draft').toLowerCase().trim();
  return POSITION_STATUS_META[key] || { key, label: status || 'Draft', tone: 'neutral' };
}

export function getScreeningStatusMeta(status) {
  const key = String(status || 'pending').toLowerCase().trim();
  return SCREENING_STATUS_META[key] || { key, label: status || 'Pending', tone: 'neutral' };
}

export function getCandidateScore(app) {
  const raw = app?.screening?.finalScore ?? app?.screening?.score ?? app?.result?.finalScore ?? app?.result?.score ?? app?.screeningScore;
  return raw !== null && raw !== undefined && Number.isFinite(Number(raw)) ? Math.round(Number(raw)) : null;
}

export function formatShortDate(value) {
  return formatPktDate(value, 'Not set');
}

export function formatDateTime(value) {
  return formatPktShortDateTime(value, 'Not set');
}
