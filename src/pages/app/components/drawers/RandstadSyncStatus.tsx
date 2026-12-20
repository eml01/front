import { RandstadIcon, TempoTeamIcon } from '@/components/custom-icons';
import { useAppState } from '@/hooks/use-app-state';
import { syncShiftToRandstad } from '@/pages/app/components/api';
import { useRandstadShiftOrder } from '@/pages/app/components/hooks';
import colors from '@/styles/colors';
import { getInterimProvider } from '@/utils';
import { Alert, Button, Spin, Tag, message } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface RandstadSyncStatusProps {
  shiftId: string;
  published: boolean;
}

const RandstadSyncStatus = ({ shiftId, published }: RandstadSyncStatusProps) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { features } = useAppState();
  const { order, loading, refetch } = useRandstadShiftOrder(shiftId, !!shiftId);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const retryTimeoutRef = useRef<number | null>(null);

  // Clear any pending post-retry refetch timer if the drawer unmounts before it
  // fires, so refetch() isn't called on an unmounted component.
  useEffect(() => {
    return () => {
      if (retryTimeoutRef.current !== null) {
        window.clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  const provider = getInterimProvider(features);
  const status = order?.status;
  // An unpublished shift has no live order from the planner's point of view: the row
  // we read describes the previous publish, or an order being withdrawn after a
  // position/talent change. Reporting its status would claim the shift is sent,
  // awaiting confirmation or being removed when what it actually needs is a
  // republish — so those states only apply while the shift is published. Failures
  // stay visible either way, since they explain why the shift was unpublished.
  const isSynced = published && status === 'accepted';
  const isInProgress = published && (status === 'pending' || status === 'sent');
  const isBeingRemoved = published && (status === 'ready_for_delete' || status === 'deleted');
  const isFailed = status === 'failed' || status === 'rejected';
  // Randstad answered the last update with a rejection while the order itself stands:
  // the shift keeps the planner's values, Randstad still holds the previous version.
  const isUpdateRefused = order?.failureReason === 'update_refused' && (status === 'accepted' || status === 'sent');

  const workStatusLabel = (): string => {
    if (!order?.workStatus) {
      return '';
    }

    return t(`interim.sync-status.work-status.${order.workStatus}`, { defaultValue: order.workStatus });
  };

  const reasonLabel = (): string => {
    if (order?.failureReason) {
      const label = t(`interim.sync-status.reasons.${order.failureReason}`, { defaultValue: '' });
      if (label) {
        return label;
      }
    }

    return t('interim.sync-status.reasons.generic');
  };

  // An api_error carries whatever the upstream returned — a gateway fault, an HTML
  // error page, an exception message. None of it is for a planner, so only the
  // mapped label is shown. Randstad's own words on a rejection or a refusal are.
  const plannerReadableDetail = (): string | undefined => {
    if (order?.failureReason === 'api_error') {
      return undefined;
    }

    return order?.errorMessage || undefined;
  };

  const handleSync = async () => {
    setInlineError(null);
    setIsSyncing(true);

    try {
      const result = await syncShiftToRandstad(shiftId);
      message.success(result?.message || t('interim.sync-status.retry-queued'));
      // The sync runs async server-side, so wait a moment before refetching the
      // fresh order state rather than reading a stale row immediately. Clear any
      // prior pending timer first so repeated retries don't stack refetch timers.
      if (retryTimeoutRef.current !== null) {
        window.clearTimeout(retryTimeoutRef.current);
      }
      retryTimeoutRef.current = window.setTimeout(() => {
        refetch();
      }, 2000);
    } catch (error) {
      const typedError = error as { status?: number; response?: { message?: string } };

      if (typedError?.status === 409) {
        setInlineError(typedError.response?.message || t('interim.sync-status.reasons.generic'));

        return;
      }

      setInlineError(t('interim.sync-status.reasons.generic'));
    } finally {
      setIsSyncing(false);
    }
  };

  const providerIcon = (error: boolean) => {
    const icon =
      provider === 'tempoteam' ? (
        <TempoTeamIcon width={'14px'} height={'14px'} />
      ) : (
        <RandstadIcon width={'14px'} height={'14px'} />
      );

    if (!error) {
      return icon;
    }

    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: colors.red,
          borderRadius: 3,
          padding: 1,
        }}
      >
        {icon}
      </span>
    );
  };

  const retryButton = (label: string = t('interim.sync-status.retry')) => {
    if (published) {
      return (
        <Button size={'small'} loading={isSyncing} onClick={handleSync} style={{ marginTop: 8 }}>
          {label}
        </Button>
      );
    }

    return (
      <span className={'extra-info-field'} style={{ display: 'block', marginTop: 8 }}>
        {t('interim.sync-status.publish-to-sync')}
      </span>
    );
  };

  return (
    <div className={'extra-info-wrapper'}>
      <div className={'extra-info-header-wrapper'} style={{ cursor: 'default' }}>
        <h4 className={'title'}>
          {providerIcon(isFailed || isUpdateRefused)} {t('interim.sync-status.title')}
        </h4>
      </div>
      <div className={'shyft-info-wrapper show randstad-sync-status'}>
        {loading ? (
          <Spin size={'small'} />
        ) : isUpdateRefused ? (
          <div>
            <Alert
              type={'warning'}
              showIcon
              message={t('interim.sync-status.reasons.update_refused')}
              description={plannerReadableDetail()}
            />
            {retryButton(t('interim.sync-status.send-again'))}
          </div>
        ) : isSynced ? (
          <span>
            <Tag color={'green'}>{t('interim.sync-status.synced')}</Tag>
            {order?.workStatus && <span className={'extra-info-field'}>{workStatusLabel()}</span>}
          </span>
        ) : isInProgress ? (
          <span>
            <Tag>{t('interim.sync-status.sync-in-progress')}</Tag>
          </span>
        ) : isBeingRemoved ? (
          <span>
            <Tag>{t('interim.sync-status.being-removed')}</Tag>
          </span>
        ) : isFailed ? (
          <div>
            <Alert
              type={'warning'}
              showIcon
              message={reasonLabel()}
              description={plannerReadableDetail() !== reasonLabel() ? plannerReadableDetail() : undefined}
            />
            {retryButton()}
          </div>
        ) : (
          <div>
            <span>
              <Tag>{t('interim.sync-status.not-sent')}</Tag>
              {published ? (
                <Button size={'small'} loading={isSyncing} onClick={handleSync}>
                  {t('interim.sync-status.retry')}
                </Button>
              ) : (
                <span className={'extra-info-field'}>{t('interim.sync-status.publish-to-sync')}</span>
              )}
            </span>
          </div>
        )}
        {inlineError && <Alert type={'warning'} showIcon message={inlineError} style={{ marginTop: 8 }} />}
      </div>
    </div>
  );
};

export default RandstadSyncStatus;
