import React from 'react';
import { useTranslation } from 'react-i18next';
import { AiPanelStats } from '../types';
import {
  StatsSection,
  StatsSectionTitle,
  StatRow,
  StatLabel,
  StatValue,
  MiniProgressTrack,
  MiniProgressFill,
} from '../styles';

interface Props {
  stats: AiPanelStats;
  currency?: string;
}

const LiveStats: React.FC<Props> = ({ stats, currency = 'EUR' }) => {
  const { t, i18n } = useTranslation();

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(i18n.language, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);

  const shiftPercent =
    stats.shiftsTotal > 0
      ? Math.round((stats.shiftsGenerated / stats.shiftsTotal) * 100)
      : 0;

  const employeePercent =
    stats.employeesTotal > 0
      ? Math.round((stats.employeesPlanned / stats.employeesTotal) * 100)
      : 0;

  return (
    <StatsSection>
      <StatsSectionTitle>{t('SCHEDULE.AI.PANEL.STATS_TITLE')}</StatsSectionTitle>

      <StatRow>
        <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.SHIFTS')}</StatLabel>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <StatValue>
            {stats.shiftsGenerated}
            {stats.shiftsTotal > 0 ? ` / ~${stats.shiftsTotal}` : ''}
          </StatValue>
          {stats.shiftsTotal > 0 && (
            <MiniProgressTrack>
              <MiniProgressFill $percent={shiftPercent} />
            </MiniProgressTrack>
          )}
        </div>
      </StatRow>

      <StatRow>
        <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.EMPLOYEES')}</StatLabel>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <StatValue>
            {stats.employeesPlanned}
            {stats.employeesTotal > 0 ? ` / ${stats.employeesTotal}` : ''}
          </StatValue>
          {stats.employeesTotal > 0 && (
            <MiniProgressTrack>
              <MiniProgressFill $percent={employeePercent} />
            </MiniProgressTrack>
          )}
        </div>
      </StatRow>

      {stats.estimatedCost > 0 && (
        <StatRow>
          <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.COST')}</StatLabel>
          <StatValue $highlight={stats.budgetCeiling > 0 && stats.estimatedCost > stats.budgetCeiling}>
            {formatCurrency(stats.estimatedCost)}
            {stats.budgetCeiling > 0 ? ` / ${formatCurrency(stats.budgetCeiling)}` : ''}
          </StatValue>
        </StatRow>
      )}

      {stats.coverage > 0 && (
        <StatRow>
          <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.COVERAGE')}</StatLabel>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <StatValue>{stats.coverage}%</StatValue>
            <MiniProgressTrack>
              <MiniProgressFill $percent={stats.coverage} />
            </MiniProgressTrack>
          </div>
        </StatRow>
      )}

      {stats.alertsCount > 0 && (
        <StatRow>
          <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.ALERTS')}</StatLabel>
          <StatValue $highlight>{stats.alertsCount}</StatValue>
        </StatRow>
      )}
    </StatsSection>
  );
};

export default LiveStats;
