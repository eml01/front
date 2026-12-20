import React, { FC } from 'react';
import colors from '@/styles/colors';
import styled from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { WidgetType } from '../types';
import { WIDGET_THEMES } from '../utils';

type WidgetProps = WidgetType & {
  index?: number;
  className?: string;
};

const Widget: FC<WidgetProps> = ({
  value,
  label,
  description,
  evolution,
  evolutionColor,
  evolutionDirection,
  tooltipTitle,
  previousValueLabel,
  index = 0,
  className,
}) => {
  const { t } = useTranslation();
  const theme = WIDGET_THEMES[index % WIDGET_THEMES.length];

  return (
    <div className={className} style={{ background: theme.bg, borderLeft: `3px solid ${theme.border}` }}>
      <span className={'label'}>{label}</span>
      <span className={'numbers-wrapper'}>
        <span className={'value'} style={{ color: theme.accent }}>{value}</span>
        {evolution !== undefined && evolution !== null && (
          <Tooltip
            title={
              <div>
                <div>{t('smart-analytics.EVOLUTION_TOOLTIP', { defaultValue: 'Évolution vs période précédente' })}</div>
                {previousValueLabel && (
                  <div style={{ marginTop: 4, opacity: 0.85 }}>
                    {t('smart-analytics.PREVIOUS_VALUE_LABEL', { defaultValue: 'Valeur précédente' })}: {previousValueLabel}
                  </div>
                )}
              </div>
            }
          >
            <span
              className={'evolution-wrapper'}
              style={{ color: evolutionColor === 'green' ? colors.green : colors.red }}
            >
              {evolution}%
              <Icon icon={['fas', evolutionDirection === 'up' ? 'arrow-trend-up' : 'arrow-trend-down']} />
            </span>
          </Tooltip>
        )}
      </span>
      <span className={'description-wrapper'}>
        {description}
        {tooltipTitle && (
          <Tooltip title={tooltipTitle}>
            <Icon icon={['far', 'circle-question']} size={'lg'} />
          </Tooltip>
        )}
      </span>
    </div>
  );
};

export const WidgetStyled = styled(Widget)`
  border-radius: 10px;
  padding: 12px 16px;
  width: fit-content;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border: none;
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  }

  .label {
    font-size: 12px;
    font-weight: 500;
    color: #6B7280;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .numbers-wrapper {
    margin-top: 8px;
    display: flex;
    gap: 16px;
    align-items: baseline;

    .value {
      font-size: 22px;
      font-weight: 700;
    }

    .evolution-wrapper {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 600;
    }
  }

  .description-wrapper {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: ${colors.grey};
    margin-top: 4px;
  }
`;
