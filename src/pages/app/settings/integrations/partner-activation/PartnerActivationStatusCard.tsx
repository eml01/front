import { Alert, Tag } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { PartnerActivationState, PartnerActivationStatus } from './api';
import { partnerActivationTextKeys, PartnerActivationTextKeys } from './installed';

const STATES: Record<
  PartnerActivationState,
  // `hint` names a text worded per partner; `hintKey` one that reads the same for all
  {
    labelKey: string;
    color: string;
    hint?: keyof PartnerActivationTextKeys;
    hintKey?: string;
    alert?: 'info' | 'error';
  }
> = {
  notInstalled: { labelKey: 'PARTNER_ACTIVATION.STATE.NOT_INSTALLED', color: 'default' },
  // installed before the partner was asked about new installs: works by hand, as it always did
  manual: {
    labelKey: 'PARTNER_ACTIVATION.STATE.MANUAL',
    color: 'green',
    hint: 'manualHint',
    alert: 'info',
  },
  // already usable by hand: only the automatic sending waits on the partner
  awaitingActivation: {
    labelKey: 'PARTNER_ACTIVATION.STATE.AWAITING_ACTIVATION',
    color: 'green',
    hint: 'awaitingHint',
    alert: 'info',
  },
  rejected: {
    labelKey: 'PARTNER_ACTIVATION.STATE.REJECTED',
    color: 'red',
    hint: 'rejectedHint',
    alert: 'error',
  },
  expired: {
    labelKey: 'PARTNER_ACTIVATION.STATE.EXPIRED',
    color: 'orange',
    hintKey: 'PARTNER_ACTIVATION.EXPIRED_HINT',
    alert: 'info',
  },
  active: { labelKey: 'PARTNER_ACTIVATION.STATE.ACTIVE', color: 'green' },
};

interface Props {
  className?: string;
  name: string;
  slug: string;
  status: PartnerActivationStatus;
}

/**
 * An installed tile its partner activates (UCM), in its panel: whether the partner switched the
 * automatic sending on and, once it did, the client number it confirmed. The access it entered
 * never reaches the browser.
 */
const PartnerActivationStatusCard: React.FC<Props> = ({ className, name, slug, status }) => {
  const { t } = useTranslation();
  const state = STATES[status.state];
  const hintKey = state.hint ? partnerActivationTextKeys(slug)[state.hint] : state.hintKey;
  const title = t('PARTNER_ACTIVATION.TITLE', { name });
  const reason = status.state === 'rejected' && status.rejectionReason ? ` (${status.rejectionReason})` : '';

  return (
    <section className={className} aria-label={title}>
      <div className="card-head">
        <h4>{title}</h4>
        <Tag color={state.color}>{t(state.labelKey, { name })}</Tag>
      </div>
      {hintKey && <Alert type={state.alert} showIcon message={`${t(hintKey, { name })}${reason}`} />}
      {status.state === 'active' && status.partnerReference && (
        <dl>
          <dt>{t('PARTNER_ACTIVATION.CLIENT_NUMBER')}</dt>
          <dd>{status.partnerReference}</dd>
        </dl>
      )}
    </section>
  );
};

export default styled(PartnerActivationStatusCard)`
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid #e2e6ef;
  border-radius: 12px;
  padding: 16px;

  .card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    h4 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
    }
  }

  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 6px 24px;
    margin: 0;
    font-size: 13px;

    dt {
      color: #7f8894;
    }
    dd {
      margin: 0;
    }
  }
`;
