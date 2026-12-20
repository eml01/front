import React from 'react';
import { useTranslation } from 'react-i18next';
import { AiHealthScore, AiPanelStats } from '../types';
import {
  FinalizationWrapper,
  FinalizationHeader,
  FinalizationIcon,
  FinalizationTitle,
  SectionDivider,
  SectionTitle,
  HealthBarOuter,
  HealthBarInner,
  HealthScoreValue,
  AlertItem,
  PositiveItem,
  BreakdownRow,
  BreakdownBar,
  StatRow,
  StatLabel,
  StatValue,
  ActionsWrapper,
  PrimaryAction,
} from '../styles';

interface Props {
  stats: AiPanelStats;
  healthScore: AiHealthScore | null;
  currency?: string;
  onValidateAll: () => void;
}

const FinalizationView: React.FC<Props> = ({
  stats,
  healthScore,
  currency = 'EUR',
  onValidateAll,
}) => {
  const { t, i18n } = useTranslation();

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat(i18n.language, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);

  const score = healthScore?.score ?? 0;
  const maxShifts = Math.max(
    ...(healthScore?.breakdown?.map((b) => b.count) ?? [1]),
    1,
  );

  return (
    <>
      <FinalizationWrapper>
        <FinalizationHeader>
          <FinalizationIcon>&#10003;</FinalizationIcon>
          <FinalizationTitle>{t('SCHEDULE.AI.PANEL.FINALIZATION.TITLE')}</FinalizationTitle>
        </FinalizationHeader>

        {/* Summary stats */}
        <SectionTitle>{t('SCHEDULE.AI.PANEL.FINALIZATION.SUMMARY')}</SectionTitle>
        <StatRow>
          <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.SHIFTS')}</StatLabel>
          <StatValue>{stats.shiftsGenerated}</StatValue>
        </StatRow>
        <StatRow>
          <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.EMPLOYEES')}</StatLabel>
          <StatValue>{stats.employeesPlanned}</StatValue>
        </StatRow>
        {stats.estimatedCost > 0 && (
          <StatRow>
            <StatLabel>{t('SCHEDULE.AI.PANEL.STATS.COST')}</StatLabel>
            <StatValue>{formatCurrency(stats.estimatedCost)}</StatValue>
          </StatRow>
        )}

        {/* Health score */}
        {healthScore && (
          <>
            <SectionDivider />
            <SectionTitle>{t('SCHEDULE.AI.PANEL.FINALIZATION.HEALTH')}</SectionTitle>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
              <HealthScoreValue $score={score}>{score}</HealthScoreValue>
              <span style={{ fontSize: 14, color: '#9CA3AF' }}>/100</span>
            </div>
            <HealthBarOuter>
              <HealthBarInner $score={score} />
            </HealthBarOuter>
          </>
        )}

        {/* Alerts */}
        {healthScore && healthScore.alerts.length > 0 && (
          <>
            <SectionDivider />
            <SectionTitle>
              {t('SCHEDULE.AI.PANEL.FINALIZATION.ALERTS', { count: healthScore.alerts.length })}
            </SectionTitle>
            {healthScore.alerts.map((alert, idx) => (
              <AlertItem key={`alert-${idx}`} $severity={alert.severity}>
                <span>{alert.severity === 'high' ? '!' : 'i'}</span>
                <span>{alert.message}</span>
              </AlertItem>
            ))}
          </>
        )}

        {/* Positives */}
        {healthScore && healthScore.positives.length > 0 && (
          <>
            <SectionDivider />
            <SectionTitle>
              {t('SCHEDULE.AI.PANEL.FINALIZATION.POSITIVES', { count: healthScore.positives.length })}
            </SectionTitle>
            {healthScore.positives.map((positive, idx) => (
              <PositiveItem key={`pos-${idx}`}>
                <span style={{ color: '#10B981' }}>&#10003;</span>
                <span>{positive}</span>
              </PositiveItem>
            ))}
          </>
        )}

        {/* Contract breakdown */}
        {healthScore?.breakdown && healthScore.breakdown.length > 0 && (
          <>
            <SectionDivider />
            <SectionTitle>{t('SCHEDULE.AI.PANEL.FINALIZATION.BREAKDOWN')}</SectionTitle>
            {healthScore.breakdown.map((item) => (
              <BreakdownRow key={item.labelKey}>
                <span style={{ fontSize: 13, color: '#6B7280', minWidth: 120 }}>{item.label}</span>
                <BreakdownBar $percent={(item.count / maxShifts) * 100} />
                <span style={{ fontSize: 13, fontWeight: 600, minWidth: 50, textAlign: 'right' }}>
                  {item.count} {t('SCHEDULE.AI.PANEL.FINALIZATION.SHIFTS_UNIT')}
                </span>
              </BreakdownRow>
            ))}
          </>
        )}
      </FinalizationWrapper>

      <ActionsWrapper>
        <PrimaryAction onClick={onValidateAll}>
          {t('SCHEDULE.AI.PANEL.ACTIONS.DONE')}
        </PrimaryAction>
      </ActionsWrapper>
    </>
  );
};

export default FinalizationView;
