import AppContext from '@/pages/app/context';
import { AlertType, IAnnualizationAlert, IAnnualizationConfig } from '@/types/annualization.model';
import { handleError } from '@/utils';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Button, Collapse, Empty, Select, Spin, Tag, message } from 'antd';
import axios from 'axios';
import React, { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';

const { Panel } = Collapse;

interface Props {
  className?: string;
}

interface AlertSection {
  key: string;
  titleKey: string;
  types: AlertType[];
}

const SECTIONS: AlertSection[] = [
  {
    key: 'planning',
    titleKey: 'ANNUALIZATION.ALERTS.SECTION_PLANNING',
    types: ['48h_exceeded', '44h_avg_12w', 'daily_rest_11h', '11h_rest'],
  },
  {
    key: 'modulation',
    titleKey: 'ANNUALIZATION.ALERTS.SECTION_MODULATION',
    types: ['high_threshold', 'annual_quota_exceeded'],
  },
  {
    key: 'part_time',
    titleKey: 'ANNUALIZATION.ALERTS.SECTION_PART_TIME',
    types: ['negative_balance'],
  },
  {
    key: 'high_threshold',
    titleKey: 'ANNUALIZATION.ALERTS.SECTION_HIGH_THRESHOLD',
    types: ['high_threshold'],
  },
  {
    key: 'notice',
    titleKey: 'ANNUALIZATION.ALERTS.SECTION_NOTICE',
    types: [],
  },
];

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'red',
  warning: 'orange',
  info: 'blue',
};

const AlertsPage: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const history = useHistory();
  const {
    state: { activeDepartmentId },
  } = useContext(AppContext);

  const [alerts, setAlerts] = useState<IAnnualizationAlert[]>([]);
  const [configs, setConfigs] = useState<IAnnualizationConfig[]>([]);
  const [selectedConfigId, setSelectedConfigId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [activeKeys, setActiveKeys] = useState<string[]>([]);

  useEffect(() => {
    if (activeDepartmentId) {
      fetchConfigs();
    }
  }, [activeDepartmentId]);

  useEffect(() => {
    if (activeDepartmentId) {
      fetchAlerts();
    }
  }, [activeDepartmentId, selectedConfigId]);

  const fetchConfigs = async () => {
    try {
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/configs`, {
        params: { departmentId: activeDepartmentId },
      });
      const data = res.data?.data || res.data;
      setConfigs(Array.isArray(data) ? data : []);
    } catch (error) {
      handleError(error);
    }
  };

  const fetchAlerts = async () => {
    if (!activeDepartmentId) return;
    setLoading(true);
    try {
      const params: any = { departmentId: activeDepartmentId };
      if (selectedConfigId) {
        params.configId = selectedConfigId;
      }
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/v3/annualization/alerts`, {
        params,
      });
      const data = res.data?.data || res.data;
      const alertsList = Array.isArray(data) ? data : [];
      setAlerts(alertsList);
      // Open sections that have alerts
      const openKeys = SECTIONS
        .filter((s) => s.types.length > 0 && alertsList.some((a: IAnnualizationAlert) => s.types.includes(a.alertType)))
        .map((s) => s.key);
      setActiveKeys(openKeys);
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  };

  const onAcknowledge = (alertId: string) => {
    axios
      .put(`${process.env.REACT_APP_API_URL}/v3/annualization/alerts/${alertId}/acknowledge`, {
        departmentId: activeDepartmentId,
      })
      .then(() => {
        setAlerts((prev) =>
          prev.map((a) =>
            a.id === alertId
              ? { ...a, acknowledgedAt: new Date().toISOString(), acknowledgedBy: 'current' }
              : a,
          ),
        );
        message.success(t('ANNUALIZATION.ALERTS.ACKNOWLEDGED'));
      })
      .catch((error) => {
        handleError(error);
      });
  };

  const getEmployeeName = (alert: IAnnualizationAlert) => {
    if (alert.employee) {
      return `${alert.employee.firstName || ''} ${alert.employee.lastName || ''}`.trim();
    }
    return '';
  };

  const getAlertsForSection = (section: AlertSection): IAnnualizationAlert[] => {
    if (section.types.length === 0) return [];
    return alerts.filter((a) => section.types.includes(a.alertType));
  };

  const renderAlertRow = (alert: IAnnualizationAlert) => (
    <div key={alert.id} className="alert-row">
      <div className="alert-row-left">
        <Tag color={SEVERITY_COLORS[alert.severity] || 'default'}>
          {alert.severity}
        </Tag>
        <strong>{getEmployeeName(alert)}</strong>
        <span className="alert-message">— {alert.message || t(`ANNUALIZATION.ALERTS.TYPES.${alert.alertType}`)}</span>
        {alert.week && (
          <span className="alert-week">
            | {t('ANNUALIZATION.ALERTS.WEEK_LABEL')}: {alert.week}
          </span>
        )}
      </div>
      <div className="alert-row-right">
        {alert.acknowledgedAt ? (
          <Tag color="green">{t('ANNUALIZATION.ALERTS.ACKNOWLEDGED')}</Tag>
        ) : (
          <Button size="small" onClick={() => onAcknowledge(alert.id)}>
            {t('ANNUALIZATION.ALERTS.ACKNOWLEDGE')}
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className={className}>
      <div className="header">
        <div>
          <h2>{t('ANNUALIZATION.ALERTS.PAGE_TITLE')}</h2>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Select
            placeholder={t('ANNUALIZATION.DASHBOARD.SELECT_CONFIG')}
            value={selectedConfigId}
            onChange={setSelectedConfigId}
            allowClear
            style={{ width: 250 }}
          >
            {configs.map((c) => (
              <Select.Option key={c.id} value={c.id}>
                {c.name}
              </Select.Option>
            ))}
          </Select>
          <Button icon={<ArrowLeftOutlined />} onClick={() => history.goBack()}>
            {t('GLOBAL.BACK')}
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        <Collapse activeKey={activeKeys} onChange={(keys) => setActiveKeys(keys as string[])}>
          {SECTIONS.map((section) => {
            const sectionAlerts = getAlertsForSection(section);
            return (
              <Panel
                header={`${t(section.titleKey)} (${sectionAlerts.length})`}
                key={section.key}
              >
                {sectionAlerts.length > 0 ? (
                  sectionAlerts.map(renderAlertRow)
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={t('ANNUALIZATION.ALERTS.NO_ALERTS')}
                  />
                )}
              </Panel>
            );
          })}
        </Collapse>
      </Spin>
    </div>
  );
};

export default styled(AlertsPage)`
  padding: 25px;

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    flex-wrap: wrap;
    gap: 12px;

    h2 {
      margin: 0;
    }
  }

  .alert-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid #f0f0f0;
    flex-wrap: wrap;
    gap: 8px;

    &:last-child {
      border-bottom: none;
    }
  }

  .alert-row-left {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .alert-message {
    color: rgba(0, 0, 0, 0.65);
  }

  .alert-week {
    color: rgba(0, 0, 0, 0.45);
    font-size: 13px;
  }

  .alert-row-right {
    flex-shrink: 0;
  }
`;
