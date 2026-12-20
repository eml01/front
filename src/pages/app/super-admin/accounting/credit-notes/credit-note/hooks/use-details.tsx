import AppContext from '@/pages/app/context';
import { IAccountingCreditNote } from '@/types/super-admin/accounting/index.model';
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

  const { creditNoteId }: any = useParams();

  const [creditNoteDetails, setCreditNoteDetails] = useState<IAccountingCreditNote>();
  const [loadingCreditNoteDetails, setLoadingCreditNoteDetails] = useState<boolean>(false);

  useEffect(() => {
    getCreditNoteDetails();
  }, [creditNoteId]);

  const getCreditNoteDetails = () => {
    setLoadingCreditNoteDetails(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/credit-notes/${creditNoteId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setCreditNoteDetails(data.credit_note);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingCreditNoteDetails(false);
      });
  };

  return {
    loadingCreditNoteDetails,
    creditNoteDetails,
    setCreditNoteDetails,
    getCreditNoteDetails,
  };
};
