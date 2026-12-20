import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button, message, Spin, Typography } from 'antd';
import Axios from 'axios';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const { Title, Text } = Typography;

const SALES_EMAIL = 'sales@shyfter.co';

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

const BillingPlans: React.FC = () => {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [data, setData] = useState<BillingPlansData | null>(null);
  const [loading, setLoading] = useState(true);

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

  const currentPackId = data?.currentPricing?.currentPackId ?? null;
  const currentPackName = data?.currentPricing?.currentPackName ?? null;
  const onNewPricing = data?.currentPricing?.onNewPricing ?? false;

  const packs = data?.packs ?? [];
  const packIds = packs.map((p) => p.id);
  const currentIndex = currentPackId != null ? packIds.indexOf(currentPackId) : -1;
  const allFeatures = data?.features ?? [];

  const getPackAction = (pack: Pack) => {
    if (currentPackId === pack.id) return null;
    if (!onNewPricing) return null;
    const packIndex = packIds.indexOf(pack.id);
    if (packIndex < 0) return null;
    if (packIndex < currentIndex) return 'downgrade';
    if (packIndex > currentIndex) return 'upgrade';
    return null;
  };

  const packHasFeature = (pack: Pack, featureId: number) => pack.features.some((f) => f.id === featureId);

  const featuresByGroup = React.useMemo(() => {
    const map = new Map<string, Feature[]>();
    for (const f of allFeatures) {
      const g = f.group || '';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(f);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] || 'zzz').localeCompare(b[0] || 'zzz'));
  }, [allFeatures]);

  if (loading) {
    return (
      <PlansWrap>
        <Spin size="large" />
      </PlansWrap>
    );
  }

  return (
    <PlansWrap className="billing-plans">
      <Title level={2}>{t('SETTINGS.MENU.BILLING.PLANS')}</Title>

      {!onNewPricing && currentPackName == null && (
        <CurrentPlanBanner $muted>
          <Text>{t('SETTINGS.BILLING.PLANS.LEGACY_PRICING')}</Text>
          <Button size="small" href={`mailto:${SALES_EMAIL}`}>
            {t('SETTINGS.BILLING.PLANS.CONTACT_SALES')}
          </Button>
        </CurrentPlanBanner>
      )}

      <SectionTitle level={4}>{t('SETTINGS.BILLING.PLANS.PACKS')}</SectionTitle>

      <ComparisonTable>
        <thead>
          <tr>
            <FeatureColHeader />
            {packs.map((pack) => (
              <PackColHeader key={pack.id} $isCurrent={currentPackId === pack.id}>
                <PackHeader>
                  <PackName>{pack.name}</PackName>
                  {currentPackId === pack.id && <CurrentBadge>{t('SETTINGS.BILLING.PLANS.CURRENT')}</CurrentBadge>}
                </PackHeader>
                {pack.price != null && pack.price !== 0 && pack.priceFormatted != null && (
                  <PackPrice>{pack.priceFormatted}</PackPrice>
                )}
                {getPackAction(pack) === 'downgrade' && (
                  <Button
                    type="primary"
                    danger
                    block
                    onClick={() => message.info(t('SETTINGS.BILLING.PLANS.CONTACT_FOR_CHANGE'))}
                  >
                    {t('SETTINGS.BILLING.PLANS.DOWNGRADE')}
                  </Button>
                )}
                {getPackAction(pack) === 'upgrade' && (
                  <Button
                    type="primary"
                    block
                    onClick={() => message.info(t('SETTINGS.BILLING.PLANS.CONTACT_FOR_CHANGE'))}
                  >
                    {t('SETTINGS.BILLING.PLANS.UPGRADE')}
                  </Button>
                )}
              </PackColHeader>
            ))}
          </tr>
        </thead>
        <tbody>
          {featuresByGroup.map(([groupName, groupFeatures]) => (
            <React.Fragment key={groupName || 'nogroup'}>
              {groupName ? (
                <tr>
                  <GroupCell colSpan={1 + packs.length}>{groupName}</GroupCell>
                </tr>
              ) : null}
              {groupFeatures.map((feature) => (
                <tr key={feature.id}>
                  <FeatureCell>{feature.name}</FeatureCell>
                  {packs.map((pack) => (
                    <PackCell key={pack.id} $included={packHasFeature(pack, feature.id)}>
                      {packHasFeature(pack, feature.id) ? (
                        <CheckIcon aria-hidden>✓</CheckIcon>
                      ) : (
                        <CrossIcon aria-hidden>✕</CrossIcon>
                      )}
                    </PackCell>
                  ))}
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </ComparisonTable>

      <ContactRow>
        <Text type="secondary">{t('SETTINGS.BILLING.PLANS.CUSTOM_NEEDS')}</Text>
        <Button type="link" href={`mailto:${SALES_EMAIL}`} style={{ paddingLeft: 4 }}>
          {t('SETTINGS.BILLING.PLANS.CONTACT_SALES')}
        </Button>
      </ContactRow>
    </PlansWrap>
  );
};

export default BillingPlans;

const PlansWrap = styled.div`
  max-width: 1200px;
  padding-bottom: 24px;
`;

const CurrentPlanBanner = styled.div<{ $muted?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 18px;
  margin-bottom: 24px;
  border-radius: 8px;
  background: ${(p) => (p.$muted ? colors.greyLight : colors.greenExtraLight)};
  border: 1px solid ${(p) => (p.$muted ? colors.blueLight : colors.greenLight)};
`;

const SectionTitle = styled(Title)`
  margin-top: 28px !important;
  margin-bottom: 16px !important;
  font-weight: 500 !important;
  color: ${colors.blue} !important;
`;

const ComparisonTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  border: 1px solid ${colors.blueLight};
  border-radius: 8px;
  overflow: hidden;
  background: #fff;

  thead tr {
    background: #fafafa;
    border-bottom: 1px solid ${colors.blueLight};
  }
  th {
    padding: 16px 12px;
    text-align: left;
    font-weight: 500;
    vertical-align: top;
  }
  tbody tr {
    border-bottom: 1px solid ${colors.greyLight};
    &:last-child {
      border-bottom: none;
    }
  }
  td {
    padding: 10px 12px;
    vertical-align: middle;
  }
`;

const FeatureColHeader = styled.th`
  min-width: 220px;
  font-weight: 600;
  color: ${colors.blue};
`;

const packBorder = '1px solid #e0e0e0';

const PackColHeader = styled.th<{ $isCurrent?: boolean }>`
  min-width: 140px;
  padding: 20px 18px !important;
  border-left: ${packBorder};
  background: ${(p) => (p.$isCurrent ? colors.greenExtraLight : '#fafafa')} !important;
  border-left-color: ${(p) => (p.$isCurrent ? colors.green : '#e0e0e0')};
`;

const PackHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
`;

const PackName = styled.span`
  font-weight: 600;
  font-size: 15px;
  color: ${colors.blue};
`;

const CurrentBadge = styled.span`
  font-size: 11px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  background: ${colors.green};
  color: #fff;
`;

const PackPrice = styled.div`
  font-weight: 600;
  font-size: 14px;
  color: ${colors.blue};
  margin-bottom: 10px;
`;

const GroupCell = styled.td`
  font-weight: 600;
  font-size: 13px;
  color: ${colors.blue};
  background: #f5f5f5;
  padding: 10px 12px;
`;

const FeatureCell = styled.td`
  font-size: 13px;
  color: ${colors.blue};
`;

const PackCell = styled.td<{ $included?: boolean }>`
  padding: 12px 18px !important;
  border-left: ${packBorder};
  text-align: center;
  background: ${(p) => (p.$included ? '#fafafa' : 'transparent')};
`;

const CheckIcon = styled.span`
  color: ${colors.green};
  font-weight: bold;
  font-size: 16px;
`;

const CrossIcon = styled.span`
  color: ${colors.grey};
  font-size: 16px;
`;

const ContactRow = styled.div`
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid ${colors.greyLight};
`;
