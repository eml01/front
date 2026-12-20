import { AlertSeverity, IAnnualizationAlert } from '@/types/annualization.model';
import { Alert, Button, Tag } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components';

interface Props {
  className?: string;
  alerts: IAnnualizationAlert[];
}

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'red',
  warning: 'orange',
  info: 'blue',
};

const ALERT_TYPE_COLORS: Record<string, string> = {
  '48h_exceeded': 'red',
  '44h_avg_12w': 'orange',
  high_threshold: 'gold',
  annual_quota_exceeded: 'red',
  daily_rest_11h: 'volcano',
  '11h_rest': 'volcano',
  negative_balance: 'orange',
};

const AlertsBanner: React.FC<Props> = ({ className, alerts }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const { url } = useRouteMatch();

  if (!alerts || alerts.length === 0) return null;

  const getAlertType = (severity: AlertSeverity): 'error' | 'warning' | 'info' => {
    if (severity === 'critical') return 'error';
    if (severity === 'warning') return 'warning';
    return 'info';
  };

  // Use highest severity for the banner
  const hasCritical = alerts.some((a) => a.severity === 'critical');
  const hasWarning = alerts.some((a) => a.severity === 'warning');
  const bannerType = hasCritical ? 'error' : hasWarning ? 'warning' : 'info';

  const getEmployeeName = (alert: IAnnualizationAlert) => {
    if (alert.employee) {
      return `${alert.employee.firstName || ''} ${alert.employee.lastName || ''}`.trim();
    }
    return '';
  };

  return (
    <div className={className}>
      <Alert
        type={bannerType}
        showIcon
        message={t('ANNUALIZATION.ALERTS.TITLE', { count: alerts.length })}
        description={
          <div className="alerts-list">
            {alerts.slice(0, 5).map((alert) => (
              <div key={alert.id} className="alert-item">
                <Tag color={ALERT_TYPE_COLORS[alert.alertType] || SEVERITY_COLORS[alert.severity] || 'default'}>
                  {t(`ANNUALIZATION.ALERTS.TYPES.${alert.alertType}`)}
                </Tag>
                <span className="alert-user">{getEmployeeName(alert)}</span>
                <span className="alert-message">{alert.message}</span>
                {alert.week && (
                  <span className="alert-week">{alert.week}</span>
                )}
              </div>
            ))}
            {alerts.length > 5 && (
              <div className="alert-more">
                {t('ANNUALIZATION.ALERTS.AND_MORE', { count: alerts.length - 5 })}
              </div>
            )}
            <Button
              type="link"
              size="small"
              style={{ padding: 0, marginTop: 8 }}
              onClick={() => history.push(url.replace('/dashboard', '/alerts'))}
            >
              {t('ANNUALIZATION.ALERTS.VIEW_ALL')}
            </Button>
          </div>
        }
      />
    </div>
  );
};

export default styled(AlertsBanner)`
  margin-bottom: 20px;

  .alerts-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;
  }

  .alert-item {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .alert-user {
    font-weight: 600;
  }

  .alert-message {
    color: rgba(0, 0, 0, 0.65);
  }

  .alert-week {
    color: rgba(0, 0, 0, 0.45);
    font-size: 12px;
  }

  .alert-more {
    font-style: italic;
    color: rgba(0, 0, 0, 0.45);
  }
`;
