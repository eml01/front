import AppContext from '@/pages/app/context';
import { IAccountingQuote } from '@/types/super-admin/accounting/index.model';
import { handleError } from '@/utils';
import axios from 'axios';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export const useQuote = (quoteId: string) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [quote, setQuote] = useState<IAccountingQuote | null>(null);
  const [loadingQuote, setLoadingQuote] = useState<boolean>(false);

  useEffect(() => {
    getQuote();
  }, []);

  const getQuote = () => {
    setLoadingQuote(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/quotes/${quoteId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setQuote(data.quote);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingQuote(false);
      });
  };

  return {
    loadingQuote,
    quote,
  };
};
