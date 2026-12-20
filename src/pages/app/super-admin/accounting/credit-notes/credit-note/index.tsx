import ContainerView from '@/layouts/ContainerView';
import AppContext from '@/pages/app/context';
import { Spin } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import InvoiceItems from '../components/items';
import Header from './components/header';
import { useDetails } from './hooks/use-details';

interface Props {
  className?: string;
}

const SuperAdminAccountingInvoice: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);

  const { creditNoteDetails, getCreditNoteDetails, loadingCreditNoteDetails } = useDetails();

  return (
    <ContainerView className={className}>
      {loadingCreditNoteDetails ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 25 }}>
          <Spin spinning={loadingCreditNoteDetails} />
        </div>
      ) : (
        <div className="container">
          <Header creditNoteDetails={creditNoteDetails} getCreditNoteDetails={getCreditNoteDetails} />
          <div className="content">{creditNoteDetails && <InvoiceItems creditNote={creditNoteDetails} />}</div>
        </div>
      )}
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingInvoice)`
  .content {
    padding: 20px;
    padding-top: 0;

    .left,
    .right {
      flex: 1;
    }
  }
`;
