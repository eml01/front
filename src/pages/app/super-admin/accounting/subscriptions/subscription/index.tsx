import ContainerView from '@/layouts/ContainerView';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button, Form, InputNumber, message, Spin } from 'antd';
import { useForm } from 'antd/es/form/Form';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { IAdminAccountSettings } from '../../../accounts/account';
import Header from './components/Header';
import { useDetails } from './hooks/use-details';

interface Props {
  className?: string;
}

const SuperAdminAccountingSubscription: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
    dispatch,
  } = useContext(AppContext);
  const history = useHistory();
  const [form] = useForm();

  const { loadingSubscriptionDetails, subscriptionDetails, getSubscriptionDetails } = useDetails();

  const [loadingUpdate, setLoadingUpdate] = useState<boolean>(false);
  const [accountSettings, setAccountSettings] = useState<IAdminAccountSettings | null>(null);

  useEffect(() => {
    if (!subscriptionDetails) return;
    getAccountSettings();
  }, [subscriptionDetails]);

  const getAccountSettings = () => {
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounts/${subscriptionDetails?.account_id}`, {
        params: {
          accountId: subscriptionDetails?.account_id,
        },
      })
      .then(({ data }) => {
        setAccountSettings(data);
        form.setFieldsValue({ ...data });
      })
      .catch((err) => {
        handleError(err);
      });
  };

  const onFinish = (values: any) => {
    setLoadingUpdate(true);
    axios
      .patch(
        `${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/accounts/${subscriptionDetails?.account_id}/pricing`,
        {
          ...values,
        },
        {
          params: {
            accountId: subscriptionDetails?.account_id,
            departmentId: activeDepartmentId,
          },
        },
      )
      .then(({ data }) => {
        message.success('Account pricing updated');
        setAccountSettings(data);
        form.setFieldsValue({ ...data });
      })
      .catch((err) => {
        handleError(err);
      })
      .finally(() => {
        setLoadingUpdate(false);
      });
  };

  return (
    <ContainerView className={className}>
      {loadingSubscriptionDetails ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 25 }}>
          <Spin spinning={loadingSubscriptionDetails} />
        </div>
      ) : (
        <>
          <div className="container">
            <Header subscriptionDetails={subscriptionDetails} getSubscriptionDetails={getSubscriptionDetails} />
            <div className="content">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 50 }}>
                <div style={{ display: 'flex', flexDirection: 'column', fontSize: 16 }}>
                  <Button
                    type="ghost"
                    onClick={() =>
                      history.push(`/app/super-admin/accounting/customers/${subscriptionDetails?.customer_id}`)
                    }
                    style={{ alignSelf: 'flex-start', marginBottom: 5 }}
                  >
                    {subscriptionDetails?.company}
                  </Button>
                  <span>{subscriptionDetails?.address}</span>
                  <span>
                    {subscriptionDetails?.city} {subscriptionDetails?.zip}, {subscriptionDetails?.country}
                  </span>
                  <span>
                    {subscriptionDetails?.first_name} {subscriptionDetails?.last_name} - {subscriptionDetails?.email}
                  </span>
                  <span>
                    VAT: {subscriptionDetails?.country}
                    {subscriptionDetails?.vat}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', fontSize: 16 }}>
                  <span>Created on: {moment(subscriptionDetails?.created_at).format('L HH:mm:ss')}</span>
                  <span>Actived on: {moment(subscriptionDetails?.activated_at).format('L HH:mm:ss')}</span>
                  <span>Next billing on: {moment(subscriptionDetails?.next_run_date).format('DD/MM')}</span>
                </div>
              </div>
              {accountSettings && (
                <div style={{ marginTop: 25 }}>
                  <Button
                    size="large"
                    style={{
                      borderColor:
                        subscriptionDetails?.billing_period_unit == 'month' ? colors.purple : colors.blueLightPastel,
                      borderWidth: 2,
                      borderRadius: 8,
                      color:
                        subscriptionDetails?.billing_period_unit == 'month' ? colors.purple : colors.blueLightPastel,
                    }}
                  >
                    {subscriptionDetails?.billing_period_unit == 'month' ? 'MONTHLY' : 'YEARLY'}
                  </Button>
                  {accountSettings.pricing && accountSettings.pricing.length > 0 ? (
                    <div>
                      <div style={{ marginTop: 10 }}>
                        {accountSettings.pricing.map((pricing) => (
                          <div style={{ fontSize: 14 }}>
                            <span style={{ fontWeight: 'bold' }}>{pricing.price}&euro;</span>
                            <span> - </span>
                            <span>{pricing.desc}</span>
                          </div>
                        ))}
                      </div>
                      <p style={{ fontWeight: 'bold', margin: '15px 0', fontSize: 16 }}>
                        TOTAL: {accountSettings.pricing.reduce((total, pricing) => total + pricing.price, 0)}&euro;/
                        {subscriptionDetails?.billing_period_unit}
                      </p>
                    </div>
                  ) : (
                    <div style={{ marginTop: 10 }}>
                      <Form form={form} layout="vertical" onFinish={onFinish}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, width: '60%' }}>
                          <Form.Item name={['account', 'price_per_user']} label="Price per user" style={{ flex: 1 }}>
                            <InputNumber placeholder="Price per user" size="large" style={{ width: '100%' }} />
                          </Form.Item>
                          <Form.Item name={['account', 'min_price']} label="Price min / 10 users" style={{ flex: 1 }}>
                            <InputNumber placeholder="Price min / 10 users" size="large" style={{ width: '100%' }} />
                          </Form.Item>
                          <Form.Item name={['account', 'fixed_price']} label="Fixed price" style={{ flex: 1 }}>
                            <InputNumber placeholder="Fixed price" size="large" style={{ width: '100%' }} />
                          </Form.Item>
                        </div>
                        <Button
                          style={{ padding: '10px 50px' }}
                          type="primary"
                          size="large"
                          htmlType="submit"
                          loading={loadingUpdate}
                        >
                          Update pricing
                        </Button>
                      </Form>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </ContainerView>
  );
};

export default styled(SuperAdminAccountingSubscription)`
  .content {
    padding: 20px;
    padding-top: 0;
  }
`;
