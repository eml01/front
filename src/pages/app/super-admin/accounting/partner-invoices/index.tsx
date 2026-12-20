import ContainerView from '@/layouts/ContainerView';
import colors from '@/styles/colors';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { Table } from 'antd';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import { usePartnerInvoices } from './hooks/use-partner-invoices';

interface Props {
  className?: string;
}

const SuperAdminAccountingPartnerInvoices: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();

  const {
    columns,
    loadingInvoices,
    invoices,
    filters,
    setFilters,
    dates,
    setDates,
  } = usePartnerInvoices();

  const [filtered, setFiltered] = useState<IAccountingInvoice[]>([]);

  useEffect(() => {
    const storedFilters = localStorage.getItem('accounting.partner-invoices.filters');
    if (storedFilters) {
      try {
        const parsedFilters = JSON.parse(storedFilters);
        if (parsedFilters && parsedFilters.countries) {
          setFilters(parsedFilters);
        }
      } catch (error) {
        console.error('Error parsing filters from localStorage:', error);
      }
    }
  }, [setFilters]);

  useEffect(() => {
    if (!loadingInvoices) {
      localStorage.setItem('accounting.partner-invoices.dates', JSON.stringify(dates));
    }
  }, [dates, loadingInvoices]);

  useEffect(() => {
    if (loadingInvoices) return;
    localStorage.setItem('accounting.partner-invoices.filters', JSON.stringify(filters));

    setFiltered(
      invoices
        .filter((invoice) => {
          const search = filters.search.toLowerCase();
          const matchesSearch =
            filters.search !== ''
              ? (invoice.company && invoice.company.toLowerCase().includes(search)) ||
                invoice.invoice_id.toLowerCase().includes(search) ||
                (invoice as any).partner_name?.toLowerCase().includes(search)
              : true;

          const matchesStatuses =
            filters.statuses.length > 0 ? filters.statuses.includes(invoice.status) : true;

          const matchesTypes =
            filters.types.length > 0 ? filters.types.includes(invoice.invoice_type) : true;

          const matchesCountries =
            filters.countries.length > 0 ? filters.countries.includes(invoice.country) : true;

          return matchesSearch && matchesStatuses && matchesTypes && matchesCountries;
        })
        .sort((a, b) => {
          const aMatch = a.invoice_id.match(/^P(\d{6})(\d+)$/);
          const bMatch = b.invoice_id.match(/^P(\d{6})(\d+)$/);

          if (!aMatch || !bMatch) return 0;

          const [, aPrefix, aNumber] = aMatch;
          const [, bPrefix, bNumber] = bMatch;

          const prefixComparison = bPrefix.localeCompare(aPrefix);
          if (prefixComparison !== 0) {
            return prefixComparison;
          }

          return Number(bNumber) - Number(aNumber);
        }),
    );
  }, [filters, invoices, loadingInvoices]);

  const onRow = (invoice: IAccountingInvoice) => {
    return {
      onClick: () => history.push(`/app/super-admin/accounting/partner-invoices/${invoice.id}`),
    };
  };

  return (
    <ContainerView className={className}>
      <Header
        filters={filters}
        setFilters={setFilters}
        dates={dates}
        setDates={setDates}
        filtered={filtered}
      />
      <Table
        columns={columns}
        loading={loadingInvoices}
        dataSource={filtered}
        rowKey="invoice_id"
        onRow={onRow}
        rowClassName={() => 'row-clickable'}
        pagination={{ pageSize: 100 }}
      />
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingPartnerInvoices)`
  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
      white-space: nowrap;
    }
  }
`;
