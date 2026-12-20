import React from 'react';
import { Button, Tooltip } from 'antd';
import { ArrowRightOutlined, ExclamationCircleFilled, WarningFilled } from '@ant-design/icons';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import type { DpaeAnomaly, DpaeAnomalyAppliesTo } from '../type';

type Props = {
  anomaly: DpaeAnomaly;
  employeeRecordId?: string;
  onDeepLink: (target: { applies_to: DpaeAnomalyAppliesTo; recordId?: string }) => void;
  className?: string;
};

const DpaeAnomalyCard: React.FC<Props> = ({ anomaly, employeeRecordId, onDeepLink, className }) => {
  const { t } = useTranslation();

  const code = anomaly.code ?? null;
  const knownKey = code !== null && anomaly.is_known ? code : '_fallback';
  const titleKey = `dpae.errors.${knownKey}.title`;
  const actionKey = `dpae.errors.${knownKey}.action`;

  const title = t(titleKey, {
    defaultValue: code ? t('dpae.errors._fallback.title', { code }) : t('dpae.errors._unknown.title'),
    code: code ?? '?',
  });
  const action = t(actionKey, {
    defaultValue: t('dpae.errors._fallback.action', { code: code ?? '?' }),
    code: code ?? '?',
  });

  const deepLinkable =
    (anomaly.applies_to === 'employee' || anomaly.applies_to === 'contract') && !!employeeRecordId
      ? { applies_to: anomaly.applies_to, recordId: employeeRecordId }
      : anomaly.applies_to === 'department'
        ? { applies_to: anomaly.applies_to as DpaeAnomalyAppliesTo }
        : null;

  const SeverityIcon = anomaly.severity === 'warning' ? WarningFilled : ExclamationCircleFilled;
  const severityColor = anomaly.severity === 'warning' ? colors.orange : colors.red;

  return (
    <div className={`${className} severity-${anomaly.severity}`}>
      <div className="card-head">
        <SeverityIcon className="severity-icon" style={{ color: severityColor }} />
        <div className="title-block">
          <strong>{title}</strong>
          {code && (
            <Tooltip title={t('dpae.errors.code-tooltip', { code })}>
              <span className="code-pill">{code}</span>
            </Tooltip>
          )}
        </div>
      </div>
      {anomaly.message && <div className="urssaf-message">"{anomaly.message}"</div>}
      <div className="action">{action}</div>
      {anomaly.salarie && (anomaly.salarie.nom || anomaly.salarie.prenoms) && (
        <div className="salarie">
          {t('dpae.errors.concerns-employee')}: {anomaly.salarie.prenoms} {anomaly.salarie.nom}
          {anomaly.salarie.nir && <span className="nir"> ({anomaly.salarie.nir})</span>}
        </div>
      )}
      {deepLinkable && (
        <Button
          type="link"
          size="small"
          className="deep-link"
          onClick={() => onDeepLink(deepLinkable)}
          icon={<ArrowRightOutlined />}
        >
          {t(`dpae.errors.deep-link.${deepLinkable.applies_to}`)}
        </Button>
      )}
    </div>
  );
};

const DpaeAnomalyCardStyled = styled(DpaeAnomalyCard)`
  border: 1px solid ${colors.greyLight};
  border-left: 4px solid ${colors.red};
  border-radius: 6px;
  padding: 12px 14px;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 6px;

  &.severity-warning {
    border-left-color: ${colors.orange};
  }

  .card-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .severity-icon {
    font-size: 18px;
  }

  .title-block {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
  }

  .code-pill {
    display: inline-block;
    padding: 2px 8px;
    background: ${colors.greyLight};
    color: ${colors.grey};
    border-radius: 10px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.5px;
    cursor: help;
  }

  .urssaf-message {
    font-style: italic;
    color: ${colors.grey};
    font-size: 12px;
    padding-left: 28px;
  }

  .action {
    padding-left: 28px;
    color: ${colors.green};
    font-size: 13px;
  }

  .salarie {
    padding-left: 28px;
    font-size: 12px;
    color: ${colors.grey};
  }

  .nir {
    font-family: monospace;
  }

  .deep-link {
    align-self: flex-start;
    margin-left: 20px;
    padding-left: 8px;
  }
`;

export default DpaeAnomalyCardStyled;
