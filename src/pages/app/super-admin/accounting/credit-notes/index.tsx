import ContainerView from '@/layouts/ContainerView';
import { IAccountingCreditNote } from '@/types/super-admin/accounting/index.model';
import { Table } from 'antd';
import React, { useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import { useCreditNotesList } from './hooks/use-credit-notes-list';
import { GetCreditNotesParams } from './api';
import moment from 'moment';

interface Props {
  className?: string;
}

const SuperAdminAccountingCreditNotes: React.FC<Props> = ({ className }) => {
  const history = useHistory();

  const initialParams = useMemo<GetCreditNotesParams>(() => {
    const raw = window.location.search || '';
    const saved = localStorage.getItem('accounting.credit-notes.querystring');
    const sp = new URLSearchParams(raw.length > 1 ? raw : saved || '');
    return {
      start: sp.get('start') || moment().subtract(3, 'month').startOf('month').format('YYYY-MM-DD'),
      end: sp.get('end') || moment().endOf('month').format('YYYY-MM-DD'),
      q: sp.get('q') || undefined,
      statuses: sp.getAll('statuses[]').length > 0 ? sp.getAll('statuses[]') : undefined,
      sort_by: (sp.get('sort_by') as GetCreditNotesParams['sort_by']) || undefined,
      sort_direction: (sp.get('sort_direction') as 'asc' | 'desc') || undefined,
      page: sp.get('page') ? parseInt(sp.get('page') as string, 10) : 1,
      per_page: sp.get('per_page') ? parseInt(sp.get('per_page') as string, 10) : 50,
    };
  }, []);

  const [params, setParams] = useState<GetCreditNotesParams>(initialParams);

  const { columns, loading, creditNotes, meta } = useCreditNotesList(params);

  const columnSortMapping: Record<string, GetCreditNotesParams['sort_by']> = {
    total: 'total',
    created_at: 'created_at',
  };

  const handleTableChange = (pagination: any, _filters: any, sorter: any) => {
    let sort_by: GetCreditNotesParams['sort_by'];
    let sort_direction: GetCreditNotesParams['sort_direction'];
    if (!Array.isArray(sorter) && sorter.field) {
      sort_by = columnSortMapping[sorter.field];
      if (sorter.order === 'ascend') {
        sort_direction = 'asc';
      } else if (sorter.order === 'descend') {
        sort_direction = 'desc';
      }
    }
    setParams((prev) => ({
      ...prev,
      page: pagination.current,
      per_page: pagination.pageSize,
      sort_by,
      sort_direction,
    }));
  };

  const handleParamsChange = (partial: Partial<GetCreditNotesParams>) => {
    setParams((prev) => ({ ...prev, ...partial, page: 1 }));
  };

  const onRow = (creditNote: IAccountingCreditNote) => {
    return {
      onClick: () => history.push(`/app/super-admin/accounting/credit-notes/${creditNote.id}`),
    };
  };

  return (
    <ContainerView className={className}>
      <Header params={params} onParamsChange={handleParamsChange} meta={meta} />
      <Table
        columns={columns}
        loading={loading}
        dataSource={creditNotes}
        rowKey="id"
        onRow={onRow}
        className="row-clickable"
        pagination={{
          current: params.page,
          pageSize: params.per_page,
          total: meta?.total,
          showSizeChanger: true,
          pageSizeOptions: ['25', '50', '100'],
        }}
        onChange={handleTableChange}
      />
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingCreditNotes)`
  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
    }
  }
`;
