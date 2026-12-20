import ContainerView from '@/layouts/ContainerView';
import AppContext from '@/pages/app/context';
import { IAccountingSubscription } from '@/types/super-admin/accounting/index.model';
import { Table } from 'antd';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import Header from './components/Header';
import { useSubscriptions } from './hooks/use-subscriptions';

interface Props {
  className?: string;
}

const SuperAdminAccountingSubscriptions: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();

  const { columns, loadingSubscriptions, subscriptions, dates, filters, setDates, setFilters } = useSubscriptions();

  const [filtered, setFiltered] = useState<IAccountingSubscription[]>([]);

  useEffect(() => {
    const subscriptionsFilters = localStorage.getItem('accounting.subscriptions.filters');
    if (!subscriptionsFilters) return;
    setFilters(JSON.parse(subscriptionsFilters));
  }, [localStorage]);

  useEffect(() => {
    localStorage.setItem('accounting.subscriptions.filters', JSON.stringify(filters));

    setFiltered(
      subscriptions.filter((subscription: IAccountingSubscription) => {
        const search = filters.search.toLowerCase();
        const matchesSearch =
          filters.search !== ''
            ? (subscription.company && subscription.company.toLowerCase().includes(search)) ||
              subscription.id.toLowerCase().includes(search)
            : true;

        const matchesStatuses = filters.statuses.length > 0 ? filters.statuses.includes(subscription.status) : true;
        const matchesTypes = filters.types.length > 0 ? filters.types.includes(subscription.billing_period_unit) : true;

        return matchesSearch && matchesStatuses && matchesTypes;
      }),
    );
  }, [filters, loadingSubscriptions, subscriptions]);

  const onRow = (subscription: IAccountingSubscription) => {
    return {
      onClick: () => history.push(`/app/super-admin/accounting/subscriptions/${subscription.id}`),
    };
  };

  return (
    <ContainerView className={className}>
      <Header filters={filters} setFilters={setFilters} dates={dates} setDates={setDates} filtered={filtered} />
      <Table
        columns={columns}
        loading={loadingSubscriptions}
        dataSource={filtered}
        rowKey="id"
        onRow={onRow}
        className="row-clickable"
        pagination={{ pageSize: 100 }}
      />
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingSubscriptions)`
  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
    }
  }
`;
