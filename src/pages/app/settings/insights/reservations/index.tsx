import AppContext from '@/pages/app/context';
import { Alert, Tabs, Tag } from 'antd';
import React, { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import DailyTurnover from '../daily-turnover';
import CoversForecastButton from './CoversForecastButton';
import ReservationImports from './ReservationImports';
import { useInsightSources } from '../sources';
import ZenchefAnalytics from '../zenchef-analytics';

interface Props {
  className?: string;
}

/** Name of each reservation tool that can feed the covers. */
const providerNames: Record<string, string> = {
  zenchef: 'Zenchef',
};

/**
 * Performance > Réservation de tables: the covers of the department. With a
 * reservation tool connected (Zenchef today), its analytics (reserved /
 * planned / clocked, costs per cover, calibration...) next to the daily grid;
 * without one, the daily grid to enter the covers by hand.
 */
const Reservations: React.FC<Props> = ({ className }) => {
  const { t } = useTranslation();
  const {
    state: { activeDepartment },
  } = useContext(AppContext);
  const { sources } = useInsightSources(activeDepartment?.id);
  const provider = sources?.reservations_provider ?? null;

  const dailyGrid = (
    <DailyTurnover
      insightType="table_reservations"
      sectionEnabled={false}
      renderToolbar={(month) => (
        <div className="forecast-toolbar">
          <span>{t('SETTINGS.INSIGHTS.RESERVATIONS.FORECAST_HELP')}</span>
          <CoversForecastButton month={month} />
        </div>
      )}
    />
  );

  return (
    <div className={className}>
      <div className="res-header">
        <h2>{t('SETTINGS.MENU.INSIGHTS.TABLES')}</h2>
        {provider && (
          <Tag color="blue">
            {t('SETTINGS.INSIGHTS.RESERVATIONS.SOURCE', { provider: providerNames[provider] ?? provider })}
          </Tag>
        )}
      </div>
      {provider ? (
        <Tabs defaultActiveKey="analytics">
          <Tabs.TabPane key="analytics" tab={t('SETTINGS.INSIGHTS.RESERVATIONS.TAB_ANALYTICS')}>
            <ZenchefAnalytics embedded />
          </Tabs.TabPane>
          <Tabs.TabPane key="daily" tab={t('SETTINGS.INSIGHTS.RESERVATIONS.TAB_DAILY')}>
            {dailyGrid}
          </Tabs.TabPane>
          <Tabs.TabPane key="imports" tab={t('SETTINGS.INSIGHTS.RESERVATIONS.TAB_IMPORTS')}>
            <ReservationImports />
          </Tabs.TabPane>
        </Tabs>
      ) : (
        <>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message={t('SETTINGS.INSIGHTS.RESERVATIONS.NO_PROVIDER')}
          />
          {dailyGrid}
        </>
      )}
    </div>
  );
};

export default styled(Reservations)`
  .forecast-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    margin-bottom: 12px;
    color: #6b7280;
  }

  .res-header {
    display: flex;
    align-items: center;
    gap: 12px;

    h2 {
      margin: 0;
    }
  }
`;
