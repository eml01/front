import { useAppState } from '@/hooks/use-app-state';
import TableView from '@/layouts/TableView';
import { Table } from 'antd';
import 'moment-timezone';
import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { GetContractsParams } from '../api';
import { useContracts } from '../hooks/use-contracts';
import Header from './header';

type Props = {
  className?: string;
  userRecordId?: string;
};

// the preferred sort survives page reloads
const SORT_STORAGE_KEY = 'contracts-list-sort';

const readStoredSort = (): { sort_by?: string; sort_direction?: 'asc' | 'desc' } => {
  try {
    return JSON.parse(localStorage.getItem(SORT_STORAGE_KEY) || '{}') || {};
  } catch {
    return {};
  }
};

const ContractList = ({ className, userRecordId }: Props) => {
  const { activeSection } = useAppState();

  const initialParams = useMemo<GetContractsParams>(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const storedSort = readStoredSort();
    return {
      userRecordId,
      page: searchParams.get('page') ? parseInt(searchParams.get('page') as string, 10) : 1,
      per_page: searchParams.get('per_page') ? parseInt(searchParams.get('per_page') as string, 10) : 10,
      q: searchParams.get('q') || undefined,
      active: searchParams.get('active') ? searchParams.get('active') === '1' : undefined,
      signed: searchParams.get('signed') ? searchParams.get('signed') === '1' : undefined,
      sort_by: searchParams.get('sort_by') || storedSort.sort_by || undefined,
      sort_direction:
        (searchParams.get('sort_direction') as 'asc' | 'desc') || storedSort.sort_direction || undefined,
      sectionId: activeSection || undefined,
    } as GetContractsParams;
  }, [userRecordId, activeSection]);

  const [params, setParams] = useState<GetContractsParams>(initialParams);

  const { columns, contracts, loading, meta } = useContracts(params);

  useEffect(() => {
    setParams(initialParams);
  }, [initialParams]);

  // Mapping table column dataIndex to API sorting fields
  const columnSortMapping: { [key: string]: string } = {
    id: 'id',
    userRecordId: 'first_name',
    start: 'starts_at',
    end: 'ends_at',
    sentAt: 'sent_at',
    signedAt: 'sign_date',
    createdAt: 'date_created',
  };

  const handleTableChange = (pagination: any, filters: any, sorter: any) => {
    let sort_by: GetContractsParams['sort_by'];
    let sort_direction: GetContractsParams['sort_direction'];
    if (!Array.isArray(sorter)) {
      sort_by = (columnSortMapping[sorter.field] as GetContractsParams['sort_by']) || undefined;
      if (sorter.order === 'ascend') {
        sort_direction = 'asc';
      } else if (sorter.order === 'descend') {
        sort_direction = 'desc';
      }
    }
    if (sort_by && sort_direction) {
      localStorage.setItem(SORT_STORAGE_KEY, JSON.stringify({ sort_by, sort_direction }));
    } else {
      localStorage.removeItem(SORT_STORAGE_KEY);
    }
    setParams((prev) => ({
      ...prev,
      page: pagination.current,
      per_page: pagination.pageSize,
      sort_by,
      sort_direction,
    }));
  };

  // reflect the (restored) sort on the column headers
  const sortedColumns = useMemo(
    () =>
      columns.map((column: any) => {
        if (!column.dataIndex || columnSortMapping[column.dataIndex] !== params.sort_by) {
          return { ...column, sortOrder: null };
        }
        return {
          ...column,
          sortOrder: params.sort_direction === 'asc' ? ('ascend' as const) : ('descend' as const),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columns, params.sort_by, params.sort_direction],
  );

  return (
    <TableView className={className}>
      <Header
        onSearchChange={(q: string) => setParams((prev) => ({ ...prev, q, page: 1 }))}
        onFilterChange={(filter) => setParams((prev) => ({ ...prev, ...filter, page: 1 }))}
        currentSearch={params.q}
        currentFilter={
          params.signed !== undefined
            ? params.signed
              ? 'signed'
              : 'unsigned'
            : params.active !== undefined
            ? params.active
              ? 'active'
              : 'inactive'
            : 'all'
        }
      />
      <Table
        dataSource={contracts}
        columns={sortedColumns}
        rowKey="id"
        loading={loading}
        pagination={{
          current: params.page,
          pageSize: params.per_page,
          total: meta?.total,
          position: ['bottomRight'],
          showSizeChanger: true,
        }}
        rowClassName={(contract) => (contract.sentAt ? '' : 'pending-row')}
        onChange={handleTableChange}
      />
    </TableView>
  );
};

export default styled(ContractList)``;
