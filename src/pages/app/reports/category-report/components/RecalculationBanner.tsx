import { ClockCircleOutlined, ReloadOutlined, WarningOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import React from 'react';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { ICategoryReportRecalculation } from '../types';

interface Props {
  className?: string;
  recalculation: ICategoryReportRecalculation;
  calculatedAtLabel: string | null;
  onRetry: () => void;
  onDismiss: () => void;
}

/**
 * Keeps the operator informed while the counters rebuild in the background.
 *
 * The table stays readable underneath on purpose: the figures are merely stale,
 * not wrong, and blanking them would cost more than it protects.
 */
const RecalculationBanner: React.FC<Props> = ({ className, recalculation, calculatedAtLabel, onRetry, onDismiss }) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { status, total, done, failed, progress } = recalculation;

  if (status === 'DONE') {
    return null;
  }

  const tone = status === 'FAILED' ? 'danger' : status === 'RUNNING' ? 'progress' : 'neutral';

  return (
    <div className={`${className} ${tone}`}>
      <span className="icon">
        {status === 'FAILED' && <WarningOutlined />}
        {status === 'RUNNING' && <ReloadOutlined spin />}
        {status === 'QUEUED' && <ClockCircleOutlined />}
      </span>

      <div className="body">
        <div className="title">
          {status === 'QUEUED' && t('REPORTS.CATEGORY_REPORT.BANNER.QUEUED_TITLE', { count: total })}
          {status === 'RUNNING' && t('REPORTS.CATEGORY_REPORT.BANNER.RUNNING_TITLE', { done, total })}
          {status === 'FAILED' && t('REPORTS.CATEGORY_REPORT.BANNER.FAILED_TITLE', { failed, total })}
        </div>
        <div className="text">
          {status === 'QUEUED' && t('REPORTS.CATEGORY_REPORT.BANNER.QUEUED_TEXT')}
          {status === 'RUNNING' &&
            t('REPORTS.CATEGORY_REPORT.BANNER.RUNNING_TEXT', { date: calculatedAtLabel || '—' })}
          {status === 'FAILED' && t('REPORTS.CATEGORY_REPORT.BANNER.FAILED_TEXT', { done: total - failed })}
        </div>
        {status === 'RUNNING' && (
          <div className="bar">
            <div className="fill" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>

      <div className="actions">
        {status === 'FAILED' && (
          <Button size="small" danger onClick={onRetry}>
            {t('GLOBAL.RETRY')}
          </Button>
        )}
        {status !== 'RUNNING' && (
          <Button size="small" type="text" onClick={onDismiss}>
            {t('GLOBAL.CLOSE')}
          </Button>
        )}
      </div>
    </div>
  );
};

export default styled(RecalculationBanner)`
  margin: 14px 18px 0;
  border-radius: 10px;
  padding: 11px 13px;
  display: flex;
  align-items: flex-start;
  gap: 11px;
  border: 1px solid #eaecf0;
  background: #f9fafb;

  &.progress {
    background: #f4fbf7;
    border-color: #cdebd9;

    .icon {
      color: #00a651;
    }
  }

  &.danger {
    background: #fdf3f1;
    border-color: #f6cfc8;

    .icon {
      color: #ed6e5d;
    }

    .title {
      color: #c4483a;
    }
  }

  .icon {
    font-size: 14px;
    margin-top: 2px;
    color: #51657a;
  }

  .body {
    flex: 1;
    min-width: 0;
  }

  .title {
    font-size: 13px;
    font-weight: 600;
    color: #1f2c3d;
  }

  .text {
    font-size: 12.5px;
    color: #51657a;
    margin-top: 2px;
    line-height: 1.45;
  }

  .bar {
    margin-top: 9px;
    height: 4px;
    border-radius: 999px;
    background: rgba(31, 44, 61, 0.08);
    overflow: hidden;
    max-width: 460px;

    .fill {
      height: 100%;
      border-radius: 999px;
      background: #00a651;
      transition: width 300ms ease;
    }
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
  }
`;
