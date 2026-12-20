import ContainerView from '@/layouts/ContainerView';
import colors from '@/styles/colors';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { Table } from 'antd';
import React, { useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import ModalLinkInvoiceToAccount from './components/ModalLinkInvoiceToAccount';
import { useInvoicesList } from './hooks/use-invoices-list';
import { GetInvoicesParams } from './api';
import moment from 'moment';
import { useQueryClient } from '@tanstack/react-query';

interface Props {
  className?: string;
}

const SuperAdminAccountingInvoices: React.FC<Props> = ({ className }) => {
  const history = useHistory();
  const queryClient = useQueryClient();

  const initialParams = useMemo<GetInvoicesParams>(() => {
    const raw = window.location.search || '';
    const saved = localStorage.getItem('accounting.invoices.querystring');
    const sp = new URLSearchParams(raw.length > 1 ? raw : saved || '');
    return {
      start: sp.get('start') || moment().subtract(3, 'month').startOf('month').format('YYYY-MM-DD'),
      end: sp.get('end') || moment().endOf('month').format('YYYY-MM-DD'),
      q: sp.get('q') || undefined,
      statuses: sp.getAll('statuses[]').length > 0 ? sp.getAll('statuses[]') : undefined,
      types: sp.getAll('types[]').length > 0 ? sp.getAll('types[]') : undefined,
      countries: sp.getAll('countries[]').length > 0 ? sp.getAll('countries[]') : undefined,
      peppol_failed: sp.get('peppol_failed') === '1' ? true : undefined,
      unlinked: sp.get('unlinked') === '1' ? true : undefined,
      sort_by: (sp.get('sort_by') as GetInvoicesParams['sort_by']) || undefined,
      sort_direction: (sp.get('sort_direction') as 'asc' | 'desc') || undefined,
      page: sp.get('page') ? parseInt(sp.get('page') as string, 10) : 1,
      per_page: sp.get('per_page') ? parseInt(sp.get('per_page') as string, 10) : 50,
    };
  }, []);

  const [params, setParams] = useState<GetInvoicesParams>(initialParams);
  const [selectedRowKeys, setSelectedRowKeys] = useState<IAccountingInvoice[]>([]);

  const { columns, loading, invoices, meta, invoiceToLinkToAccount, setInvoiceToLinkToAccount } =
    useInvoicesList(params);

  const columnSortMapping: Record<string, GetInvoicesParams['sort_by']> = {
    total: 'total',
    date: 'date',
  };

  const handleTableChange = (pagination: any, _filters: any, sorter: any) => {
    let sort_by: GetInvoicesParams['sort_by'];
    let sort_direction: GetInvoicesParams['sort_direction'];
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
    setSelectedRowKeys([]);
  };

  const handleParamsChange = (partial: Partial<GetInvoicesParams>) => {
    setParams((prev) => ({ ...prev, ...partial, page: 1 }));
    setSelectedRowKeys([]);
  };

  const onRow = (invoice: IAccountingInvoice) => {
    return {
      onClick: () =>
        history.push(
          `/app/super-admin/accounting/invoices/${invoice.id}${!invoice.customer_id ? '?external=true' : ''}`,
        ),
    };
  };

  const rowSelection = {
    onChange: (_keys: React.Key[], selectedRows: IAccountingInvoice[]) => {
      setSelectedRowKeys(selectedRows);
    },
  };

  return (
    <ContainerView className={className}>
      <Header
        params={params}
        onParamsChange={handleParamsChange}
        selectedRowKeys={selectedRowKeys}
        setSelectedRowKeys={setSelectedRowKeys}
        meta={meta}
      />
      <Table
        columns={columns}
        loading={loading}
        dataSource={invoices}
        rowKey="invoice_id"
        onRow={onRow}
        rowClassName={(invoice) => `${!invoice.customer_id ? 'external' : ''} row-clickable`}
        pagination={{
          current: params.page,
          pageSize: params.per_page,
          total: meta?.total,
          showSizeChanger: true,
          pageSizeOptions: ['25', '50', '100'],
        }}
        onChange={handleTableChange}
        rowSelection={{
          type: 'checkbox',
          selectedRowKeys: selectedRowKeys.map((invoice) => invoice.invoice_id),
          ...rowSelection,
        }}
      />
      {invoiceToLinkToAccount !== '' && (
        <ModalLinkInvoiceToAccount
          invoiceToLinkToAccount={invoiceToLinkToAccount}
          setInvoiceToLinkToAccount={setInvoiceToLinkToAccount}
          onSuccess={() => queryClient.invalidateQueries(['accounting-invoices'])}
        />
      )}
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingInvoices)`
  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
      white-space: nowrap;
    }
  }

  .external {
    background-color: ${colors.blueExtraLight};
  }
`;
