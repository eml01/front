import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { IIacFilter } from '../types/iac-filter.types';

export const useIacFilters = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [iacFilters, setIacFilters] = useState<IIacFilter[]>([]);
  const [loadingIacFilters, setLoadingIacFilters] = useState<boolean>(false);

  useEffect(() => {
    getIacFilters();
  }, []);

  const getIacFilters = () => {
    setLoadingIacFilters(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/iac/filters`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setIacFilters(data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingIacFilters(false);
      });
  };

  return {
    loadingIacFilters,
    iacFilters,
    getIacFilters,
  };
};
