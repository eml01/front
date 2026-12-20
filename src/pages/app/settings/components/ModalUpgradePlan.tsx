import { useWindowSize } from '@/hooks/use-window-size';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { handleError } from '@/utils';
import { Button, message, Modal, Spin } from 'antd';
import Axios from 'axios';
import React, { useContext, useState } from 'react';
import Confetti from 'react-confetti';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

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

interface Props {
  visible: boolean;
  onClose: () => void;
  packs: Pack[];
  features: Feature[];
  currentPackId: number | null;
  loading?: boolean;
  onPlanChanged?: () => void;
  noticeMessage?: string;
}

const PACK_DESCRIPTIONS: Record<string, string> = {
  clockings: 'SETTINGS.BILLING.PLANS.DESC_CLOCKINGS',
  basic: 'SETTINGS.BILLING.PLANS.DESC_BASIC',
  standard: 'SETTINGS.BILLING.PLANS.DESC_STANDARD',
  pro: 'SETTINGS.BILLING.PLANS.DESC_PRO',
};

const POPULAR_PACK = 'standard';

const ModalUpgradePlan: React.FC<Props> = ({ visible, onClose, packs, features, currentPackId, loading, onPlanChanged, noticeMessage }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const [changingPlan, setChangingPlan] = useState(false);
  const [upgradeMessage, setUpgradeMessage] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [upgradedPackName, setUpgradedPackName] = useState('');
  const { windowSize } = useWindowSize();

  const packIds = packs.map((p) => p.id);
  const currentIndex = currentPackId != null ? packIds.indexOf(currentPackId) : -1;
  const colCount = packs.length;

  const getPackAction = (pack: Pack): 'upgrade' | 'downgrade' | null => {
    if (currentPackId === pack.id) return null;
    const packIndex = packIds.indexOf(pack.id);
    if (packIndex < 0 || currentIndex < 0) return null;
    return packIndex < currentIndex ? 'downgrade' : 'upgrade';
  };

  const packHasFeature = (pack: Pack, featureId: number) => pack.features.some((f) => f.id === featureId);

  const featuresByGroup = React.useMemo(() => {
    const map = new Map<string, Feature[]>();
    for (const f of features) {
      const g = f.group || '';
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(f);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] || 'zzz').localeCompare(b[0] || 'zzz'));
  }, [features]);

  const formatPrice = (price: number | null) => {
    if (price == null || price === 0) return null;
    return `${(price / 100).toFixed(0)}`;
  };

  const startUpgradeStream = async (pack: Pack) => {
    setChangingPlan(true);
    setUpgradeMessage('');

    const token = localStorage.getItem('accessToken') || sessionStorage.getItem('impersonateToken') || '';

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/v3/billing/upgrade-pack?departmentId=${activeDepartment?.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ packId: pack.id }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Stream failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        let eventType = '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            const raw = line.slice(6);
            try {
              const data = JSON.parse(raw);
              if (eventType === 'progress') {
                setUpgradeMessage(data.message || '');
              } else if (eventType === 'done') {
                setUpgradedPackName(data.pack || pack.name);
                setChangingPlan(false);
                setUpgradeMessage('');
                setShowSuccess(true);
                return;
              }
            } catch {}
          }
        }
      }
    } catch {
      setChangingPlan(false);
      setUpgradeMessage('');
      message.error(t('SETTINGS.BILLING.PLANS.CHANGE_ERROR'));
    }
  };

  const handleUpgrade = (pack: Pack) => {
    const modal = Modal.confirm({
      className: 'modal-success',
      closable: true,
      maskClosable: true,
      width: 480,
      title: t('SETTINGS.BILLING.PLANS.CONFIRM_UPGRADE_TITLE'),
      icon: null,
      content: (
        <p
          dangerouslySetInnerHTML={{
            __html: t('SETTINGS.BILLING.PLANS.CONFIRM_UPGRADE_TEXT', { pack: pack.name }),
          }}
        />
      ),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('SETTINGS.BILLING.PLANS.CONFIRM'),
      onOk: () => {
        modal.destroy();
        startUpgradeStream(pack);
      },
    });
  };

  const handleDowngrade = (pack: Pack) => {
    const modal = Modal.confirm({
      className: 'modal-danger',
      closable: true,
      maskClosable: true,
      width: 480,
      title: t('SETTINGS.BILLING.PLANS.CONFIRM_DOWNGRADE_TITLE'),
      icon: null,
      content: (
        <p
          dangerouslySetInnerHTML={{
            __html: t('SETTINGS.BILLING.PLANS.CONFIRM_DOWNGRADE_TEXT', { pack: pack.name }),
          }}
        />
      ),
      cancelText: t('GLOBAL.CANCEL'),
      okText: t('SETTINGS.BILLING.PLANS.CONFIRM'),
      onOk: () => {
        modal.destroy();
        startDowngradeStream(pack);
      },
    });
  };

  const startDowngradeStream = async (pack: Pack) => {
    setChangingPlan(true);
    setUpgradeMessage('');

    const token = localStorage.getItem('accessToken') || sessionStorage.getItem('impersonateToken') || '';

    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/v3/billing/downgrade-pack?departmentId=${activeDepartment?.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ packId: pack.id }),
      });

      if (!response.ok || !response.body) {
        throw new Error('Stream failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        let eventType = '';
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7).trim();
          } else if (line.startsWith('data: ')) {
            const raw = line.slice(6);
            try {
              const data = JSON.parse(raw);
              if (eventType === 'progress') {
                setUpgradeMessage(data.message || '');
              } else if (eventType === 'done') {
                setUpgradedPackName(data.pack || pack.name);
                setChangingPlan(false);
                setUpgradeMessage('');
                setShowSuccess(true);
                return;
              }
            } catch {}
          }
        }
      }
    } catch {
      setChangingPlan(false);
      setUpgradeMessage('');
      message.error(t('SETTINGS.BILLING.PLANS.CHANGE_ERROR'));
    }
  };

  return (
    <>
    <StyledModal visible={visible} onCancel={!changingPlan ? onClose : undefined} destroyOnClose centered width={1060} footer={null}>
      {changingPlan && (
        <UpgradeOverlay>
          <Spin size="large" />
          <UpgradeStatus>{upgradeMessage}</UpgradeStatus>
        </UpgradeOverlay>
      )}
      {loading ? (
        <LoadingWrapper>
          <Spin size="large" />
        </LoadingWrapper>
      ) : (
        <ModalBody>
            {noticeMessage && <NoticeBanner>{noticeMessage}</NoticeBanner>}
            <GridTable $colCount={colCount}>
              <thead>
                <tr>
                  <EmptyHeaderCell />
                  {packs.map((pack) => {
                    const isCurrent = currentPackId === pack.id;
                    const action = getPackAction(pack);
                    const priceNum = formatPrice(pack.price);
                    const isPopular = pack.name.toLowerCase() === POPULAR_PACK && !isCurrent;
                    const descKey = PACK_DESCRIPTIONS[pack.name.toLowerCase()];

                    return (
                      <PackCardCell key={pack.id} $isCurrent={isCurrent} $isPopular={isPopular}>
                        <CardInner $isCurrent={isCurrent} $isPopular={isPopular}>
                          {isCurrent && <CurrentRibbon>{t('SETTINGS.BILLING.PLANS.CURRENT')}</CurrentRibbon>}
                          {isPopular && <PopularRibbon>{t('SETTINGS.BILLING.PLANS.POPULAR')}</PopularRibbon>}
                          <CardName>{pack.name}</CardName>
                          {priceNum ? (
                            <CardPriceRow>
                              <CardCurrency>&euro;</CardCurrency>
                              <CardAmount>{priceNum}</CardAmount>
                              <CardPeriod>{t('SETTINGS.BILLING.PLANS.PER_MONTH')}</CardPeriod>
                            </CardPriceRow>
                          ) : (
                            <CardPriceRow>
                              <CardCustom>{t('SETTINGS.BILLING.PLANS.CONTACT_SALES')}</CardCustom>
                            </CardPriceRow>
                          )}
                          {descKey && <CardDescription>{t(descKey)}</CardDescription>}
                          <CardButtonArea>
                            {action === 'upgrade' && (
                              <UpgradeButton block type="primary" onClick={() => handleUpgrade(pack)}>
                                {t('SETTINGS.BILLING.PLANS.UPGRADE')}
                              </UpgradeButton>
                            )}
                            {action === 'downgrade' && (
                              <DowngradeButton block onClick={() => handleDowngrade(pack)}>
                                {t('SETTINGS.BILLING.PLANS.DOWNGRADE')}
                              </DowngradeButton>
                            )}
                            {isCurrent && (
                              <CurrentButton block disabled>
                                {t('SETTINGS.BILLING.PLANS.CURRENT')}
                              </CurrentButton>
                            )}
                          </CardButtonArea>
                        </CardInner>
                      </PackCardCell>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {featuresByGroup.map(([groupName, groupFeatures]) => (
                  <React.Fragment key={groupName || 'nogroup'}>
                    {groupName && (
                      <tr>
                        <GroupCell colSpan={1 + colCount}>{groupName}</GroupCell>
                      </tr>
                    )}
                    {groupFeatures.map((feature) => (
                      <tr key={feature.id}>
                        <FeatureCell>{feature.name}</FeatureCell>
                        {packs.map((pack) => (
                          <CheckCell key={pack.id}>
                            {packHasFeature(pack, feature.id) ? (
                              <Check>&#10003;</Check>
                            ) : (
                              <Cross>&#10005;</Cross>
                            )}
                          </CheckCell>
                        ))}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </GridTable>

            <FooterRow>
              <span style={{ color: colors.grey, fontSize: 13 }}>{t('SETTINGS.BILLING.PLANS.CUSTOM_NEEDS')}</span>
              <Button type="link" href="mailto:sales@shyfter.co" style={{ paddingLeft: 4, fontSize: 13 }}>
                {t('SETTINGS.BILLING.PLANS.CONTACT_SALES')}
              </Button>
            </FooterRow>
        </ModalBody>
      )}
    </StyledModal>
      {showSuccess && (
        <Confetti
          width={windowSize.innerWidth}
          height={windowSize.innerHeight}
          recycle={false}
          numberOfPieces={300}
          style={{ position: 'fixed', top: 0, left: 0, zIndex: 10000 }}
        />
      )}
      <Modal
        visible={showSuccess}
        centered
        footer={null}
        closable={false}
        width={460}
        zIndex={10001}
        bodyStyle={{ textAlign: 'center', padding: '40px 32px 32px' }}
      >
        <SuccessEmoji>🎉</SuccessEmoji>
        <SuccessTitle>{t('SETTINGS.BILLING.PLANS.UPGRADE_SUCCESS_TITLE')}</SuccessTitle>
        <SuccessText>
          {t('SETTINGS.BILLING.PLANS.UPGRADE_SUCCESS_TEXT', { pack: upgradedPackName })}
        </SuccessText>
        <Button
          type="primary"
          size="large"
          block
          style={{ borderRadius: 10, marginTop: 24, background: colors.green, borderColor: colors.green }}
          onClick={() => window.location.reload()}
        >
          {t('SETTINGS.BILLING.PLANS.UPGRADE_SUCCESS_BUTTON')}
        </Button>
      </Modal>
    </>
  );
};

export default ModalUpgradePlan;

const StyledModal = styled(Modal)`
  .ant-modal-body {
    padding: 0;
  }
  .ant-modal-content {
    border-radius: 16px;
    overflow: hidden;
  }
  .ant-modal-close-x {
    font-size: 18px;
  }
`;

const LoadingWrapper = styled.div`
  text-align: center;
  padding: 60px;
`;

const ModalBody = styled.div`
  max-height: 80vh;
  overflow-y: auto;
`;

const NoticeBanner = styled.div`
  margin: 0 0 20px;
  padding: 12px 16px;
  border-radius: 10px;
  background: ${colors.green}12;
  border: 1px solid ${colors.green}33;
  color: #1a1a2e;
  font-size: 13px;
  line-height: 1.5;
`;

const GridTable = styled.table<{ $colCount: number }>`
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;

  th, td {
    &:first-child {
      width: 200px;
    }
  }

  thead tr {
    vertical-align: top;
  }

  tbody tr {
    border-bottom: 1px solid #f0f0f0;
    &:last-child {
      border-bottom: none;
    }
    &:hover {
      background: #fafbfc;
    }
  }
  tbody td {
    padding: 11px 8px;
  }
`;

const EmptyHeaderCell = styled.th`
  padding: 24px 16px 24px 24px;
`;

const PackCardCell = styled.th<{ $isCurrent?: boolean; $isPopular?: boolean }>`
  padding: 24px 8px;
  vertical-align: top;
  height: 1px;
`;

const CardInner = styled.div<{ $isCurrent?: boolean; $isPopular?: boolean }>`
  position: relative;
  padding: 28px 14px 18px;
  text-align: center;
  border-radius: 12px;
  background: #fff;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  border: ${(p) =>
    p.$isCurrent
      ? `2px solid ${colors.green}`
      : p.$isPopular
        ? '2px solid #6c63ff'
        : '1px solid #e8ecf0'};
  box-shadow: ${(p) =>
    p.$isCurrent
      ? '0 4px 16px rgba(0, 166, 81, 0.12)'
      : p.$isPopular
        ? '0 4px 16px rgba(108, 99, 255, 0.12)'
        : '0 1px 4px rgba(0,0,0,0.04)'};
  transition: box-shadow 0.2s, transform 0.2s;

  &:hover {
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
    transform: translateY(-2px);
  }
`;

const CurrentRibbon = styled.div`
  position: absolute;
  top: -1px;
  left: 50%;
  transform: translateX(-50%);
  background: ${colors.green};
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 3px 14px;
  border-radius: 0 0 8px 8px;
`;

const PopularRibbon = styled.div`
  position: absolute;
  top: -1px;
  left: 50%;
  transform: translateX(-50%);
  background: #6c63ff;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 3px 14px;
  border-radius: 0 0 8px 8px;
`;

const CardName = styled.div`
  font-size: 17px;
  font-weight: 700;
  color: ${colors.blue};
  text-transform: capitalize;
  margin-top: 4px;
  margin-bottom: 8px;
`;

const CardPriceRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
  margin-bottom: 10px;
  min-height: 42px;
`;

const CardCurrency = styled.span`
  font-size: 18px;
  font-weight: 600;
  color: ${colors.blue};
`;

const CardAmount = styled.span`
  font-size: 36px;
  font-weight: 800;
  color: ${colors.blue};
  line-height: 1;
`;

const CardPeriod = styled.span`
  font-size: 13px;
  color: ${colors.grey};
  margin-left: 2px;
`;

const CardCustom = styled.span`
  font-size: 13px;
  font-weight: 500;
  color: ${colors.grey};
`;

const CardDescription = styled.div`
  font-size: 12px;
  color: ${colors.grey};
  line-height: 1.5;
  min-height: 36px;
  margin-bottom: 16px;
  padding: 0 2px;
`;

const CardButtonArea = styled.div`
  min-height: 36px;
  width: 100%;
  margin-top: auto;
`;

const UpgradeButton = styled(Button)`
  border-radius: 8px !important;
  font-weight: 600 !important;
  height: 36px !important;
  background: ${colors.green} !important;
  border-color: ${colors.green} !important;
  &:hover {
    background: #00b85a !important;
    border-color: #00b85a !important;
  }
`;

const DowngradeButton = styled(Button)`
  border-radius: 8px !important;
  font-weight: 600 !important;
  height: 36px !important;
  color: ${colors.red} !important;
  border-color: ${colors.red} !important;
  &:hover {
    color: #fff !important;
    background: ${colors.red} !important;
    border-color: ${colors.red} !important;
  }
`;

const CurrentButton = styled(Button)`
  border-radius: 8px !important;
  font-weight: 600 !important;
  height: 36px !important;
  background: ${colors.greenExtraLight} !important;
  border-color: ${colors.greenLight} !important;
  color: ${colors.green} !important;
`;

const GroupCell = styled.td`
  font-weight: 700;
  font-size: 13px;
  color: ${colors.blue};
  text-transform: capitalize;
  padding: 14px 8px 8px 24px !important;
  background: #f9fafb;
`;

const FeatureCell = styled.td`
  font-size: 13px;
  color: ${colors.blue};
  padding-left: 24px !important;
`;

const CheckCell = styled.td`
  text-align: center;
`;

const Check = styled.span`
  color: ${colors.green};
  font-weight: 600;
  font-size: 15px;
`;

const Cross = styled.span`
  color: #d0d5dd;
  font-size: 14px;
`;

const FooterRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px 24px 24px;
  border-top: 1px solid ${colors.greyLight};
`;

const UpgradeOverlay = styled.div`
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.92);
  border-radius: 16px;
  gap: 16px;
`;

const UpgradeStatus = styled.div`
  font-size: 16px;
  font-weight: 600;
  color: ${colors.blue};
  text-align: center;
  min-height: 24px;
`;

const SuccessEmoji = styled.div`
  font-size: 48px;
  margin-bottom: 12px;
`;

const SuccessTitle = styled.div`
  font-size: 22px;
  font-weight: 700;
  color: ${colors.blue};
  margin-bottom: 8px;
`;

const SuccessText = styled.div`
  font-size: 14px;
  color: ${colors.grey};
  line-height: 1.5;
`;
