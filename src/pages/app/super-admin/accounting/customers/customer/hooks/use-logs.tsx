import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

export interface IAccountingLog {
  id: string;
  created_by: string;
  description: string;
  action: string | null;
  category: string | null;
  entity_type: string | null;
  entity_id: number | null;
  metadata: Record<string, any> | null;
  created_at: string;
}

export const useLogs = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);
  const { customerId }: any = useParams();

  const [loadingCustomerLogs, setLoadingCustomerLogs] = useState(false);
  const [customerLogs, setCustomerLogs] = useState<IAccountingLog[]>([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    getCustomerLogs(1);
  }, []);

  const getCustomerLogs = (page: number) => {
    if (!customerId) return;
    setLoadingCustomerLogs(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/customers/${customerId}/logs`, {
        params: {
          departmentId: activeDepartmentId,
          page,
        },
      })
      .then(({ data }) => {
        setCustomerLogs(data.logs);
        setTotalLogs(data.total || 0);
        setCurrentPage(page);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingCustomerLogs(false);
      });
  };

  return {
    loadingCustomerLogs,
    customerLogs,
    totalLogs,
    currentPage,
    onPageChange: getCustomerLogs,
  };
};
