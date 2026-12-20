import React, { FC, useEffect, useRef, useState } from 'react';
import colors from '@/styles/colors';
import styled, { keyframes } from 'styled-components';
import Icon from '@/components/icon/Icon';
import { Modal, notification, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { dispatchRebuildSmartAnalytics, getRebuildSmartAnalyticsStatus, getRebuildSmartAnalyticsInfo } from '../api';

type RefreshProps = {
  className?: string;
};

const POLL_INTERVAL_MS = 4000;
const IN_PROGRESS_KEY = 'smart-analytics-rebuild-in-progress';
const DONE_KEY = 'smart-analytics-rebuild-done';

const Refresh: FC<RefreshProps> = ({ className }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [running, setRunning] = useState(false);
  const pollRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
    },
    [],
  );

  const stopPolling = () => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  const pollUntilFinished = (batchId: string) => {
    pollRef.current = window.setInterval(async () => {
      try {
        const status = await getRebuildSmartAnalyticsStatus(batchId);
        if (status.finished || status.cancelled) {
          stopPolling();
          setRunning(false);
          notification.close(IN_PROGRESS_KEY);
          await queryClient.invalidateQueries();
          notification.success({
            key: DONE_KEY,
            message: t('smart-analytics.REBUILD.DONE_TITLE'),
            description: t('smart-analytics.REBUILD.DONE_DESCRIPTION'),
            duration: 6,
          });
        }
      } catch {
        // Erreur transitoire de status : on continue a poller.
      }
    }, POLL_INTERVAL_MS);
  };

  const runRebuild = async () => {
    setRunning(true);
    try {
      const { batchId, totalJobs, accountsCount, count, maxPerDay } = await dispatchRebuildSmartAnalytics();
      notification.info({
        key: IN_PROGRESS_KEY,
        message: t('smart-analytics.REBUILD.IN_PROGRESS_TITLE'),
        description: t('smart-analytics.REBUILD.IN_PROGRESS_DESCRIPTION', {
          accounts: accountsCount,
          jobs: totalJobs,
          count,
          maxPerDay,
        }),
        duration: 0,
      });
      pollUntilFinished(batchId);
    } catch (error: any) {
      setRunning(false);
      const reason = error?.response?.reason ?? error?.data?.reason;
      const message = error?.response?.message ?? error?.data?.message;

      if (reason === 'already_running') {
        notification.warning({
          message: t('smart-analytics.REBUILD.ALREADY_RUNNING_TITLE'),
          description: t('smart-analytics.REBUILD.ALREADY_RUNNING_DESCRIPTION'),
        });
      } else if (reason === 'daily_limit_reached') {
        notification.warning({
          message: t('smart-analytics.REBUILD.LIMIT_TITLE'),
          description: t('smart-analytics.REBUILD.LIMIT_DESCRIPTION'),
        });
      } else {
        notification.error({
          message: t('smart-analytics.REBUILD.ERROR_TITLE'),
          description: message ?? t('smart-analytics.REBUILD.ERROR_DESCRIPTION'),
        });
      }
    }
  };

  const handleClick = async () => {
    if (running) return;

    let remaining = '?';
    let max = 5;
    try {
      const info = await getRebuildSmartAnalyticsInfo();
      if (info.isActive) {
        notification.warning({
          message: t('smart-analytics.REBUILD.ALREADY_RUNNING_TITLE'),
          description: t('smart-analytics.REBUILD.ALREADY_RUNNING_DESCRIPTION'),
        });
        return;
      }
      remaining = String(info.remaining);
      max = info.maxPerDay;
      if (info.remaining <= 0) {
        notification.warning({
          message: t('smart-analytics.REBUILD.LIMIT_TITLE'),
          description: t('smart-analytics.REBUILD.LIMIT_DESCRIPTION'),
        });
        return;
      }
    } catch {
      // Si /info echoue on continue : la confirmation marche, le POST validera.
    }

    Modal.confirm({
      title: t('smart-analytics.REBUILD.CONFIRM_TITLE'),
      content: t('smart-analytics.REBUILD.CONFIRM_DESCRIPTION', { remaining, max }),
      okText: t('smart-analytics.REBUILD.CONFIRM_OK'),
      cancelText: t('smart-analytics.REBUILD.CONFIRM_CANCEL'),
      // Fire-and-forget : ne pas retourner la Promise sinon antd attend qu'elle
      // resolve avant de fermer la modal (UX cassee, le user voit un spinner).
      onOk: () => {
        void runRebuild();
      },
    });
  };

  return (
    <Tooltip title={t('smart-analytics.REBUILD.TOOLTIP')}>
      <button type={'button'} className={className} onClick={handleClick} disabled={running}>
        <span className={running ? 'icon spinning' : 'icon'}>
          <Icon icon={['fas', 'arrows-rotate']} />
        </span>
      </button>
    </Tooltip>
  );
};

const spin = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

const RefreshStyled = styled(Refresh)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border-radius: 8px;
  background-color: white;
  border: 1px solid ${colors.greyLight};
  color: #6b7280;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover:not(:disabled) {
    color: ${colors.green};
    border-color: ${colors.green};
  }

  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
    color: ${colors.green};
  }

  .icon {
    display: inline-flex;
    font-size: 14px;
    line-height: 1;
  }

  .icon.spinning {
    animation: ${spin} 1s linear infinite;
  }
`;

export default RefreshStyled;
