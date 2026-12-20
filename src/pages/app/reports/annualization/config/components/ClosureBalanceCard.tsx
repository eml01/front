import { IAnnualizationClosureRow } from '@/types/annualization.model';
import { convertDecimalHourToTime } from '@/utils';
import { Progress, Tag } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  closure: IAnnualizationClosureRow;
}

const formatSignedTime = (value: number | null | undefined): string => {
  if (value == null) return '-';
  const abs = Math.abs(value);
  let hours = Math.floor(abs);
  let minutes = Math.round((abs - hours) * 60);
  if (minutes === 60) {
    hours += 1;
    minutes = 0;
  }
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

const LEGACY_DECISION_MAP: Record<string, string> = {
  pay: 'pay_overtime',
  carry: 'carry_forward',
};

const mapDecision = (d: string) => LEGACY_DECISION_MAP[d] || d;

const DECISION_TAG_COLORS: Record<string, string> = {
  pay_overtime: 'green',
  carry_forward: 'blue',
  reset: 'default',
  partial_pay: 'orange',
  pending: 'default',
};

const ClosureBalanceCard: React.FC<Props> = ({ className, closure }) => {
  const { t } = useTranslation();

  const prorataQuota = closure.prorataQuota || 0;
  const totalWorked = closure.totalWorked || 0;
  const progressPercent = prorataQuota > 0 ? Math.round((totalWorked / prorataQuota) * 100) : 0;
  const balanceColor = closure.finalBalance > 0 ? '#52c41a' : closure.finalBalance < 0 ? '#ff4d4f' : undefined;

  return (
    <div className={className}>
      <div className="progress-row">
        <Progress
          percent={Math.min(progressPercent, 100)}
          strokeColor={progressPercent > 100 ? '#ff4d4f' : '#00A651'}
          format={() => `${progressPercent}%`}
        />
        <span className="progress-detail">
          {convertDecimalHourToTime(totalWorked)} / {convertDecimalHourToTime(prorataQuota)}
        </span>
      </div>
      {closure.initialBalanceHours != null && closure.initialBalanceHours !== 0 && (
        <div className="detail-lines">
          <div className="detail-line">
            <span>{t('ANNUALIZATION.CLOSURE.INITIAL_BALANCE_LINE')}</span>
            <span style={{ color: closure.initialBalanceHours > 0 ? '#52c41a' : '#fa8c16' }}>
              {formatSignedTime(closure.initialBalanceHours)}
            </span>
          </div>
          <div className="detail-line">
            <span>{t('ANNUALIZATION.CLOSURE.TOTAL_WORKED')}</span>
            <span>{convertDecimalHourToTime(totalWorked)}</span>
          </div>
          {closure.totalAssimilated != null && closure.totalAssimilated > 0 && (
            <div className="detail-line">
              <span>{t('ANNUALIZATION.CLOSURE.ASSIMILATED')}</span>
              <span>{convertDecimalHourToTime(closure.totalAssimilated)}</span>
            </div>
          )}
          {closure.totalEffectiveHours != null && (
            <div className="detail-line">
              <span>{t('ANNUALIZATION.CLOSURE.TOTAL_EFFECTIVE')}</span>
              <span>{convertDecimalHourToTime(closure.totalEffectiveHours)}</span>
            </div>
          )}
          {closure.flushTotal != null && closure.flushTotal > 0 && (
            <div className="detail-line">
              <span>{t('ANNUALIZATION.CLOSURE.WEEKLY_FLUSH')}</span>
              <span>-{convertDecimalHourToTime(closure.flushTotal)}</span>
            </div>
          )}
          <div className="detail-line">
            <span>{t('ANNUALIZATION.CLOSURE.PRORATA_QUOTA')}</span>
            <span>{convertDecimalHourToTime(prorataQuota)}</span>
          </div>
          <div className="detail-separator" />
        </div>
      )}
      <div className="balance-row">
        <span className="balance-label">{t('ANNUALIZATION.CLOSURE.FINAL_BALANCE')}</span>
        <span className="balance-value" style={{ color: balanceColor }}>
          {formatSignedTime(closure.finalBalance)}
        </span>
      </div>
      {closure.decision && closure.decision !== 'pending' && (
        <div className="decision-row">
          <Tag color={DECISION_TAG_COLORS[mapDecision(closure.decision)] || 'default'}>
            {t(`ANNUALIZATION.CLOSURE.DECISIONS.${mapDecision(closure.decision)}`)}
          </Tag>
        </div>
      )}
    </div>
  );
};

export default styled(ClosureBalanceCard)`
  padding: 16px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  background: #fff;

  .progress-row {
    margin-bottom: 12px;

    .progress-detail {
      font-size: 12px;
      color: rgba(0, 0, 0, 0.45);
    }
  }

  .detail-lines {
    margin-bottom: 12px;

    .detail-line {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 2px 0;
      font-size: 13px;
      color: rgba(0, 0, 0, 0.65);
    }

    .detail-separator {
      border-top: 1px solid #e8e8e8;
      margin: 8px 0;
    }
  }

  .balance-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;

    .balance-label {
      color: rgba(0, 0, 0, 0.65);
    }

    .balance-value {
      font-size: 20px;
      font-weight: 700;
    }
  }

  .decision-row {
    margin-top: 8px;
  }
`;
