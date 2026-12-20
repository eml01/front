import ContainerView from '@/layouts/ContainerView';
import { IAccountingQuote } from '@/types/super-admin/accounting/index.model';
import { Table } from 'antd';
import React, { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import { useQuotes } from './hooks/use-quotes';

interface Props {
  className?: string;
}

const SuperAdminAccountingQuotes: React.FC<Props> = ({ className }) => {
  const history = useHistory();

  const { columns, dates, filters, loadingQuotes, quotes, setDates, setFilters } = useQuotes();

  const [filtered, setFiltered] = useState<IAccountingQuote[]>([]);
  const [status, setStatus] = useState<IAccountingQuote['status']>('unpaid');

  useEffect(() => {
    const quotesFilters = localStorage.getItem('accounting.quotes.filters');
    if (!quotesFilters) return;
    setFilters(JSON.parse(quotesFilters));
  }, []);

  useEffect(() => {
    if (loadingQuotes) return;
    localStorage.setItem('accounting.quotes.filters', JSON.stringify(filters));

    setFiltered(
      quotes.filter((invoice) => {
        const search = filters.search.toLowerCase();
        const matchesSearch =
          filters.search !== ''
            ? (invoice.company && invoice.company.toLowerCase().includes(search)) ||
              invoice.quote_id.toLowerCase().includes(search) ||
              invoice.payment_reference.toLowerCase().includes(search)
            : true;

        return matchesSearch && invoice.status == status;
      }),
    );
  }, [filters, quotes, status, loadingQuotes]);

  const onRow = (quote: IAccountingQuote) => {
    return {
      onClick: () => history.push(`/app/super-admin/accounting/quotes/${quote.id}`),
    };
  };

  return (
    <ContainerView className={className}>
      <Header
        filtered={filtered}
        dates={dates}
        setDates={setDates}
        filters={filters}
        setFilters={setFilters}
        status={status}
        setStatus={setStatus}
      />
      <Table
        columns={columns}
        dataSource={filtered}
        loading={loadingQuotes}
        rowKey="quote_id"
        pagination={{ pageSize: 100 }}
        onRow={onRow}
        className="row-clickable"
      />
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingQuotes)`
  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
    }
  }
`;
