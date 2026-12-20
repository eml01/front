import React, { useEffect, useState } from 'react';
import { Button, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { ISwapShiftUser } from '@/types/swap-shift/user.model';
import { ISwapShift } from '@/types/swap-shift/swap-shift.model';

export const useShiftSwapDetailTable = (
  swapShift: ISwapShift,
  approved: ISwapShiftUser | undefined,
  approveLoading: boolean,
  onApprove: (swapShiftRequestId: string) => void,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.COLLABORATOR'),
        dataIndex: 'name',
        render: (text: string, record: ISwapShiftUser) => {
          return <span>{record.name || `${record.first_name} ${record.last_name}`}</span>;
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'status',
        render: (text: string, record: ISwapShiftUser) => {
          if (record.admin_approved_at) {
            return (
              <div className="badge admin-approved">
                <span>{t('SWAP_SHIFT.STATUSES.ADMIN_APPROVED')}</span>
              </div>
            );
          }

          if (!record.user_approved_at && !record.user_denied_at) {
            if (!swapShift.swapShift.active || approved) {
              return (
                <div className="badge user-not-replied">
                  <span>{t('SWAP_SHIFT.STATUSES.USER_NOT_REPLIED')}</span>
                </div>
              );
            }
            return (
              <div className="badge user-waiting">
                <span>{t('SWAP_SHIFT.STATUSES.USER_WAITING')}</span>
              </div>
            );
          }

          if (record.user_approved_at) {
            return (
              <div className="badge user-approved">
                <span>{t('SWAP_SHIFT.STATUSES.USER_APPROVED')}</span>
              </div>
            );
          }

          if (record.user_denied_at) {
            return (
              <div className="badge user-denied">
                <span>{t('SWAP_SHIFT.STATUSES.USER_DENIED')}</span>
              </div>
            );
          }
        },
      },
      {
        title: t('GLOBAL.COST'),
        dataIndex: 'cost',
        render: (text: string, record: ISwapShiftUser) => {
          return <span>{record.hourly_rate || '-'}</span>;
        },
      },
      {
        title: t('SWAP_SHIFT.COLUMNS.QUARTER_WORKED_HOURS'),
        dataIndex: 'quarter_hours',
        render: (text: string, record: ISwapShiftUser) => {
          return <span>{minutesToHoursAndOrMinutes(Number(record.worktime_trimester)) || '-'}</span>;
        },
      },
      {
        title: t('SWAP_SHIFT.COLUMNS.MONTHLY_WORKED_HOURS'),
        dataIndex: 'monthly_hours',
        render: (text: string, record: ISwapShiftUser) => {
          return <span>{minutesToHoursAndOrMinutes(Number(record.worktime_month)) || '-'}</span>;
        },
      },
      {
        title: t('GLOBAL.APPROVE'),
        dataIndex: 'approve',
        render: (text: string, record: ISwapShiftUser) => {
          if (!approved && !record.admin_approved_at && swapShift.swapShift.active) {
            return (
              <Tooltip overlay={<span>{t('GLOBAL.APPROVE')}</span>}>
                <Button
                  type="primary"
                  onClick={() => onApprove(record.id)}
                  loading={swapShift.swapShift.id === record.swap_shift_id && approveLoading}
                  disabled={approveLoading}
                >
                  <i className="icon-ok" />
                </Button>
              </Tooltip>
            );
          }
        },
      },
    ]);
  }, [swapShift, approved, approveLoading]);

  return { columns };
};
