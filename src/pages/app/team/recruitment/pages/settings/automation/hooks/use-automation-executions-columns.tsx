import React, { useMemo } from 'react';
import { Tag } from 'antd';
import moment from 'moment';
import { useTranslation } from 'react-i18next';
import type { ColumnsType } from 'antd/es/table';
import type { AutomationExecution } from '@/pages/app/team/recruitment/types';

export const useAutomationExecutionsColumns = (): ColumnsType<AutomationExecution> => {
  const { t } = useTranslation('recruitment');
  return useMemo<ColumnsType<AutomationExecution>>(
    () => [
      {
        title: t('SETTINGS.AUTOMATION.EXECUTIONS.COL_STATUS'),
        key: 'status',
        render: (_: unknown, e: AutomationExecution) => (
          <Tag color={e.status === 'success' ? 'green' : 'red'}>
            {t(`SETTINGS.AUTOMATION.EXECUTIONS.STATUS_${e.status.toUpperCase()}`)}
          </Tag>
        ),
      },
      {
        title: t('SETTINGS.AUTOMATION.EXECUTIONS.COL_TIME'),
        key: 'time',
        render: (_: unknown, e: AutomationExecution) => moment(e.executedAt).format('YYYY-MM-DD HH:mm'),
      },
      {
        title: t('SETTINGS.AUTOMATION.EXECUTIONS.COL_ERROR'),
        key: 'error',
        render: (_: unknown, e: AutomationExecution) => e.message ?? '—',
      },
    ],
    [t],
  );
};
