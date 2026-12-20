import React from 'react';
import moment from 'moment';
import Tag from '@/pages/app/components/Tag';

import type { DpaeStatus, DpaeUrgency } from '../type';

export const statusTagConfig: Record<DpaeStatus, { background: string; color: string }> = {
  draft: { background: '#f0f0f0', color: '#595959' },
  validated: { background: '#e6f7ff', color: '#1890ff' },
  pending: { background: '#e6f7ff', color: '#1890ff' },
  submitted: { background: '#e6fffb', color: '#13c2c2' },
  accepted: { background: '#f6ffed', color: '#52c41a' },
  // 'rejected' = URSSAF refused the submission (BAN anomalies). Fixable, then resubmit.
  rejected: { background: '#fff2f0', color: '#cf1322' },
  // 'error' = Shyfter could not even submit (network, validation, internal). Different action.
  error: { background: '#fff1f0', color: '#a8071a' },
};

export const urgencyTagConfig: Record<DpaeUrgency, { background: string; color: string }> = {
  high: { background: '#fff2f0', color: '#ff4d4f' },
  medium: { background: '#fff7e6', color: '#fa8c16' },
  normal: { background: '#f0f0f0', color: '#595959' },
  overdue: { background: '#fffbe6', color: '#faad14' },
};

export const CONTRACT_TYPES = ['CDI', 'CDD', 'CTT', 'CUI', 'SAISONNIER', 'APPRENTISSAGE', 'PROFESSIONNALISATION', 'INTERMITTENT'];

export const formatDate = (date: string | null | undefined) =>
  date ? moment(date).format('L') : '-';

export const formatDateTime = (date: string | null | undefined) =>
  date ? moment(date).format('L LT') : '-';

export const getStatusBadge = (
  status: DpaeStatus,
  name: string,
) => {
  const config = statusTagConfig[status] || statusTagConfig.draft;
  return (
    <Tag
      name={name}
      background={config.background}
      color={config.color}
    />
  );
};

export const getUrgencyBadge = (
  urgency: DpaeUrgency,
  name: string,
) => {
  const config = urgencyTagConfig[urgency] || urgencyTagConfig.normal;
  return (
    <Tag
      name={name}
      background={config.background}
      color={config.color}
    />
  );
};

export const parseFiltersFromSearch = (search: string): { status?: DpaeStatus; urgency?: DpaeUrgency } => {
  const params = new URLSearchParams(search);
  const status = params.get('status') as DpaeStatus | null;
  const urgency = params.get('urgency') as DpaeUrgency | null;
  return {
    ...(status && ['draft', 'validated', 'pending', 'submitted', 'accepted', 'rejected', 'error'].includes(status)
      ? { status }
      : {}),
    ...(urgency && ['high', 'medium', 'normal', 'overdue'].includes(urgency) ? { urgency } : {}),
  };
};
