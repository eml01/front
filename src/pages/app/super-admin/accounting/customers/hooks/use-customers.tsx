import AppContext from '@/pages/app/context';
import { IAccountingCustomer } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import axios from 'axios';
import moment from 'moment';
import { useContext, useEffect, useState } from 'react';

export const useCustomers = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [customers, setCustomers] = useState<IAccountingCustomer[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState<boolean>(false);

  useEffect(() => {
    setLoadingCustomers(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers`, {
        params: {
          departmentId: activeDepartmentId,
          start: moment().set({ year: 2018 }).startOf('year').format('YYYY-MM-DD'),
          end: moment().endOf('month').format('YYYY-MM-DD'),
          per_page: 5000,
        },
      })
      .then(({ data }) => {
        setCustomers(data.data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingCustomers(false);
      });
  }, [activeDepartmentId]);

  return {
    customers,
    loadingCustomers,
  };
};
