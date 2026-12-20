import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingCustomer } from '@/types/super-admin/accounting/index.model';
import { formatPrice } from '@/utils';
import { Button, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Amex from '../customer/components/amex';
import Bank from '../customer/components/bank';
import Mastercard from '../customer/components/mastercard';
import Sepa from '../customer/components/sepa';
import Visa from '../customer/components/visa';
import { GetCustomersParams, getCustomers } from '../api';

export const useCustomersList = (params: GetCustomersParams) => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();

  const [columns, setColumns] = useState<ColumnsType<IAccountingCustomer>>([]);

  const { data, isLoading: loading } = useQuery({
    queryKey: ['accounting-customers', activeDepartmentId, params],
    queryFn: () => getCustomers(params),
  });

  useEffect(() => {
    setColumns([
      {
        key: 'email',
        dataIndex: 'email',
        title: 'Email',
        className: 'hidden',
      },
      {
        key: 'id',
        dataIndex: 'id',
        title: 'Customer ID',
        width: 150,
      },
      {
        key: 'account',
        dataIndex: 'account',
        title: 'Account',
        render: (_: string, customer: IAccountingCustomer) => {
          return (
            <Tooltip
              overlay={
                <span>{customer.linked_department ? customer.linked_department.company : customer.company}</span>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '150px',
                    display: 'inline-block',
                  }}
                >
                  {customer.linked_department ? customer.linked_department.company : customer.company}
                </span>
                <span style={{ fontSize: 10, color: colors.grey }}>
                  {moment(customer.created_at).format('L HH:mm:ss')}
                </span>
              </div>
            </Tooltip>
          );
        },
      },
      {
        key: 'vat',
        dataIndex: 'vat',
        title: 'VAT',
        width: 200,
        render: (_: string, customer: IAccountingCustomer) => {
          const country = customer.linked_department ? customer.linked_department.country : customer.country;
          const vat = customer.linked_department ? customer.linked_department.vat : customer.vat;
          if (customer.vat_validated) {
            return `✅ ${country}${vat}`;
          }
          return `❌ ${country}${vat}`;
        },
      },
      {
        key: 'subscription_id',
        dataIndex: 'subscription_id',
        title: 'Subscription',
        render: (_: string, customer: IAccountingCustomer) => {
          if (!customer.subscription_id) return;
          return (
            <Button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                history.push(`/app/super-admin/accounting/subscriptions/${customer.subscription_id}`);
              }}
              type="ghost"
              style={{
                textTransform: 'uppercase',
                backgroundColor: customer.subscription_period == 'month' ? 'beige' : 'lightblue',
              }}
            >
              {customer.subscription_period}
            </Button>
          );
        },
      },
      {
        key: 'payment_methods',
        dataIndex: 'payment_methods',
        title: 'Payment method',
        align: 'center',
        render: (_: string, customer: IAccountingCustomer) => {
          let pm = null;
          if (customer.payment_methods.length == 0) return '';
          if (customer.payment_methods.length == 1) {
            pm = customer.payment_methods[0];
          }
          if (customer.payment_methods.length > 1) {
            pm = customer.payment_methods.find((pm) => pm.default);
            if (!pm) {
              pm = customer.payment_methods[0];
            }
          }

          if (!pm) return <Bank />;

          if (pm.method_type == 'sepa_debit') {
            return (
              <div style={{ transform: 'scale(0.8)' }}>
                <Sepa />
              </div>
            );
          } else if (pm.card_brand == 'visa') {
            return (
              <div style={{ transform: 'scale(0.8)' }}>
                <Visa />
              </div>
            );
          } else if (pm.card_brand == 'amex') {
            return (
              <div style={{ transform: 'scale(0.8)' }}>
                <Amex />
              </div>
            );
          } else if (pm.card_brand == 'mastercard') {
            return (
              <div style={{ transform: 'scale(0.8)' }}>
                <Mastercard />
              </div>
            );
          }
        },
      },
      {
        key: 'last_run_date',
        dataIndex: 'last_run_date',
        title: 'Last run',
        sorter: true,
        render: (_: string, customer: IAccountingCustomer) => {
          if (!customer.last_run_date) return;
          return moment(customer.last_run_date).format('L HH:mm:ss');
        },
      },
      {
        key: 'next_run_date',
        dataIndex: 'next_run_date',
        title: 'Next run',
        sorter: true,
        render: (_: string, customer: IAccountingCustomer) => {
          if (!customer.next_run_date) return;
          return moment(customer.next_run_date).format('L HH:mm:ss');
        },
      },
      {
        key: 'total_invoiced',
        dataIndex: 'total_invoiced',
        title: 'Total invoiced',
        sorter: true,
        render: (text: string) => {
          return formatPrice(Number(text) / 100);
        },
      },
      {
        key: 'total_unpaid',
        dataIndex: 'total_unpaid',
        title: 'Total unpaid',
        sorter: true,
        render: (text: string) => {
          if (text == '0') return;
          return <span style={{ color: colors.red, fontWeight: 'bold' }}>-{formatPrice(Number(text) / 100)}</span>;
        },
      },
      {
        key: 'links',
        title: 'Links',
        align: 'right',
        render: (_: string, customer: IAccountingCustomer) => {
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'flex-end' }}>
              {customer.account_id && customer.department_id && (
                <Button
                  href={`${process.env.REACT_APP_APP_URL}/app/super-admin/accounts/${customer.account_id}/${customer.department_id}`}
                  target="_blank"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  style={{ paddingBottom: 0 }}
                  type="ghost"
                >
                  <i className="icon-shyfter" style={{ color: colors.green }} />
                </Button>
              )}
              {customer.stripe_customer_id && (
                <Button
                  href={`https://dashboard.stripe.com/customers/${customer.stripe_customer_id}`}
                  target="_blank"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  style={{ paddingBottom: 0 }}
                  type="ghost"
                >
                  <i className="icon-stripe" style={{ color: colors.purple }} />
                </Button>
              )}
              {customer.chartmogul_id && (
                <Button
                  href={`https://chartmogul.com/customers/${customer.chartmogul_id}`}
                  target="_blank"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  type="ghost"
                  style={{ paddingBottom: 0 }}
                >
                  <i className="icon-chartmogul" style={{ color: colors.blue }} />
                </Button>
              )}
              {customer.hubspot_customer_id && (
                <Button
                  href={`https://app.hubspot.com/contacts/7504535/record/0-2/${customer.hubspot_customer_id}`}
                  target="_blank"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  type="ghost"
                  style={{ paddingBottom: 0 }}
                >
                  <i className="icon-hubspot" style={{ color: colors.red }} />
                </Button>
              )}
            </div>
          );
        },
      },
    ]);
  }, []);

  return {
    loading,
    columns,
    customers: data?.data || [],
    meta: data?.meta,
  };
};
