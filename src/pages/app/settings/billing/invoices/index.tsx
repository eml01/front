import TableView from '@/layouts/TableView';
import { IInvoice } from '@/types/invoice.model';
import { message, Table } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useInvoicesTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

interface Props {
  className?: string;
}

const Invoices: React.FC<Props> = ({ className }) => {
  const { activeDepartment } = useAppState();
  const [invoices, setInvoices] = useState<IInvoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState<boolean>(false);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const { columns } = useInvoicesTable(loadingInvoices);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n]);

  useEffect(() => {
    setInvoices([]);
    setLoadingInvoices(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/billing/invoices`, {
      params: {
        departmentId: activeDepartment?.id,
      },
    })
      .then((response) => {
        setInvoices(response.data);
        setLoadingInvoices(false);
      })
      .catch((error) => {
        console.log(error);
        message.error(t('SETTINGS.BILLING.BILLS.MESSAGE_ERROR_LOADING'));
        setLoadingInvoices(false);
      });
  }, [activeDepartment?.id]);

  return (
    <React.Fragment>
      <h2>{t('SETTINGS.BILLING.INVOICES.TITLE')}</h2>
      <TableView>
        <Table
          className={className}
          loading={loadingInvoices}
          dataSource={invoices}
          columns={columns}
          rowKey="id"
          pagination={false}
        />
      </TableView>
    </React.Fragment>
  );
};

export default Invoices;
