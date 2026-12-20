import React, { useState } from 'react';
import { DatePicker, Select, Table, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import moment, { Moment } from 'moment';
import { ChecklistAudit } from './types';
import { useGetChecklistAudits, useChecklistAuditsTableColumns } from './hooks';
import AuditModal from './components/AuditModal';
import { useAppState } from '@/hooks/use-app-state';

const { RangePicker } = DatePicker;
const { Title } = Typography;

const ChecklistAuditsPage: React.FC = () => {
  const { t } = useTranslation();
  const { users } = useAppState();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[Moment | null, Moment | null] | null>([moment().subtract(6, 'days').startOf('day'), moment().endOf('day')]);
  const [recordId, setRecordId] = useState<string | undefined>(undefined);
  const [selectedAudit, setSelectedAudit] = useState<ChecklistAudit | null>(null);

  const from = dateRange?.[0]?.format('YYYY-MM-DD');
  const to = dateRange?.[1]?.format('YYYY-MM-DD');

  const { audits, loading } = useGetChecklistAudits({ page, perPage: 25, status, from, to, recordId });
  const columns = useChecklistAuditsTableColumns(audits?.data);

  return (
    <div style={{ padding: '24px 24px 0' }}>
      <Title level={3} style={{ marginBottom: 20 }}>
        {t('settings.checklists.audits.title')}
      </Title>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <RangePicker
          value={dateRange}
          format={'DD MMM'}
          onChange={(values) => { setDateRange(values as [Moment | null, Moment | null]); setPage(1); }}
        />
        <Select
          allowClear
          placeholder={t('GLOBAL.STATUS')}
          style={{ width: 180 }}
          value={status}
          onChange={(value) => { setStatus(value); setPage(1); }}
          options={[
            { value: 'completed', label: t('GLOBAL.COMPLETED') },
            { value: 'pending', label: t('GLOBAL.PENDING') },
            { value: 'in_progress', label: t('GLOBAL.IN_PROGRESS') },
          ]}
        />
        <Select
          allowClear
          showSearch
          placeholder={t('GLOBAL.USER')}
          style={{ width: 200 }}
          value={recordId}
          onChange={(value) => { setRecordId(value); setPage(1); }}
          optionFilterProp="label"
          options={users.map((u) => ({ value: u.recordId, label: u.displayName }))}
        />
      </div>
      <Table
        loading={loading}
        dataSource={audits?.data}
        columns={columns}
        rowKey={(record) => record.instance.id}
        onRow={(record) => ({ onClick: () => setSelectedAudit(record), style: { cursor: 'pointer' } })}
        pagination={
          audits?.meta && audits.meta.last_page > 1
            ? {
                current: audits.meta.current_page,
                pageSize: audits.meta.per_page,
                total: audits.meta.total,
                onChange: (p) => setPage(p),
              }
            : false
        }
      />
      <AuditModal audit={selectedAudit} onClose={() => setSelectedAudit(null)} />
    </div>
  );
};

export default ChecklistAuditsPage;
