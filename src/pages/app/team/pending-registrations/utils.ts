import moment from 'moment';

const HIDDEN_AUDIT_KEYS = ['source', 'custom_data'];

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;

export const AUDIT_FIELD_LABEL_KEYS: { [key: string]: string } = {
  last_sent_at: 'SELF_SERVICE.COLUMNS.LAST_SENDING_DATE',
};

export const eventToI18nKey = (event: string) =>
  `pending-registrations.audits.events.${event.replace(/([A-Z])/g, (letter) => `-${letter.toLowerCase()}`)}`;

export const humanizeKey = (key: string): string => {
  const cleaned = key.replace(/_record_id$/, '').replace(/_/g, ' ').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

export const formatAuditValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  if (typeof value === 'string' && ISO_DATE_TIME.test(value)) {
    return moment.utc(value).local().format('DD-MM-YYYY HH:mm');
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
};

export const visibleAuditEntries = (record: { [key: string]: unknown } | null) =>
  Object.entries(record || {}).filter(([key]) => !HIDDEN_AUDIT_KEYS.includes(key));
