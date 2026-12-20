import AppContext from '@/pages/app/context';
import { IAccountingCustomerEmail } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import { ColumnsType } from 'antd/es/table/interface';
import axios from 'axios';
import moment from 'moment';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';

export const useEmails = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId, users },
  } = useContext(AppContext);
  const { customerId }: any = useParams();

  const [columns, setColumns] = useState<ColumnsType<IAccountingCustomerEmail>>([]);

  const [loadingCustomerEmails, setLoadingCustomerEmails] = useState(false);
  const [customerEmails, setCustomerEmails] = useState<IAccountingCustomerEmail[]>([]);

  useEffect(() => {
    setColumns([
      {
        key: 'id',
        dataIndex: 'id',
        title: 'ID',
      },
      {
        key: 'sent_by',
        dataIndex: 'sent_by',
        title: 'Sent by',
      },
      {
        key: 'action',
        dataIndex: 'action',
        title: 'Description',
        render: (_: string, email: IAccountingCustomerEmail) => {
          return email.data.action;
        },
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
  }, [users]);

  useEffect(() => {
    getCustomerEmails();
  }, []);

  const getCustomerEmails = () => {
    if (!customerId) return;
    setLoadingCustomerEmails(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerId}/emails`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setCustomerEmails(data.emails);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingCustomerEmails(false);
      });
  };

  return {
    columns,
    loadingCustomerEmails,
    customerEmails,
  };
};
