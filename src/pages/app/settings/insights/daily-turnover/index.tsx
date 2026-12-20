import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { FeatureSlug } from '@/types/feature-slugs.generated';
import { hasFeature } from '@/utils';
import { Spin } from 'antd';
import moment from 'moment';
import 'moment-timezone';
import React, { FC, useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { Header, LineChart, SectionSelector } from './components';
import TurnoverForm from './components/TurnoverForm';
import { GridUnit } from './api';
import { useDailyTurnover } from './hooks';

const unitColumnLabels: Record<GridUnit, { provisional: string; real: string }> = {
  ca: { provisional: 'SETTINGS.INSIGHTS.DAILY_TURNOVER.PROVISIONAL', real: 'SETTINGS.INSIGHTS.DAILY_TURNOVER.REAL' },
  table_reservations: {
    provisional: 'SETTINGS.INSIGHTS.DAILY_TURNOVER.COVERS_PROVISIONAL',
    real: 'SETTINGS.INSIGHTS.DAILY_TURNOVER.COVERS_REAL',
  },
  number_of_events: {
    provisional: 'SETTINGS.INSIGHTS.DAILY_TURNOVER.EVENTS_PROVISIONAL',
    real: 'SETTINGS.INSIGHTS.DAILY_TURNOVER.EVENTS_REAL',
  },
};

type InsightDailyTurnoverProps = {
  /** Series of the grid: turnover (V4) by default, or covers / events (V3). */
  insightType?: GridUnit;
  sectionEnabled: boolean;
  /** Page title; none when the grid is embedded in another page. */
  title?: string;
  /** Extra actions above the grid, for the month on screen (e.g. the covers forecast). */
  renderToolbar?: (month: moment.Moment) => React.ReactNode;
  className?: string;
};

const InsightDailyTurnover: FC<InsightDailyTurnoverProps> = ({
  insightType = 'ca',
  sectionEnabled,
  title,
  className,
  renderToolbar,
}) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const {
    state: { features, featuresContext },
  } = useContext(AppContext);

  const [startDate, setStartDate] = useState(moment().startOf('month'));
  const [sectionId, setSectionId] = useState<string | null>(null);
  const { dailyTurnover, loading } = useDailyTurnover(
    startDate.clone().startOf('month').format('YYYY-MM-DD'),
    startDate.clone().endOf('month').format('YYYY-MM-DD'),
    sectionId,
    insightType,
  );

  // Column headers in the grid unit (turnover in euros, covers and events are counts)
  const columnLabels = unitColumnLabels[insightType];

  // The covers / events grids are department wide
  const sectionsAllowed = insightType === 'ca' && hasFeature(features, FeatureSlug.SECTIONS) && sectionEnabled;

  return (
    <div className={className}>
      {title && <h2>{title}</h2>}
      <Header
        startDate={startDate}
        onStartDateChange={(date) => setStartDate(date)}
        sectionId={sectionId}
        sectionsAllowed={sectionsAllowed}
        turnoverTools={insightType === 'ca'}
      />
      {renderToolbar?.(startDate)}
      <Spin spinning={loading}>
        <div className="chart-container">
          <LineChart loading={loading} data={dailyTurnover} startDate={startDate} unit={insightType} />
        </div>
        {sectionsAllowed && (
          <SectionSelector
            sectionId={sectionId}
            onTabChange={(newSectionId) => setSectionId(newSectionId === 'null' ? null : newSectionId)}
          />
        )}
        {insightType === 'table_reservations' && (
          <p className="unit-help">{t('SETTINGS.INSIGHTS.DAILY_TURNOVER.COVERS_HELP')}</p>
        )}
        <div className="form-header">
          <div>
            <span>{t(columnLabels.provisional)}</span>
            <span>{t(columnLabels.real)}</span>
          </div>
          <div>
            <span>{t(columnLabels.provisional)}</span>
            <span>{t(columnLabels.real)}</span>
          </div>
        </div>
        <TurnoverForm
          sectionsAllowed={sectionsAllowed}
          startDate={startDate}
          sectionId={sectionId}
          dailyTurnover={dailyTurnover}
          loading={loading}
          unit={insightType}
        />
      </Spin>
    </div>
  );
};

export default styled(InsightDailyTurnover)`
  .unit-help {
    color: #6b7280;
    margin: 8px 0 0;
  }

  header {
    border-radius: 5px;
    background-color: ${colors.greyLight};
    padding: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .chart-container {
    position: relative;
    width: 100%;
    height: 200px;
  }

  .form-header {
    display: flex;

    > div {
      margin: 15px 0;
      display: flex;
      width: 50%;

      span {
        flex: 1;
        text-align: center;
        font-size: 14px;
        font-weight: bold;

        &:nth-of-type(1) {
          margin-left: 185px;
          margin-right: 10px;
        }
      }

      &:nth-of-type(1) {
        margin-right: 20px;
      }

      &:nth-of-type(2) {
        margin-left: 20px;
      }
    }
  }

  form {
    width: 100%;
    position: relative;
    display: flex;
    flex-wrap: wrap;
    margin-bottom: 50px;

    .day {
      width: 50%;
      display: flex;
      align-items: center;
      margin-bottom: 10px;

      &:nth-of-type(odd) {
        padding-right: 20px;
      }

      &:nth-of-type(even) {
        padding-left: 20px;
      }

      .L {
        width: 100px;
      }

      .weekday {
        width: 80px;
        text-align: right;
        margin-right: 10px;
      }

      .ant-row.ant-form-item {
        flex: 1;
        margin-bottom: 0;
        width: 100%;

        &:first-of-type {
          margin-right: 5px;
        }

        &:nth-of-type(2) {
          margin-left: 5px;
        }

        .ant-input-number.ant-input-number-lg {
          width: 100%;
        }
      }
    }

    > .actions {
      position: fixed;
      width: 100%;
      max-width: 1024px;
      background: white;
      bottom: -80px;
      margin: 0;
      display: flex;
      box-shadow: 0 -5px 20px rgba(0, 0, 0, 0.15);
      padding: 10px;
      border-radius: 3px 3px 0 0;
      transition: bottom 0.2s;
      z-index: 2;

      &.active {
        transition-timing-function: ease-in;
        bottom: 0px;
      }

      .ant-form-item-control-input-content {
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }
  }
`;
