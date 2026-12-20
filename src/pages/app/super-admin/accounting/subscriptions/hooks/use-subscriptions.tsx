import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingSubscription, IAccountingSubscriptionFilters } from '@/types/super-admin/accounting/index.model';
import { getContrast, handleError } from '@/utils';
import { Button, Tooltip } from 'antd';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment, { Moment } from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';

export const useSubscriptions = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const history = useHistory();

  const [dates, setDates] = useState<[Moment, Moment]>([
    moment().subtract(3, 'month').startOf('month'),
    moment().endOf('month'),
  ]);
  const [filters, setFilters] = useState<IAccountingSubscriptionFilters>({
    search: '',
    statuses: [],
    types: [],
  });

  const [subscriptions, setSubscriptions] = useState<IAccountingSubscription[]>([]);
  const [columns, setColumns] = useState<ColumnsType<IAccountingSubscription>>([]);
  const [loadingSubscriptions, setLoadingSubscriptions] = useState<boolean>(false);

  useEffect(() => {
    setColumns([
      {
        key: 'id',
        dataIndex: 'id',
        title: 'ID',
        width: 100,
      },
      {
        key: 'account',
        dataIndex: 'account',
        title: 'Customer',
        render: (_: string, subscription: IAccountingSubscription) => {
          if (!subscription.company) return;
          return (
            <Tooltip
              overlay={
                <span>
                  {subscription.company} ({subscription.customer_id})
                </span>
              }
            >
              <Button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  history.push(`/app/super-admin/accounting/customers/${subscription.customer_id}`);
                }}
                type="ghost"
              >
                {subscription.company}
              </Button>
            </Tooltip>
          );
        },
        ellipsis: true,
        width: 250,
      },
      {
        key: 'status',
        dataIndex: 'status',
        title: 'Status',
        render: (_: string, subscription: IAccountingSubscription) => {
          let background = colors.green;
          switch (subscription.status) {
            case 'cancelled':
              background = colors.redDark;
              break;
            case 'paused':
              background = colors.lightBlack;
              break;
            case 'pending':
              background = colors.orange;
              break;
          }
          return (
            <span className="badge-uppercase" style={{ backgroundColor: background, color: getContrast(background) }}>
              {subscription.status}
            </span>
          );
        },
      },
      {
        key: 'last_invoice_date',
        dataIndex: 'last_invoice_date',
        title: 'Last invoice',
        render: (text: string, subscription: IAccountingSubscription) => {
          if (!subscription.last_invoice_date) return;
          return moment(text).format('L HH:mm:ss');
        },
      },
      {
        key: 'last_run_date',
        dataIndex: 'last_run_date',
        title: 'Last run',
        render: (text: string, subscription: IAccountingSubscription) => {
          if (!subscription.last_run_date) return;
          return moment(text).format('L HH:mm:ss');
        },
      },
      {
        key: 'next_run_date',
        dataIndex: 'next_run_date',
        title: 'Next run',
        render: (text: string, subscription: IAccountingSubscription) => {
          if (!subscription.next_run_date) return;
          return moment(text).format('L HH:mm:ss');
        },
      },
      {
        key: 'billing_period_unit',
        dataIndex: 'billing_period_unit',
        title: 'Type',
        render: (_: string, subscription: IAccountingSubscription) => {
          let background = colors.blueLightPastel;
          switch (subscription.billing_period_unit) {
            case 'year':
              background = colors.blue;
              break;
          }
          return (
            <span className="badge-uppercase" style={{ backgroundColor: background, color: getContrast(background) }}>
              {subscription.billing_period_unit}
            </span>
          );
        },
      },
      {
        key: 'billing_no_usage',
        dataIndex: 'billing_no_usage',
        title: 'No usage',
        align: 'center',
        render: (_: string, subscription: IAccountingSubscription) => {
          if (subscription.billing_no_usage) {
            return '✅';
          }
          return '❌';
        },
      },
      {
        key: 'activated_at',
        dataIndex: 'activated_at',
        title: 'Active since',
        render: (text: string) => {
          return moment(text).format('L HH:mm:ss');
        },
      },
    ]);
  }, []);

  useEffect(() => {
    getSubscriptions();
  }, [dates]);

  const getSubscriptions = () => {
    setLoadingSubscriptions(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/subscriptions`, {
        params: {
          departmentId: activeDepartmentId,
          start: dates[0] ? dates[0].format('YYYY-MM-DD') : undefined,
          end: dates[1] ? dates[1].format('YYYY-MM-DD') : undefined,
        },
      })
      .then(({ data }) => {
        setSubscriptions(data.subscriptions);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingSubscriptions(false);
      });
  };

  return {
    loadingSubscriptions,
    columns,
    subscriptions,
    filters,
    setFilters,
    dates,
    setDates,
  };
};
