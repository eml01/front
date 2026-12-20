import AppContext from '@/pages/app/context';
import { IAccountingCustomerEvent } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';

export const useEvents = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { customerId }: any = useParams();

  const [columns, setColumns] = useState<ColumnsType<IAccountingCustomerEvent>>([]);

  const [loadingCustomerEvents, setLoadingCustomerEvents] = useState(false);
  const [customerEvents, setCustomerEvents] = useState<IAccountingCustomerEvent[]>([]);

  useEffect(() => {
    setColumns([
      {
        key: 'id',
        dataIndex: 'id',
        title: 'ID',
      },
      {
        key: 'stripe_event_id',
        dataIndex: 'stripe_event_id',
        title: 'Event ID',
        render: (id: string) => {
          return (
            <a
              href={`https://dashboard.stripe.com/${process.env.NODE_ENV == 'production' ? '' : 'test/'}events/${id}`}
              target="_blank"
              style={{ textDecoration: 'underline' }}
            >
              {id}
            </a>
          );
        },
      },
      {
        key: 'stripe_event_name',
        dataIndex: 'stripe_event_name',
        title: 'Event name',
      },
      {
        key: 'reason',
        dataIndex: 'reason',
        title: 'Message',
      },
      {
        key: 'created_at',
        dataIndex: 'created_at',
        title: 'Created at',
        render: (text: string) => {
          return moment(text).format('L HH:mm:ss');
        },
      },
    ]);
  }, []);

  useEffect(() => {
    getCustomerEvents();
  }, []);

  const getCustomerEvents = () => {
    if (!customerId) return;
    setLoadingCustomerEvents(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerId}/events`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setCustomerEvents(data.events);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingCustomerEvents(false);
      });
  };

  return {
    columns,
    loadingCustomerEvents,
    customerEvents,
  };
};
