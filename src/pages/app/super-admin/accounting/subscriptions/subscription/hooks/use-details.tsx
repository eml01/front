import AppContext from '@/pages/app/context';
import { IAccountingSubscription } from '@/types/super-admin/accounting/index.model';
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

  const { subscriptionId }: any = useParams();

  const [subscriptionDetails, setSubscriptionDetails] = useState<IAccountingSubscription>();
  const [loadingSubscriptionDetails, setLoadingSubscriptionDetails] = useState<boolean>(false);

  useEffect(() => {
    getSubscriptionDetails();
  }, [subscriptionId]);

  const getSubscriptionDetails = () => {
    setLoadingSubscriptionDetails(true);
    axios
      .get(`${process.env.REACT_APP_API_URL}/v3/super-admin/accounting/subscriptions/${subscriptionId}`, {
        params: {
          departmentId: activeDepartmentId,
        },
      })
      .then(({ data }) => {
        setSubscriptionDetails(data.subscription);
      })
      .catch((error) => {
        handleError(error);
      })
      .finally(() => {
        setLoadingSubscriptionDetails(false);
      });
  };

  return {
    loadingSubscriptionDetails,
    subscriptionDetails,
    getSubscriptionDetails
  };
};
