import AppContext from '@/pages/app/context';
import { IAccountingInvoiceEvent } from '@/types/super-admin/accounting/index.model';
import { ColumnsType } from 'antd/es/table/interface';
import moment from 'moment';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const useEvents = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [columns, setColumns] = useState<ColumnsType<IAccountingInvoiceEvent>>([]);

  useEffect(() => {
    setColumns([
      {
        key: 'id',
        dataIndex: 'id',
        title: 'ID',
        width: 150,
      },
      {
        key: 'stripe_event_id',
        dataIndex: 'stripe_event_id',
        title: 'Event ID',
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

  return {
    columns,
  };
};
