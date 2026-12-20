import React, { FC, useState } from 'react';
import styled from 'styled-components';
import TableView from '@/layouts/TableView';
import { Table } from 'antd';
import { V4Checklist } from './types';
import { useTranslation } from 'react-i18next';
import { ChecklistDrawer, ChecklistHeader } from './components';
import { useChecklistTableColumns, useGetChecklists } from './hooks';

type CheckListsProps = {
  className?: string;
};

const CheckLists: FC<CheckListsProps> = ({ className }) => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [drawerChecklist, setDrawerChecklist] = useState<V4Checklist | undefined | null>(null);

  const { t } = useTranslation();
  const { checklists, loading } = useGetChecklists({
    page,
    q: search || undefined,
  });

  const columns = useChecklistTableColumns((c) => setDrawerChecklist(c));

  return (
    <div className={className}>
      <h2>{t('settings.checklists.title')}</h2>
      <div style={{ backgroundColor: 'white', padding: 25, borderRadius: 10, marginTop: 25 }}>
        <TableView>
          <ChecklistHeader
            onCreate={() => setDrawerChecklist(undefined)}
            onSearchChange={(newSearch) => {
              setSearch(newSearch);
              setPage(1);
            }}
          />
          <Table
            rowKey={'id'}
            columns={columns}
            loading={loading}
            dataSource={checklists?.data || []}
            pagination={{
              position: ['bottomRight'],
              pageSize: 15,
              current: page,
              total: checklists?.meta?.total,
              showSizeChanger: false,
              hideOnSinglePage: true,
            }}
            onChange={(pagination) => setPage(pagination.current || 1)}
          />
        </TableView>
      </div>
      <ChecklistDrawer checklist={drawerChecklist} onClose={() => setDrawerChecklist(null)} />
    </div>
  );
};

const CheckListsStyled = styled(CheckLists)``;

export default CheckListsStyled;
