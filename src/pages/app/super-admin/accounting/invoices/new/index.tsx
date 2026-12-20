import ContainerView from '@/layouts/ContainerView';
import AppContext from '@/pages/app/context';
import { IAccountingInvoiceItem } from '@/types/super-admin/accounting/index.model';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useCustomers } from '../../customers/hooks/use-customers';
import InvoiceItems from '../components/items';
import Header from './components/Header';

interface Props {
  className?: string;
}

const SuperAdminAccountingCreateInvoice: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  const { customers, loadingCustomers } = useCustomers();
  const [items, setItems] = useState<IAccountingInvoiceItem[]>([]);

  return (
    <ContainerView className={className}>
      <Header />
      <div className="content">
        <InvoiceItems items={items} setItems={setItems} customers={customers} />
      </div>
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingCreateInvoice)`
  .content {
    padding: 20px;
    padding-top: 0;

    .left,
    .right {
      flex: 1;
    }
  }
`;
