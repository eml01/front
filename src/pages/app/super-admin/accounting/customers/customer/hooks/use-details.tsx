import AppContext from '@/pages/app/context';
import { IAccountingCustomerDetails } from '@/types/super-admin/accounting/index.model';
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
  const { customerId }: any = useParams();

  const [loadingDetails, setLoadingDetails] = useState(false);
  const [customerDetails, setCustomerDetails] = useState<IAccountingCustomerDetails | null>(null);

  useEffect(() => {
    getCustomerDetails();
  }, []);

  const getCustomerDetails = () => {
    if (!customerId) return;
    setLoadingDetails(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setCustomerDetails(data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingDetails(false);
      });
  };

  return {
    loadingDetails,
    customerDetails,
    setCustomerDetails,
    getCustomerDetails,
  };
};
