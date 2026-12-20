import AppContext from '@/pages/app/context';
import { IAccountingQuoteItemOption } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const useQuoteItemOptions = () => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [quoteItemOptions, setQuoteItemOptions] = useState<IAccountingQuoteItemOption[]>([]);
  const [loadingQuoteItemOptions, setLoadingQuoteItemOptions] = useState<boolean>(false);

  useEffect(() => {
    getQuoteItemOptions();
  }, []);

  const getQuoteItemOptions = () => {
    setLoadingQuoteItemOptions(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes/items/options`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setQuoteItemOptions(data.options);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingQuoteItemOptions(false);
      });
  };

  return {
    quoteItemOptions,
    setQuoteItemOptions,
    loadingQuoteItemOptions,
    setLoadingQuoteItemOptions,
  };
};
