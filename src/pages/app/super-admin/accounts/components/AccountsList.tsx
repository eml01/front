import ContainerView from '@/layouts/ContainerView';
import TableView from '@/layouts/TableView';
import ImpersonateButton from '@/pages/app/components/ImpersonateButton';
import { IAccount } from '@/types/account.model';
import { BackTop, Table } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { GetAccountsParams } from '../api';
import Header from './Header';
import ModalNewAccount from './ModalNewAccount';

moment.tz.setDefault('Atlantic/Reykjavik');

const COLUMN_SORT_MAPPING: Record<string, GetAccountsParams['sort_by']> = {
  id: 'id',
  accountName: 'accountName',
  departmentName: 'departmentName',
  shortcode: 'shortcode',
  country: 'country',
  lang: 'lang',
  subscribtionDate: 'subscribedate',
  accountType: 'accountType',
  paymentType: 'paymentType',
  users: 'users',
};

interface Props {
  className?: string;
  params: GetAccountsParams;
  accounts: IAccount[];
  meta?: { total: number; total_pages: number; current_page: number; per_page: number };
  loadingAccounts: boolean;
  onParamsChange: (partial: Partial<GetAccountsParams>) => void;
  onTableChange: (
    page: number,
    perPage: number,
    sort_by: GetAccountsParams['sort_by'],
    sort_direction: GetAccountsParams['sort_direction'],
  ) => void;
  setShowModalInvoiceCheck: React.Dispatch<React.SetStateAction<boolean>>;
}

const AccountsList: React.FC<Props> = ({
  className,
  params,
  accounts,
  meta,
  loadingAccounts,
  onParamsChange,
  onTableChange,
  setShowModalInvoiceCheck,
}) => {
  const { i18n } = useTranslation(undefined, { useSuspense: false });
  const history = useHistory();
  const [showModalNewAccount, setShowModalNewAccount] = useState<boolean>(false);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.locale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n.language]);

  const onRow = useCallback(
    (account: IAccount) => ({
      onClick: () => {
        history.push(`/app/super-admin/accounts/${account.accountId}/${account.departmentId}`);
      },
    }),
    [history],
  );

  const dataSource = useMemo(
    () =>
      accounts.map((account) => ({
        ...account,
        id: `${account.accountId} / ${account.departmentId}`,
      })),
    [accounts],
  );

  const sortOrderFor = (key: string): 'ascend' | 'descend' | undefined => {
    const mapped = COLUMN_SORT_MAPPING[key];
    if (!mapped || params.sort_by !== mapped) return undefined;
    return params.sort_direction === 'desc' ? 'descend' : 'ascend';
  };

  const columns = useMemo(
    () => [
      {
        title: 'Email',
        dataIndex: 'email',
        key: 'email',
        hidden: true,
        className: 'email-hidden',
        align: 'center' as const,
      },
      {
        title: 'Ids',
        dataIndex: 'id',
        key: 'id',
        sorter: true,
        sortOrder: sortOrderFor('id'),
        render: (_: string, record: IAccount) => (
          <span>
            {record.accountId}/{record.departmentId}
          </span>
        ),
      },
      {
        title: 'Compte',
        dataIndex: 'accountName',
        key: 'accountName',
        sorter: true,
        sortOrder: sortOrderFor('accountName'),
      },
      {
        title: 'Département',
        dataIndex: 'departmentName',
        key: 'departmentName',
        sorter: true,
        sortOrder: sortOrderFor('departmentName'),
      },
      {
        title: 'Code',
        dataIndex: 'shortcode',
        key: 'shortcode',
        sorter: true,
        sortOrder: sortOrderFor('shortcode'),
      },
      {
        title: 'Pays',
        dataIndex: 'country',
        key: 'country',
        sorter: true,
        sortOrder: sortOrderFor('country'),
      },
      {
        title: 'Lang',
        dataIndex: 'lang',
        key: 'lang',
        sorter: true,
        sortOrder: sortOrderFor('lang'),
      },
      {
        title: 'Enreg.',
        key: 'subscribtionDate',
        sorter: true,
        sortOrder: sortOrderFor('subscribtionDate'),
        render: (_: string, record: IAccount) => `${moment.unix(record.subscribedate).format('DD/MM/YY')}`,
      },
      {
        title: 'Type',
        key: 'accountType',
        dataIndex: 'accountType',
        sorter: true,
        sortOrder: sortOrderFor('accountType'),
        render: (_: string, record: IAccount) => (
          <span>
            {record.accountType}
            {record.newPrices ? ' ✅' : ''}
          </span>
        ),
      },
      {
        title: 'Paiement',
        key: 'paymentType',
        dataIndex: 'paymentType',
        sorter: true,
        sortOrder: sortOrderFor('paymentType'),
      },
      {
        title: 'Users',
        dataIndex: 'users',
        key: 'users',
        sorter: true,
        sortOrder: sortOrderFor('users'),
      },
      {
        title: 'Shifts',
        dataIndex: 'shifts',
        key: 'shifts',
        render: (_: string, record: IAccount) => (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {record.stats?.next_unapproved_shifts && record.stats?.next_approved_shifts && (
              <span>
                {record.stats?.next_unapproved_shifts}/{record.stats?.next_approved_shifts}
              </span>
            )}
            {record.stats?.last_shift && (
              <span style={{ fontSize: '10px', textAlign: 'center' }}>
                {moment.unix(record.stats?.last_shift).format('DD/MM/YY')}
              </span>
            )}
          </div>
        ),
      },
      {
        title: 'Clock.',
        dataIndex: 'clockings',
        key: 'clockings',
        render: (_: string, record: IAccount) => <span>{record.stats?.previous_15days_clockings}</span>,
      },
      {
        title: 'Actions',
        key: 'actions',
        render: (_: string, record: IAccount) =>
          record.active && <ImpersonateButton accountId={record.accountId} departmentId={record.departmentId} />,
      },
    ],
    [params.sort_by, params.sort_direction],
  );

  const handleTableChange = useCallback(
    (pagination: any, _filters: any, sorter: any) => {
      window.scrollTo(0, 0);
      let sort_by: GetAccountsParams['sort_by'];
      let sort_direction: GetAccountsParams['sort_direction'];
      if (sorter && !Array.isArray(sorter) && sorter.columnKey) {
        const mapped = COLUMN_SORT_MAPPING[sorter.columnKey as string];
        if (sorter.order === 'ascend') {
          sort_by = mapped;
          sort_direction = 'asc';
        } else if (sorter.order === 'descend') {
          sort_by = mapped;
          sort_direction = 'desc';
        }
      }
      onTableChange(pagination.current ?? 1, pagination.pageSize ?? params.per_page, sort_by, sort_direction);
    },
    [onTableChange, params.per_page],
  );

  const rowClassName = useCallback(
    (record: IAccount) => (record.departmentActive ? 'row-clickable' : 'row-clickable inactive'),
    [],
  );

  return (
    <ContainerView>
      <TableView className={className}>
        <BackTop visibilityHeight={20}>
          <i className="icon-up-big"></i>
        </BackTop>
        <Header
          params={params}
          onParamsChange={onParamsChange}
          disabled={loadingAccounts}
          setShowModalNewAccount={setShowModalNewAccount}
          setShowModalInvoiceCheck={setShowModalInvoiceCheck}
        />
        {meta?.total ? (
          <div className="records-count">
            <span>Records: {meta.total}</span>
          </div>
        ) : null}
        <Table
          loading={loadingAccounts}
          dataSource={dataSource}
          columns={columns}
          onRow={onRow}
          rowKey="id"
          onChange={handleTableChange}
          rowClassName={rowClassName}
          pagination={{
            current: params.page,
            pageSize: params.per_page,
            total: meta?.total,
            showSizeChanger: true,
            pageSizeOptions: ['10', '25', '50', '100', '200'],
            position: ['bottomCenter'],
          }}
        />
      </TableView>
      <ModalNewAccount
        visible={showModalNewAccount}
        accounts={accounts}
        onClose={() => {
          setShowModalNewAccount(false);
        }}
      />
    </ContainerView>
  );
};

export default styled(AccountsList)`
  tbody > tr > td {
    padding: 7px;
  }
  .inactive {
    background-color: #ffd0d0;
  }
  .records-count {
    display: flex;
    justify-content: flex-end;
    margin: 0 10px 10px 0;

    span {
      font-size: 14px;
    }
  }
  .email-hidden {
    display: none;
  }
`;
