import { IAnnualizationClosureRow } from '@/types/annualization.model';
import { convertDecimalHourToTime } from '@/utils';
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  rows: IAnnualizationClosureRow[];
}

const ClosureSummaryBar: React.FC<Props> = ({ className, rows }) => {
  const { t } = useTranslation();

  const stats = useMemo(() => {
    const hsPayRows = rows.filter((r) => r.decision === 'pay_overtime');
    const carryRows = rows.filter((r) => r.decision === 'carry_forward');

    const hsToPay = hsPayRows.reduce((sum, r) => sum + (r.hs25Hours || 0) + (r.hs50Hours || 0), 0);
    const hoursCarried = carryRows.reduce((sum, r) => sum + (r.carryForwardHours ?? r.finalBalance ?? 0), 0);
    const estimatedCost = hsPayRows.reduce((sum, r) => sum + (r.overtimeAmount || 0), 0);

    return { hsToPay, hoursCarried, estimatedCost };
  }, [rows]);

  return (
    <div className={className}>
      <div className="stat">
        <span className="stat-value">{rows.length}</span>
        <span className="stat-label">{t('ANNUALIZATION.CLOSURE.SUMMARY_EMPLOYEES', { count: rows.length })}</span>
      </div>
      <span className="divider">|</span>
      <div className="stat">
        <span className="stat-value" style={{ color: '#faad14' }}>
          {convertDecimalHourToTime(stats.hsToPay)}
        </span>
        <span className="stat-label">{t('ANNUALIZATION.CLOSURE.SUMMARY_HS_PAY', { hours: convertDecimalHourToTime(stats.hsToPay) })}</span>
      </div>
      <span className="divider">|</span>
      <div className="stat">
        <span className="stat-value" style={{ color: '#1890ff' }}>
          {convertDecimalHourToTime(stats.hoursCarried)}
        </span>
        <span className="stat-label">{t('ANNUALIZATION.CLOSURE.SUMMARY_CARRY', { hours: convertDecimalHourToTime(stats.hoursCarried) })}</span>
      </div>
      <span className="divider">|</span>
      <div className="stat">
        <span className="stat-value" style={{ color: '#52c41a' }}>
          {stats.estimatedCost.toFixed(2)}€
        </span>
        <span className="stat-label">{t('ANNUALIZATION.CLOSURE.SUMMARY_COST', { amount: stats.estimatedCost.toFixed(2) })}</span>
      </div>
    </div>
  );
};

export default styled(ClosureSummaryBar)`
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  background: #fff;
  border-top: 1px solid #e8e8e8;
  border-radius: 0 0 6px 6px;
  margin-top: 16px;
  z-index: 10;
  flex-wrap: wrap;

  .stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;

    .stat-value {
      font-size: 16px;
      font-weight: 700;
    }

    .stat-label {
      font-size: 12px;
      color: rgba(0, 0, 0, 0.45);
    }
  }

  .divider {
    color: #d9d9d9;
  }
`;
