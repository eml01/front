import ContainerView from '@/layouts/ContainerView';
import { IAccountingQuote, IAccountingQuoteItem } from '@/types/super-admin/accounting/index.model';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { useCustomers } from '../../customers/hooks/use-customers';
import QuoteItems from '../components/items';
import Header from './components/Header';
import ModalQuoteCreated from './components/ModalQuoteCreated';

interface Props {
  className?: string;
}

const SuperAdminAccountingCreateQuote: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();

  const { customers } = useCustomers();
  const [items, setItems] = useState<IAccountingQuoteItem[]>([]);
  const [quote, setQuote] = useState<IAccountingQuote | null>(null);

  return (
    <ContainerView className={className}>
      <Header />
      <div className="content">
        <QuoteItems items={items} setItems={setItems} customers={customers} setQuote={setQuote} />
      </div>
      <ModalQuoteCreated quote={quote} setQuote={setQuote} />
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingCreateQuote)`
  .content {
    padding: 20px;
    padding-top: 0;

    .left,
    .right {
      flex: 1;
    }
  }
`;
