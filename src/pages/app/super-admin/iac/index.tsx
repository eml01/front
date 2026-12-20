import ContainerView from '@/layouts/ContainerView';
import { Spin, Table } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';
import Header from './components/header';
import { useIacAccounts } from './hooks/use-iac-accounts';
import { useIacFilters } from './hooks/use-iac-filters';

interface Props {
  className?: string;
}

const SuperAdminIac: React.FC<Props> = ({ className }) => {
  const [filteredColumns, setFilteredColumns] = useState<string[]>([]);

  const { iacAccounts, loadingIacAccounts, columns, getIacAccounts } = useIacAccounts();
  const { iacFilters, loadingIacFilters, getIacFilters } = useIacFilters();

  return (
    <ContainerView className={className}>
      {loadingIacFilters ? (
        <div className="loader">
          <Spin spinning={loadingIacFilters} />
        </div>
      ) : (
        <>
          <Header
            iacFilters={iacFilters}
            iacAccounts={iacAccounts}
            getIacAccounts={getIacAccounts}
            getIacFilters={getIacFilters}
            filteredColumns={filteredColumns}
            setFilteredColumns={setFilteredColumns}
          />
          <div className="content">
            <Table
              columns={columns.filter((column) => filteredColumns.includes(column.key as string))}
              loading={loadingIacAccounts}
              dataSource={iacAccounts}
              pagination={{ defaultPageSize: 100 }}
            />
          </div>
        </>
      )}
    </ContainerView>
  );
};

export default styled(SuperAdminIac)`
  .loader {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 25px;
  }

  .ant-table-tbody {
    .ant-table-cell {
      padding: 5px 15px !important;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  .ant-table-thead {
    .ant-table-cell {
      font-size: 12px;
    }
  }
`;
