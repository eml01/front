import ContainerView from '@/layouts/ContainerView';
import { IAccountingCustomer } from '@/types/super-admin/accounting/index.model';
import { Table } from 'antd';
import React, { useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import { useCustomersList } from './hooks/use-customers-list';
import { GetCustomersParams } from './api';
import moment from 'moment';

interface Props {
  className?: string;
}

const SuperAdminAccountingCustomers: React.FC<Props> = ({ className }) => {
  const history = useHistory();

  const initialParams = useMemo<GetCustomersParams>(() => {
    const raw = window.location.search || '';
    const saved = localStorage.getItem('accounting.customers.querystring');
    const sp = new URLSearchParams(raw.length > 1 ? raw : saved || '');
    return {
      start: sp.get('start') || moment().set({ year: 2018 }).startOf('year').format('YYYY-MM-DD'),
      end: sp.get('end') || moment().endOf('month').format('YYYY-MM-DD'),
      q: sp.get('q') || undefined,
      countries: sp.getAll('countries[]').length > 0 ? sp.getAll('countries[]') : undefined,
      vat: (sp.get('vat') as GetCustomersParams['vat']) || undefined,
      subscription: (sp.get('subscription') as GetCustomersParams['subscription']) || undefined,
      paid: (sp.get('paid') as GetCustomersParams['paid']) || undefined,
      payment_method: (sp.get('payment_method') as GetCustomersParams['payment_method']) || undefined,
      sort_by: (sp.get('sort_by') as GetCustomersParams['sort_by']) || undefined,
      sort_direction: (sp.get('sort_direction') as 'asc' | 'desc') || undefined,
      page: sp.get('page') ? parseInt(sp.get('page') as string, 10) : 1,
      per_page: sp.get('per_page') ? parseInt(sp.get('per_page') as string, 10) : 50,
    };
  }, []);

  const [params, setParams] = useState<GetCustomersParams>(initialParams);

  const { columns, loading, customers, meta } = useCustomersList(params);

  const columnSortMapping: Record<string, GetCustomersParams['sort_by']> = {
    last_run_date: 'last_run_date',
    next_run_date: 'next_run_date',
    total_invoiced: 'total_invoiced',
    total_unpaid: 'total_unpaid',
  };

  const handleTableChange = (pagination: any, _filters: any, sorter: any) => {
    let sort_by: GetCustomersParams['sort_by'];
    let sort_direction: GetCustomersParams['sort_direction'];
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

  const handleParamsChange = (partial: Partial<GetCustomersParams>) => {
    setParams((prev) => ({ ...prev, ...partial, page: 1 }));
  };

  const onRow = (customer: IAccountingCustomer) => {
    return {
      onClick: () => history.push(`/app/super-admin/accounting/customers/${customer.id}`),
    };
  };

  return (
    <ContainerView className={className}>
      <Header params={params} onParamsChange={handleParamsChange} meta={meta} />
      <Table
        columns={columns}
        loading={loading}
        dataSource={customers}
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

export default styled(SuperAdminAccountingCustomers)`
  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
    }
  }

  .ant-table-thead {
    .ant-table-cell {
      font-size: 12px;
    }
  }
`;
