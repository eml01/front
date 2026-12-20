import AppContext from '@/pages/app/context';
import { IAccountingInvoice } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

export const useDetails = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const { invoiceId }: any = useParams();

  const [invoiceDetails, setInvoiceDetails] = useState<IAccountingInvoice>();
  const [loadingInvoiceDetails, setLoadingInvoiceDetails] = useState<boolean>(false);

  useEffect(() => {
    getInvoiceDetails();
  }, [invoiceId]);

  const getInvoiceDetails = () => {
    setLoadingInvoiceDetails(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/partner-invoices/${invoiceId}`, {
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
