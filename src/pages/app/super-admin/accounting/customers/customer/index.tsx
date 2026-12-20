import ContainerView from '@/layouts/ContainerView';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Form, Spin } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import Actions from './components/actions';
import Header from './components/Header';
import Left from './components/Left';
import Right from './components/Right';
import { useDetails } from './hooks/use-details';

interface Props {
  className?: string;
}

const SuperAdminAccountingCustomers: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const [form] = useForm();

  const { loadingDetails, customerDetails, setCustomerDetails, getCustomerDetails } = useDetails();

  const [loadingSave, setLoadingSave] = useState(false);
  const [formHasChanged, setFormHasChanged] = useState<boolean>(false);
  const [modalLastInvoiceVisible, setModalLastInvoiceVisible] = useState<boolean>(false);
  const [lastInvoice, setLastInvoice] = useState<boolean>(false);

  useEffect(() => {
    if (!customerDetails) return;

    form.setFieldsValue({
      ...customerDetails.account,
      peppol_id: customerDetails.customer.peppol_id,
    });
  }, [form, customerDetails]);

  const onReset = () => {
    setFormHasChanged(false);
    form.resetFields();
    if (customerDetails) {
      form.setFieldsValue({
        ...customerDetails.account,
        peppol_id: customerDetails.customer.peppol_id,
      });
    }
  };

  const onFinish = (values: any) => {
    if (!customerDetails) return;

    setLoadingSave(true);
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerDetails?.customer.id}`,
        { ...values, last_invoice: lastInvoice },
        {
          params: {
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        setCustomerDetails({
          ...customerDetails,
          account: { ...customerDetails.account, ...values },
          customer: { ...customerDetails.customer, peppol_id: values.peppol_id },
        });
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingSave(false);
        setFormHasChanged(false);
      });
  };

  const onValuesChange = (changedValues: any, values: any) => {
    if (
      changedValues &&
      changedValues.account_type &&
      (changedValues.account_type == 'CHURN' || changedValues.account_type == 'BLOCKED')
    ) {
      setModalLastInvoiceVisible(true);
    }
    setFormHasChanged(true);
  };

  return (
    <ContainerView className={className}>
      {loadingDetails ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 25 }}>
          <Spin spinning={loadingDetails} />
        </div>
      ) : (
        <div className="container">
          <Header customerDetails={customerDetails} />
          <Form form={form} className="content" layout="vertical" onFinish={onFinish} onValuesChange={onValuesChange}>
            <div className="left">
              <Left customerDetails={customerDetails} form={form} onRefetchCustomer={getCustomerDetails} />
            </div>
            <div className="right">
              <Right />
            </div>
            <Actions active={formHasChanged} onReset={onReset} saving={loadingSave} />
          </Form>
        </div>
      )}
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingCustomers)`
  .container {
    display: flex;
    flex-direction: column;

    h3 {
      font-weight: bold;
      color: ${colors.green};
    }

    .content {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 25px;
      padding: 20px;
      padding-top: 0;

      .left {
        flex: 1;
      }

      .right {
        flex: 2;
      }
    }
  }
`;
