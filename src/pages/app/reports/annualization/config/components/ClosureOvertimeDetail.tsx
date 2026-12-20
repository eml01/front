import { IAnnualizationClosureRow, IAnnualizationConfig } from '@/types/annualization.model';
import { convertDecimalHourToTime } from '@/utils';
import { Progress } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

interface Props {
  className?: string;
  closure: IAnnualizationClosureRow;
  config: IAnnualizationConfig | null;
}

const formatTime = (value: number | null | undefined): string => {
  if (value == null) return '-';
  return convertDecimalHourToTime(value);
};

const ClosureOvertimeDetail: React.FC<Props> = ({ className, closure, config }) => {
  const { t } = useTranslation();

  const hs25Rate = closure.hs25Rate ?? config?.hs25Rate ?? 25;
  const hs50Rate = closure.hs50Rate ?? config?.hs50Rate ?? 50;
  const hs25Hours = closure.hs25Hours || 0;
  const hs50Hours = closure.hs50Hours || 0;
  const overtimeAmount = closure.overtimeAmount ?? 0;
  const weeklyFlush = closure.weeklyFlushHours ?? closure.flushTotal ?? 0;
  const remainingBalance = closure.remainingBalance ?? closure.finalBalance ?? 0;

  const prorataQuota = closure.prorataQuota || 0;
  const totalWorked = closure.totalWorked || 0;
  const progressPercent = prorataQuota > 0 ? Math.round((totalWorked / prorataQuota) * 100) : 0;
  const progressColor = progressPercent > 100 ? '#ff4d4f' : progressPercent > 90 ? '#faad14' : '#52c41a';

  return (
    <div className={className}>
      <div className="detail-grid">
        <div className="detail-row">
          <span className="label">{t('ANNUALIZATION.CLOSURE.HS25_LABEL')}</span>
          <span className="value">
            {formatTime(hs25Hours)} x {hs25Rate}%
          </span>
        </div>
        <div className="detail-row">
          <span className="label">{t('ANNUALIZATION.CLOSURE.HS50_LABEL')}</span>
          <span className="value">
            {formatTime(hs50Hours)} x {hs50Rate}%
          </span>
        </div>
        {overtimeAmount > 0 && (
          <div className="detail-row total">
            <span className="label">{t('ANNUALIZATION.CLOSURE.HS_TOTAL')}</span>
            <span className="value">{overtimeAmount.toFixed(2)}€</span>
          </div>
        )}
        <div className="detail-row">
          <span className="label">{t('ANNUALIZATION.CLOSURE.WEEKLY_FLUSH')}</span>
          <span className="value">{formatTime(weeklyFlush)}</span>
        </div>
        <div className="detail-row">
          <span className="label">{t('ANNUALIZATION.CLOSURE.REMAINING_BALANCE')}</span>
          <span className="value" style={{ color: remainingBalance > 0 ? '#52c41a' : remainingBalance < 0 ? '#ff4d4f' : undefined }}>
            {formatTime(Math.abs(remainingBalance))} {remainingBalance >= 0 ? '+' : '-'}
          </span>
        </div>
      </div>
      <div className="progress-section">
        <Progress
          percent={Math.min(progressPercent, 100)}
          strokeColor={progressColor}
          format={() => `${progressPercent}%`}
          size="small"
        />
        <span className="progress-label">
          {formatTime(totalWorked)} / {formatTime(prorataQuota)}
        </span>
      </div>
    </div>
  );
};

export default styled(ClosureOvertimeDetail)`
  padding: 12px 24px;
  background: #fafafa;

  .detail-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px 24px;
    max-width: 500px;
  }

  .detail-row {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;

    &.total {
      font-weight: 700;
      border-top: 1px solid #e8e8e8;
      padding-top: 8px;
      margin-top: 4px;
      grid-column: 1 / -1;
    }

    .label {
      color: rgba(0, 0, 0, 0.65);
    }

    .value {
      font-weight: 600;
    }
  }

  .progress-section {
    margin-top: 12px;
    max-width: 300px;

    .progress-label {
      font-size: 12px;
      color: rgba(0, 0, 0, 0.45);
    }
  }
`;
