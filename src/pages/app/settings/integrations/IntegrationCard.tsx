import { Tooltip } from 'antd';
import React, { useContext } from 'react';
import AppContext from '@/pages/app/context';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { AccountingFeature } from './types';
import { dimonaSetupPending } from './dimona/procedure';
import { lockedFor, lockingPackTitle } from './pack-lock';
import IntegrationMark from './IntegrationMark';
import { isMovedToV4Feature } from '@/lib/v4OnlyFeatures';
import { isPartnerActivationSlug, partnerActivationTextKeys } from './partner-activation/installed';

interface Props {
  className?: string;
  feature: AccountingFeature;
  installed: boolean;
  /** A secretariat tile installed, waiting for the secretariat to link the account: "pending" instead of "installed". */
  pendingActivation?: boolean;
  accent: string;
  bgLight: string;
  onClick: (feature: AccountingFeature) => void;
  isTraining?: boolean;
}

const IntegrationCard: React.FC<Props> = ({
  className,
  feature,
  installed,
  pendingActivation,
  accent,
  bgLight,
  onClick,
  isTraining,
}) => {
  const { t } = useTranslation();
  const {
    state: { featuresContext },
  } = useContext(AppContext);

  const includedInPack = feature.pack_availability?.included_in_pack ?? false;
  const lockedByPack = lockedFor(feature, featuresContext?.newPricing === true);
  // a locked card names the pack that holds it (« Pack Pro »)
  const packTitle = lockingPackTitle(feature);

  const getPriceLabel = () => {
    if (feature.price === 0 || feature.price_type === 'free') return t('SETTINGS.INTEGRATIONS.FREE');
    const euros = (feature.price / 100).toFixed(0);
    if (feature.price_type === 'onetime') return `${euros}\u20AC`;
    return `${euros}\u20AC/${t(`SETTINGS.INTEGRATIONS.PRICE_TYPES.${feature.price_type.toUpperCase()}`)}`;
  };

  return (
    <div className={`${className} ${feature.preferred_partner ? 'preferred' : ''}`} onClick={() => onClick(feature)}>
      <div className="card-inner">
        <div className="card-top">
          <IntegrationMark feature={feature} bgLight={bgLight} accent={accent} />
          <div className="card-meta">
            <h3 className="feature-title">{feature.title}</h3>
            <span className="feature-company">{feature.company}</span>
          </div>
          {!isTraining && installed && pendingActivation ? (
            <Tooltip
              title={
                isPartnerActivationSlug(feature.name)
                  ? t(partnerActivationTextKeys(feature.name).pendingTooltip, { name: feature.title })
                  : t('EASY_ONLINE.PENDING_TOOLTIP')
              }
            >
              <div className="status-badge pending">
                <i className="icon-clock" />
                {t('EASY_ONLINE.PENDING_BADGE')}
              </div>
            </Tooltip>
          ) : !isTraining && dimonaSetupPending(feature, installed) ? (
            <Tooltip title={t('DIMONA_PROCEDURE.PENDING_TOOLTIP')}>
              <div className="status-badge pending">
                <i className="icon-clock" />
                {t('DIMONA_PROCEDURE.PENDING_BADGE')}
              </div>
            </Tooltip>
          ) : !isTraining && installed ? (
            <div className="status-badge installed" style={{ background: `${accent}14`, color: accent }}>
              <span className="status-dot" style={{ background: accent }} />
              {t('SETTINGS.INTEGRATIONS.INSTALLED')}
            </div>
          ) : isMovedToV4Feature(feature.name) ? (
            // no price: it is set up in the v4 now (IntegrationDetailModal says so)
            <div className="status-badge included">{t('SETTINGS.INTEGRATIONS.MOVED_TO_V4_BADGE')}</div>
          ) : includedInPack ? (
            <div className="status-badge included">{t('SETTINGS.INTEGRATIONS.INCLUDED_BADGE')}</div>
          ) : lockedByPack ? (
            <div className="status-badge locked">
              <i className="icon-lock" />
              {packTitle ?? t('SETTINGS.INTEGRATIONS.LOCKED_BADGE')}
            </div>
          ) : (
            <div className="status-badge price">{getPriceLabel()}</div>
          )}
        </div>

        <p className="feature-description">{feature.description}</p>

        {feature.preferred_partner && (
          // gold, to stand out from the grid (design review of 2026-11-10)
          <div className="preferred-badge">
            <svg viewBox="0 0 384 512" width="10" height="13" fill="currentColor" aria-hidden>
              <path d="M173.8 5.5c11-7.3 25.4-7.3 36.4 0L228 17.2c6 3.9 13 5.8 20.1 5.4l21.3-1.3c13.2-.8 25.6 6.4 31.5 18.2l9.6 19.1c3.2 6.4 8.4 11.5 14.7 14.7L344.5 83c11.8 5.9 19 18.3 18.2 31.5l-1.3 21.3c-.4 7.1 1.5 14.2 5.4 20.1l11.8 17.8c7.3 11 7.3 25.4 0 36.4L366.8 228c-3.9 6-5.8 13-5.4 20.1l1.3 21.3c.8 13.2-6.4 25.6-18.2 31.5l-19.1 9.6c-6.4 3.2-11.5 8.4-14.7 14.7L301 344.5c-5.9 11.8-18.3 19-31.5 18.2l-21.3-1.3c-7.1-.4-14.2 1.5-20.1 5.4l-17.8 11.8c-11 7.3-25.4 7.3-36.4 0L156 366.8c-6-3.9-13-5.8-20.1-5.4l-21.3 1.3c-13.2 .8-25.6-6.4-31.5-18.2l-9.6-19.1c-3.2-6.4-8.4-11.5-14.7-14.7L39.5 301c-11.8-5.9-19-18.3-18.2-31.5l1.3-21.3c.4-7.1-1.5-14.2-5.4-20.1L5.5 210.2c-7.3-11-7.3-25.4 0-36.4L17.2 156c3.9-6 5.8-13 5.4-20.1l-1.3-21.3c-.8-13.2 6.4-25.6 18.2-31.5l19.1-9.6C65 70.2 70.2 65 73.4 58.6L83 39.5c5.9-11.8 18.3-19 31.5-18.2l21.3 1.3c7.1 .4 14.2-1.5 20.1-5.4L173.8 5.5zM272 192a80 80 0 1 0 -160 0 80 80 0 1 0 160 0zM1.3 441.8L44.4 339.3c.2 .1 .3 .2 .4 .4l9.6 19.1c11.7 23.2 36 37.3 62 35.8l21.3-1.3c.2 0 .5 0 .7 .2l17.8 11.8c5.1 3.3 10.5 5.9 16.1 7.7l-37.6 89.3c-2.3 5.5-7.4 9.2-13.3 9.7s-11.6-2.2-14.8-7.2L74.4 455.5l-56.1 8.3c-5.7 .8-11.4-1.5-15-6s-4.3-10.7-2.1-16zm248 60.4L211.7 413c5.6-1.8 11-4.3 16.1-7.7l17.8-11.8c.2-.1 .4-.2 .7-.2l21.3 1.3c26 1.5 50.3-12.6 62-35.8l9.6-19.1c.1-.2 .2-.3 .4-.4l43.2 102.5c2.2 5.3 1.4 11.4-2.1 16s-9.3 6.9-15 6l-56.1-8.3-32.2 49.2c-3.2 5-8.9 7.7-14.8 7.2s-11-4.3-13.3-9.7z" />
            </svg>
            {t('SETTINGS.INTEGRATIONS.PREFERRED_PARTNER')}
          </div>
        )}

        <div className="card-footer">
          {!isTraining && (
            <span className="install-type-tag">
              {feature.installation_type === 'oauth' && <i className="icon-link" />}
              {feature.installation_type === 'credentials' && <i className="icon-lock" />}
              {feature.installation_type === null && <i className="icon-ok" />}
              {t(`SETTINGS.INTEGRATIONS.INSTALL_TYPES.${(feature.installation_type || 'ONE_CLICK').toUpperCase().replace('-', '_')}`)}
            </span>
          )}
          <span className="learn-more" style={{ color: accent }}>
            {isTraining
              ? t('SETTINGS.INTEGRATIONS.DETAIL.PURCHASE')
              : installed
              ? t('SETTINGS.INTEGRATIONS.CONFIGURE')
              : t('SETTINGS.INTEGRATIONS.LEARN_MORE')}
            <i className="icon-angle-right" />
          </span>
        </div>
      </div>
    </div>
  );
};

export default styled(IntegrationCard)`
  cursor: pointer;
  border-radius: 14px;
  background: #fff;
  border: 1.5px solid #f0f2f5;
  transition: all 0.25s ease;
  overflow: hidden;

  &.preferred {
    border-color: #e2e6ef;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  }

  &:hover {
    border-color: #e2e6ef;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
    transform: translateY(-2px);
    .learn-more { opacity: 1; }
  }

  .preferred-badge {
    background: #fff4e5;
    color: #b45309;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 6px;
    margin-bottom: 12px;
    i { font-size: 12px; }
  }

  .card-inner {
    padding: 20px;
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .card-top {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-bottom: 14px;
  }


  .card-meta {
    flex: 1; min-width: 0;
    .feature-title {
      font-size: 15px; font-weight: 650; color: #1a1a2e; margin: 0 0 2px 0; line-height: 1.3;
      word-break: break-word; overflow-wrap: anywhere;
    }
    .feature-company { font-size: 12px; color: #9ca3af; line-height: 1.4; }
  }

  .status-badge {
    font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 20px;
    white-space: nowrap; flex-shrink: 0; display: flex; align-items: center; gap: 5px;
    &.installed .status-dot { width: 6px; height: 6px; border-radius: 50%; }
    &.price { background: #f8f9fb; color: #5a6275; }
    &.included { background: #16a34a14; color: #16a34a; }
    &.locked { background: #f59e0b1f; color: #b45309; i { font-size: 10px; } }
    &.pending { background: #f9731614; color: #c2410c; cursor: help; i { font-size: 11px; } }
  }

  .feature-description {
    font-size: 12.5px; color: #6b7280; line-height: 1.6; flex: 1; margin: 0 0 16px 0;
    display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
  }

  .card-footer {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    border-top: 1px solid #f5f6f8; padding-top: 14px; margin-top: auto;
    .install-type-tag {
      font-size: 11px; color: #9ca3af; display: flex; align-items: center; gap: 5px;
      i { font-size: 12px; }
    }
    .learn-more {
      font-size: 12px; font-weight: 600; margin-left: auto;
      display: flex; align-items: center; gap: 4px; opacity: 0.7; transition: opacity 0.2s ease;
      i { font-size: 10px; }
    }
  }
`;
