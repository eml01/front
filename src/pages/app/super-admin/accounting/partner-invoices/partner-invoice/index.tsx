import ContainerView from '@/layouts/ContainerView';
import { IAccountingInvoiceItem } from '@/types/super-admin/accounting/index.model';
import { Spin } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';
import PartnerInvoiceItems from '../components/items';
import PartnerInvoiceHeader from './components/header';
import { useDetails } from './hooks/use-details';

interface Props {
  className?: string;
}

const SuperAdminAccountingPartnerInvoice: React.FC<Props> = ({ className }) => {
  const { loadingInvoiceDetails, invoiceDetails, setInvoiceDetails, getInvoiceDetails } = useDetails();

  const [items, setItems] = useState<IAccountingInvoiceItem[]>([]);

  return (
    <ContainerView className={className}>
      {loadingInvoiceDetails ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 25 }}>
          <Spin spinning={loadingInvoiceDetails} />
        </div>
      ) : (
        <div className="container">
          <PartnerInvoiceHeader invoiceDetails={invoiceDetails} getInvoiceDetails={getInvoiceDetails} />
          <div className="content">
            <PartnerInvoiceItems
              invoiceDetails={invoiceDetails}
              setInvoiceDetails={setInvoiceDetails}
              items={items}
              setItems={setItems}
              getInvoiceDetails={getInvoiceDetails}
            />
          </div>
        </div>
      )}
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingPartnerInvoice)`
  .content {
    padding: 20px;
    padding-top: 0;

    .left,
    .right {
      flex: 1;
    }
  }
`;
