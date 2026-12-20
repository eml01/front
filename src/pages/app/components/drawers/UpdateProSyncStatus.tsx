import { UpdateProIcon } from '@/components/custom-icons';
import { useAppState } from '@/hooks/use-app-state';
import { useSyncSingleShiftWithUpdatePro, useUpdateProShiftSyncStatus } from '@/pages/app/hours/manage/hooks';
import colors from '@/styles/colors';
import { convertUtcToTimezoneDateAndTime } from '@/utils';
import { Alert, Button, Spin, Tag, message } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

type UpdateProSyncStatusProps = {
  shiftId: string;
  published: boolean;
};

// `rejected` is excluded on purpose: there the stored message is UpdatePro's own reason for refusing.
const REASONS_WITHOUT_USEFUL_DETAIL = [
  'employee_not_linked',
  'cost_center_missing',
  'function_missing',
  'shift_in_past',
  'unavailable',
  'auth_failed',
];

const UpdateProSyncStatus = ({ shiftId, published }: UpdateProSyncStatusProps) => {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const { activeDepartment } = useAppState();
  const { updateProSyncStatus, loading } = useUpdateProShiftSyncStatus(shiftId, !!shiftId);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const stripWrappingQuotes = (value?: string | null): string => {
    if (!value) {
      return '';
    }

    return value.replace(/^["']+|["']+$/g, '').trim();
  };

  const syncErrorMessage = (error: unknown): string => {
    const typedError = error as {
      status?: number;
      response?: { errors?: Record<string, string[] | string> };
    };

    if (typedError?.status === 400) {
      return t('schedule.shift-drawer.update-pro.company-not-configured');
    }

    if (typedError?.status === 422) {
      const shiftErrors = typedError?.response?.errors?.[shiftId];

      return (
        stripWrappingQuotes(Array.isArray(shiftErrors) ? shiftErrors.join(' ') : shiftErrors) ||
        t('schedule.shift-drawer.update-pro.failed')
      );
    }

    return t('schedule.shift-drawer.update-pro.failed');
  };

  const { sync, isSyncing } = useSyncSingleShiftWithUpdatePro(shiftId, {
    onSuccess: () => message.success(t('schedule.shift-drawer.update-pro.sync-success')),
    onError: (error) => setInlineError(syncErrorMessage(error)),
  });

  const status = updateProSyncStatus?.syncStatus;
  const isSynced = status === 'synced';
  const isNotSynced = !!updateProSyncStatus && !isSynced;

  const handleSync = () => {
    setInlineError(null);
    sync();
  };

  const framedLabel = (): string => {
    const fallback = t('schedule.shift-drawer.update-pro.reason.unknown');
    const reason = updateProSyncStatus?.failureReason;

    if (!reason) {
      return fallback;
    }

    return t(`schedule.shift-drawer.update-pro.reason.${reason}`, { defaultValue: fallback });
  };

  const framedDetail = (): string | undefined => {
    if (inlineError) return inlineError;

    const reason = updateProSyncStatus?.failureReason;
    if (reason && REASONS_WITHOUT_USEFUL_DETAIL.includes(reason)) return undefined;

    return stripWrappingQuotes(updateProSyncStatus?.lastError) || undefined;
  };

  return (
    <div className={'extra-info-wrapper'}>
      <div className={'extra-info-header-wrapper'} style={{ cursor: 'default' }}>
        <h4 className={'title'}>
          <UpdateProIcon width={'14px'} height={'14px'} backgroundColor={isNotSynced ? colors.red : undefined} />{' '}
          {t('schedule.shift-drawer.update-pro.title')}
        </h4>
      </div>
      <div className={'shyft-info-wrapper show update-pro-sync-status'}>
        {loading ? (
          <Spin size={'small'} />
        ) : isSynced ? (
          <span>
            <Tag color={'green'}>{t('schedule.shift-drawer.update-pro.synced')}</Tag>
            {updateProSyncStatus?.syncedAt && (
              <span className={'extra-info-field'}>
                {t('schedule.shift-drawer.update-pro.synced-at', {
                  date: convertUtcToTimezoneDateAndTime(updateProSyncStatus.syncedAt, activeDepartment, 'L HH:mm'),
                })}
              </span>
            )}
          </span>
        ) : isNotSynced ? (
          <div>
            <Alert type={'warning'} showIcon message={framedLabel()} description={framedDetail()} />
            {published ? (
              <Button size={'small'} loading={isSyncing} onClick={handleSync} style={{ marginTop: 8 }}>
                {t('schedule.shift-drawer.update-pro.retry')}
              </Button>
            ) : (
              <span className={'extra-info-field'} style={{ display: 'block', marginTop: 8 }}>
                {t('schedule.shift-drawer.update-pro.unpublished-after-failure')}
              </span>
            )}
          </div>
        ) : (
          <div>
            <span>
              <Tag>{t('schedule.shift-drawer.update-pro.not-synced')}</Tag>
              {published ? (
                <Button size={'small'} loading={isSyncing} onClick={handleSync}>
                  {t('schedule.shift-drawer.update-pro.sync')}
                </Button>
              ) : (
                <span className={'extra-info-field'}>{t('schedule.shift-drawer.update-pro.publish-to-sync')}</span>
              )}
            </span>
            {inlineError && <Alert type={'warning'} showIcon message={inlineError} style={{ marginTop: 8 }} />}
          </div>
        )}
      </div>
    </div>
  );
};

export default UpdateProSyncStatus;
