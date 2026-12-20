import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button } from 'antd';
import Axios from 'axios';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import ModalUpgradePlan from './ModalUpgradePlan';

interface PackFeature {
  id: number;
  name: string;
  price: number;
  priceFormatted: string;
  priceType: string;
  group: string;
}

interface Pack {
  id: number;
  name: string;
  price: number | null;
  priceFormatted: string | null;
  features: PackFeature[];
}

interface Feature {
  id: number;
  name: string;
  price: number;
  priceFormatted: string;
  priceType: string;
  group: string;
}

interface CurrentPricing {
  onNewPricing: boolean;
  currentPackId: number | null;
  currentPackName: string | null;
}

interface BillingPlansData {
  packs: Pack[];
  features: Feature[];
  currentPricing: CurrentPricing;
}

const CurrentPlanBox: React.FC = () => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [data, setData] = useState<BillingPlansData | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  const fetchPlans = useCallback(() => {
    if (!activeDepartment?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Axios.get<BillingPlansData>(`${process.env.REACT_APP_API_URL}/v3/billing/plans`, {
      params: { departmentId: activeDepartment.id },
    })
      .then(({ data: res }) => setData(res))
      .catch(handleError)
      .finally(() => setLoading(false));
  }, [activeDepartment?.id, i18n.language]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const onNewPricing = data?.currentPricing?.onNewPricing ?? false;
  const currentPackName = data?.currentPricing?.currentPackName ?? null;
  const currentPackId = data?.currentPricing?.currentPackId ?? null;

  if (loading || !onNewPricing || !currentPackName) {
    return null;
  }

  const canUpgrade = currentPackName !== 'pro' && currentPackName !== 'custom';
  const showManage = currentPackName === 'pro';

  return (
    <>
      <BoxWrapper>
        <PlanLabel>{t('SETTINGS.BILLING.PLANS.CURRENT_PLAN')}</PlanLabel>
        <PlanName>{currentPackName}</PlanName>
        {canUpgrade && (
          <>
            <PlanDescription>{t('SETTINGS.BILLING.PLANS.UPGRADE_DESCRIPTION')}</PlanDescription>
            <Button
              block
              type="primary"
              size="large"
              style={{ borderRadius: 10, fontSize: 12 }}
              onClick={() => setModalVisible(true)}
            >
              {t('SETTINGS.BILLING.PLANS.UPGRADE')}
            </Button>
          </>
        )}
        {showManage && (
          <Button
            block
            size="large"
            style={{ borderRadius: 10, fontSize: 12 }}
            onClick={() => setModalVisible(true)}
          >
            {t('SETTINGS.BILLING.PLANS.MANAGE')}
          </Button>
        )}
      </BoxWrapper>
      <ModalUpgradePlan
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        packs={data?.packs ?? []}
        features={data?.features ?? []}
        currentPackId={currentPackId}
        onPlanChanged={fetchPlans}
      />
    </>
  );
};

export default CurrentPlanBox;

const BoxWrapper = styled.div`
  flex-shrink: 0;
  background-color: #fff;
  border-radius: 10px;
  width: 288px;
  margin: 10px auto 0;
  padding: 15px;
  border: 1px solid #f2f2f2;
`;

const PlanLabel = styled.div`
  font-size: 11px;
  font-weight: 600;
  color: ${colors.grey};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 2px;
`;

const PlanName = styled.div`
  font-size: 16px;
  font-weight: 700;
  color: ${colors.blue};
  text-transform: capitalize;
  margin-bottom: 6px;
`;

const PlanDescription = styled.div`
  font-size: 12px;
  color: ${colors.grey};
  line-height: 1.4;
  margin-bottom: 12px;
`;
