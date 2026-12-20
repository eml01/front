import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IAccountingPayment } from '@/types/super-admin/accounting/index.model';
import { formatPrice, getContrast } from '@/utils';
import { ColumnsType } from 'antd/es/table/interface';
import moment from 'moment';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const usePayments = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [columns, setColumns] = useState<ColumnsType<IAccountingPayment>>([]);

  useEffect(() => {
    setColumns([
      {
        key: 'id',
        dataIndex: 'id',
        title: 'ID',
        width: 150,
      },
      {
        key: 'type',
        dataIndex: 'type',
        title: 'Type',
      },
      {
        key: 'status',
        dataIndex: 'status',
        title: 'Status',
        render: (_: string, payment: IAccountingPayment) => {
          let background = colors.green;
          switch (payment.status) {
            case 'failure':
              background = colors.redDark;
              break;
            case 'voided':
              background = colors.lightBlack;
              break;
            case 'in_progress':
              background = colors.orange;
              break;
            case 'needs_attention':
              background = colors.blueLight;
              break;
            case 'timeout':
              background = colors.purple;
              break;
          }
          return (
            <span
              className="badge-uppercase"
              style={{
                backgroundColor: background,
                color: getContrast(background),
              }}
            >
              {payment.status}
            </span>
          );
        },
      },
      {
        key: 'payment_method',
        dataIndex: 'payment_method',
        title: 'Payment method',
      },
      {
        key: 'amount',
        dataIndex: 'amount',
        title: 'Amount',
        render: (text: string) => {
          return formatPrice(Number(text) / 100);
        },
      },
      {
        key: 'date',
        dataIndex: 'date',
        title: 'Date',
        sorter: (a: IAccountingPayment, b: IAccountingPayment) => moment(a.date).unix() - moment(b.date).unix(),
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
