import TableView from '@/layouts/TableView';
import { Table } from 'antd';
import 'moment-timezone';
import React from 'react';
import { Helmet } from 'react-helmet';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Header from './components/header';
import { useContractTemplates } from './hooks/use-contract-templates';

type Props = {
  className?: string;
};

const ContractTemplatesList = ({ className }: Props) => {
  const { t } = useTranslation();
  const { columns, contractTemplates, loading } = useContractTemplates();

  return (
    <TableView className={className}>
      <Helmet>
        <title>{t('general.contract-templates')} - Shyfter</title>
      </Helmet>
      <Header />
      <Table
        dataSource={contractTemplates}
        columns={columns}
        rowKey="id"
        loading={loading}
        pagination={{ position: ['bottomRight'] }}
      />
    </TableView>
  );
};

export default styled(ContractTemplatesList)``;
