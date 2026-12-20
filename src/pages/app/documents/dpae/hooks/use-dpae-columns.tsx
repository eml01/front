import React, { useMemo } from 'react';
import moment from 'moment';
import { Avatar, Tooltip } from 'antd';
import { CloseCircleFilled, WarningFilled } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { useAppState } from '@/hooks/use-app-state';
import { getStatusBadge, getUrgencyBadge } from '../utils';

import type { ColumnsType } from 'antd/es/table';
import type { DpaeListItem, DpaeStatus, DpaeUrgency } from '../type';

export const useDpaeColumns = (): ColumnsType<DpaeListItem> => {
  const { t } = useTranslation();
  const { users } = useAppState();
  const history = useHistory();

  return useMemo(
    () => [
      {
        title: t('dpae.columns.employee'),
        dataIndex: ['employee', 'first_name'],
        key: 'employee',
        render: (_: unknown, record: DpaeListItem) => {
          const emp = record.employee;
          const displayName =
            emp?.display_name ||
            `${emp?.first_name || ''} ${emp?.last_name || ''}`.trim() ||
            '-';
          const recordId = emp?.record_id;
          return (
            <div
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
              onClick={(e) => {
                if (recordId) {
                  e.stopPropagation();
                  history.push(`/app/team/collaborators/${recordId}/dashboard`);
                }
              }}
            >
              <Avatar src={emp?.picture} size={25}>
                {emp?.initials || displayName?.charAt(0)?.toUpperCase() || '-'}
              </Avatar>
              <span
                style={{
                  cursor: recordId ? 'pointer' : 'default',
                  textDecoration: recordId ? 'underline' : 'none',
                }}
              >
                {displayName}
              </span>
            </div>
          );
        },
      },
      {
        title: t('dpae.columns.start-date'),
        dataIndex: ['contract', 'start_date'],
        key: 'start_date',
        render: (_: string, record: DpaeListItem) => {
          const startDate = record.contract?.start_date;
          const startTime = record.contract?.start_time;
          if (!startDate) return '-';
          return startTime
            ? moment(startDate).format('L') + ' ' + startTime
            : moment(startDate).format('L');
        },
      },
      {
        title: t('dpae.columns.contract-type'),
        dataIndex: ['contract', 'type'],
        key: 'contract_type',
        render: (type: string) => type || '-',
      },
      {
        title: t('dpae.columns.status'),
        dataIndex: 'status',
        key: 'status',
        render: (status: DpaeStatus, record: DpaeListItem) => {
          const badge = getStatusBadge(status, t(`dpae.statuses.${status}`));
          if (status !== 'rejected' && status !== 'error') {
            return badge;
          }
          const Icon = status === 'rejected' ? CloseCircleFilled : WarningFilled;
          const iconColor = status === 'rejected' ? '#cf1322' : '#a8071a';
          const summary = record.anomaly_summary;
          const blocking = summary?.blocking ?? 0;
          const warnings = summary?.warning ?? 0;
          return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Tooltip title={t(`dpae.statuses.${status}-tooltip`, { defaultValue: t(`dpae.statuses.${status}`) })}>
                <Icon style={{ color: iconColor, fontSize: 14 }} />
              </Tooltip>
              {badge}
              {blocking > 0 && (
                <Tooltip title={t('dpae.errors.severity.blocking')}>
                  <span
                    style={{
                      background: '#cf1322',
                      color: '#fff',
                      borderRadius: 10,
                      padding: '1px 8px',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {blocking}
                  </span>
                </Tooltip>
              )}
              {warnings > 0 && (
                <Tooltip title={t('dpae.errors.severity.warning')}>
                  <span
                    style={{
                      background: '#fa8c16',
                      color: '#fff',
                      borderRadius: 10,
                      padding: '1px 8px',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    {warnings}
                  </span>
                </Tooltip>
              )}
            </span>
          );
        },
      },
      {
        title: t('dpae.columns.urgency'),
        dataIndex: 'urgency',
        key: 'urgency',
        render: (urgency: DpaeUrgency) => getUrgencyBadge(urgency, t(`dpae.urgency.${urgency}`)),
      },
      {
        title: t('dpae.columns.submitted-by'),
        dataIndex: 'submitted_by',
        key: 'submitted_by',
        render: (submittedBy: string | undefined) => {
          if (!submittedBy) return '-';
          const user = users?.find((u) => u.recordId === submittedBy);
          if (!user) return submittedBy;
          
          return user.displayName || submittedBy;
        },
      },
    ],
    [t, history, users]
  );
};
