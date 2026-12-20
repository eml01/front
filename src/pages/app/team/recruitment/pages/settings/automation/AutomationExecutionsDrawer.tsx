import { AutomationRule } from '@/pages/app/team/recruitment/types';
import { useAutomationExecutions } from '@/pages/app/team/recruitment/hooks/useAutomationRules';
import { EmptyState } from '@/pages/app/team/recruitment/components';
import { Alert, Drawer, Table } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAutomationExecutionsColumns } from './hooks/use-automation-executions-columns';

type Props = {
  rule: AutomationRule | null;
  open: boolean;
  onClose: () => void;
};

const AutomationExecutionsDrawer: React.FC<Props> = ({ rule, open, onClose }) => {
  const { t } = useTranslation('recruitment');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = useAutomationExecutions(open ? rule?.id : undefined, page);
  useEffect(() => setPage(1), [rule?.id]);
  const rows = data?.executions ?? [];

  const columns = useAutomationExecutionsColumns();

  return (
    <Drawer
      title={`${t('SETTINGS.AUTOMATION.EXECUTIONS.TITLE')}${rule ? ` · ${rule.name}` : ''}`}
      width={520}
      visible={open}
      onClose={onClose}
      destroyOnClose
    >
      {isError ? (
        <Alert type="error" showIcon message={t('COMMON.LOAD_ERROR')} />
      ) : !isLoading && rows.length === 0 ? (
        <EmptyState icon={['fas', 'clock-rotate-left']} title={t('EMPTY.EXECUTIONS.TITLE')} description={t('EMPTY.EXECUTIONS.DESC')} />
      ) : (
        <Table
          rowKey="id"
          size="small"
          loading={isLoading}
          dataSource={rows}
          columns={columns}
          pagination={{
            current: page,
            pageSize: 15,
            total: data?.meta?.total ?? 0,
            onChange: setPage,
            hideOnSinglePage: true,
          }}
        />
      )}
    </Drawer>
  );
};

export default AutomationExecutionsDrawer;
