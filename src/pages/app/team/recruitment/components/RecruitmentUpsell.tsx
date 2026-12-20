import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import { track } from '@/lib/posthog';
import ModalUpgradePlan from '@/pages/app/settings/components/ModalUpgradePlan';
import { BillingPlansData, fetchBillingPlans, requestRecruitmentUpgrade } from '@/pages/app/settings/integrations/api';
import rc from '@/pages/app/team/recruitment/styles/tokens';
import { handleError } from '@/utils';
import { Button } from 'antd';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

const BENEFITS = ['JOBS', 'PIPELINE', 'CANDIDATE', 'INTERVIEWS', 'SCORECARDS', 'AUTOMATIONS', 'HIRE'] as const;

type Props = {
  className?: string;
};

/**
 * What an account without the module sees under Team > Recruitment: what the
 * module does, and the way to get it, which depends on who is looking.
 *
 *   - an administrator on the new pricing upgrades to PRO in place, with the
 *     same plan picker as the integrations
 *   - an administrator on the old pricing has no self-service pack: the
 *     sales team is told on Slack (#upsells), and the mail to the sales
 *     manager stays as the way out if that call fails
 *   - anyone else is told to ask an administrator
 */
const RecruitmentUpsell: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation('recruitment');
  const { activeDepartment, activeDepartmentId, featuresContext } = useAppState();
  const [plans, setPlans] = useState<BillingPlansData | null>(null);
  const [plansVisible, setPlansVisible] = useState(false);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [contacting, setContacting] = useState(false);
  const [contacted, setContacted] = useState(false);

  const isAdmin = activeDepartment?.role === 'ADMIN';
  const newPricing = !!featuresContext?.newPricing;
  const salesEmail = featuresContext?.salesManagerEmail || 'sales@shyfter.co';

  const openPlans = () => {
    if (!activeDepartmentId) return;
    track('recruitment_upsell_clicked', { action: 'upgrade' });
    setLoadingPlans(true);
    fetchBillingPlans(activeDepartmentId)
      .then((data) => {
        setPlans(data);
        setPlansVisible(true);
      })
      .catch(handleError)
      .finally(() => setLoadingPlans(false));
  };

  const contactSales = () => {
    if (!activeDepartmentId) return;
    track('recruitment_upsell_clicked', { action: 'contact_sales' });
    setContacting(true);
    requestRecruitmentUpgrade(activeDepartmentId)
      .then(() => setContacted(true))
      .catch(() => {
        window.location.href = `mailto:${salesEmail}`;
      })
      .finally(() => setContacting(false));
  };

  return (
    <div className={className}>
      <div className="upsell-card">
        <div className="upsell-head">
          <span className="upsell-overline">{t('MENU_ENTRY')}</span>
          <span className="upsell-badge">
            <Icon icon={['fas', 'lock']} /> {t('UPSELL.BADGE')}
          </span>
        </div>
        <h1 className="upsell-title">{t('UPSELL.TITLE')}</h1>
        <p className="upsell-lead">{t('UPSELL.LEAD')}</p>

        <ul className="upsell-benefits">
          {BENEFITS.map((key) => (
            <li key={key}>
              <span className="benefit-check">
                <Icon icon={['fas', 'check']} />
              </span>
              <span>
                <strong>{t(`UPSELL.BENEFITS.${key}.TITLE`)}</strong> {t(`UPSELL.BENEFITS.${key}.BODY`)}
              </span>
            </li>
          ))}
        </ul>

        <div className="upsell-cta">
          <div className="cta-included">{t('UPSELL.INCLUDED')}</div>
          {isAdmin && newPricing && (
            <Button type="primary" size="large" loading={loadingPlans} onClick={openPlans}>
              {t('UPSELL.CTA_UPGRADE')}
            </Button>
          )}
          {isAdmin && !newPricing && !contacted && (
            <>
              <div className="cta-hint">{t('UPSELL.CONTACT_HINT')}</div>
              <Button type="primary" size="large" loading={contacting} onClick={contactSales}>
                {t('UPSELL.CTA_CONTACT')}
              </Button>
            </>
          )}
          {isAdmin && !newPricing && contacted && (
            <div className="cta-sent">
              <Icon icon={['fas', 'circle-check']} /> {t('UPSELL.CONTACT_SENT')}
            </div>
          )}
          {!isAdmin && <div className="cta-hint">{t('UPSELL.ASK_ADMIN')}</div>}
        </div>
      </div>

      <ModalUpgradePlan
        visible={plansVisible}
        onClose={() => setPlansVisible(false)}
        packs={plans?.packs ?? []}
        features={plans?.features ?? []}
        currentPackId={plans?.currentPricing?.currentPackId ?? null}
        noticeMessage={t('translation:SETTINGS.INTEGRATIONS.DETAIL.UPGRADE_NOTICE', { name: t('MENU_ENTRY') })}
      />
    </div>
  );
};

const RecruitmentUpsellStyled = styled(RecruitmentUpsell)`
  display: flex;
  justify-content: center;
  min-height: calc(100vh - 50px - var(--v4-banner, 0px));
  padding: 48px 16px;
  background: ${rc.canvas};

  .upsell-card {
    width: 100%;
    max-width: 920px;
    height: fit-content;
    padding: 32px;
    background: ${rc.surface};
    border: 1px solid ${rc.line};
    border-radius: ${rc.radiusLg}px;
  }

  .upsell-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }

  .upsell-overline {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${rc.textMuted};
  }

  .upsell-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 10px;
    border-radius: ${rc.radiusPill}px;
    background: ${rc.teal};
    color: #fff;
    font-size: 12px;
    font-weight: 600;
  }

  .upsell-title {
    margin: 0 0 8px;
    font-size: 24px;
    font-weight: 700;
    color: ${rc.text};
  }

  .upsell-lead {
    margin: 0 0 24px;
    font-size: 15px;
    line-height: 1.6;
    color: ${rc.textBody};
  }

  /* Two columns: the card stays short enough to show the button without scrolling. */
  .upsell-benefits {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 32px;
    margin: 0 0 24px;
    padding: 0;
    list-style: none;

    li {
      display: flex;
      gap: 12px;
      padding: 8px 0;
      font-size: 14px;
      line-height: 1.5;
      color: ${rc.textBody};
    }

    strong {
      color: ${rc.text};
    }
  }

  .benefit-check {
    flex: 0 0 22px;
    height: 22px;
    border-radius: ${rc.radiusPill}px;
    background: ${rc.tint};
    color: ${rc.teal};
    font-size: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .upsell-cta {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
    padding-top: 24px;
    border-top: 1px solid ${rc.line};
  }

  .cta-included {
    font-weight: 600;
    color: ${rc.text};
  }

  .cta-hint {
    color: ${rc.textMuted};
    line-height: 1.6;
  }

  .cta-sent {
    display: flex;
    gap: 8px;
    align-items: baseline;
    padding: 12px 16px;
    border-radius: ${rc.radiusMd}px;
    background: ${rc.tint};
    color: ${rc.teal};
    line-height: 1.6;
  }

  @media (max-width: 760px) {
    .upsell-benefits {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 600px) {
    padding: 16px;

    .upsell-card {
      padding: 20px;
    }

    .upsell-title {
      font-size: 20px;
    }
  }
`;

export default RecruitmentUpsellStyled;
