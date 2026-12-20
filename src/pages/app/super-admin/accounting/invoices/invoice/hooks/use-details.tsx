import AppContext from '@/pages/app/context';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';

export const useDetails = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const { invoiceId }: any = useParams();
  const params = new URLSearchParams(window.location.search);
  const external = params.get('external');

  const [invoiceDetails, setInvoiceDetails] = useState<IAccountingInvoice>();
  const [loadingInvoiceDetails, setLoadingInvoiceDetails] = useState<boolean>(false);

  useEffect(() => {
    getInvoiceDetails();
  }, [invoiceId, external]);

  const getInvoiceDetails = () => {
    setLoadingInvoiceDetails(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/invoices${external == 'true' ? '/external' : ''}/${invoiceId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setInvoiceDetails(data.invoice);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingInvoiceDetails(false);
      });
  };

  return {
    loadingInvoiceDetails,
    invoiceDetails,
    setInvoiceDetails,
    getInvoiceDetails,
  };
};
