import TableView from '@/layouts/TableView';
import { IInvoice } from '@/types/invoice.model';
import { message, Table } from 'antd';
import Axios from 'axios';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCreditNotesTable } from './hooks';
import { useAppState } from '@/hooks/use-app-state';

interface Props {
  className?: string;
}

const CreditNotes: React.FC<Props> = ({ className }) => {
  const { activeDepartment } = useAppState();
  const [creditNotes, setCreditNotes] = useState<IInvoice[]>([]);
  const [loadingCreditNotes, setLoadingCreditNotes] = useState<boolean>(false);
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const { columns } = useCreditNotesTable(loadingCreditNotes);

  useEffect(() => {
    moment.tz.setDefault('Atlantic/Reykjavik');
    moment.updateLocale(i18n.language, {
      week: {
        dow: 1,
      },
    });
  }, [i18n]);

  useEffect(() => {
    setCreditNotes([]);
    setLoadingCreditNotes(true);
    Axios.get(`${process.env.REACT_APP_API_URL}/v3/billing/creditnotes`, {
      params: {
        departmentId: activeDepartment?.id,
      },
    })
      .then((response) => {
        setCreditNotes(response.data);
        setLoadingCreditNotes(false);
      })
      .catch((error) => {
        console.log(error);
        message.error(t('SETTINGS.BILLING.CREDIT_NOTES.MESSAGE_ERROR_LOADING'));
        setLoadingCreditNotes(false);
      });
  }, [activeDepartment?.id]);

  return (
    <React.Fragment>
      <h2>{t('SETTINGS.BILLING.CREDIT_NOTES.TITLE')}</h2>
      <TableView>
        <Table
          className={className}
          loading={loadingCreditNotes}
          dataSource={creditNotes}
          columns={columns}
          rowKey="id"
          pagination={false}
        />
      </TableView>
    </React.Fragment>
  );
};

export default CreditNotes;
