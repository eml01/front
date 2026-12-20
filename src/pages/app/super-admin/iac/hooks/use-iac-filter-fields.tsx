import AppContext from '@/pages/app/context';
import { handleError } from '@/utils';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { IIacFilterField } from '../types/iac-filter-field.types';

export const useIacFilterFields = () => {
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [iacFilterFields, setIacFilterFields] = useState<IIacFilterField>({});
  const [loadingIacFilterFields, setLoadingIacFilterFields] = useState<boolean>(false);

  useEffect(() => {
    getIacFilterFields();
  }, []);

  const getIacFilterFields = () => {
    setLoadingIacFilterFields(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/iac/filters/fields`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setIacFilterFields(data);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingIacFilterFields(false);
      });
  };

  return {
    loadingIacFilterFields,
    iacFilterFields,
  };
};
