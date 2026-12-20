import React, { useEffect, useState } from 'react';
import moment from 'moment/moment';
import colors from '@/styles/colors';
import Shift from '../components/Shift';
import Actions from '../components/Actions';
import { Tooltip } from 'antd';
import { useHistory } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { ISwapShift } from '@/types/swap-shift/swap-shift.model';
import { ISwapShiftFilter } from '@/types/swap-shift/filter.model';

export const useShiftSwapTable = (
  filter: ISwapShiftFilter,
  swapShifts: ISwapShift[],
  setSwapShifts: React.Dispatch<React.SetStateAction<ISwapShift[]>>,
  setActiveSwapShift: React.Dispatch<React.SetStateAction<ISwapShift | null>>,
  setModalSwapShiftDetailsVisible: React.Dispatch<React.SetStateAction<boolean>>,
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const history = useHistory();
  const { activeSection, activeDepartment } = useAppState();

  useEffect(() => {
    setColumns([
      {
        title: t('GLOBAL.FROM'),
        dataIndex: 'swapShift',
        render: (text: string, record: ISwapShift) => {
          return (
            <button
              style={{ textDecorationLine: 'underline' }}
              onClick={() => history.push(`/app/team/collaborators/${record.swapShift.profile.record_id}`)}
            >
              {record.swapShift.profile.name ||
                `${record.swapShift.profile.first_name} ${record.swapShift.profile.last_name}`}
            </button>
          );
        },
      },
      {
        title: t('SWAP_SHIFT.COLUMNS.REQUEST_DATE'),
        dataIndex: 'date',
        sorter: (a: ISwapShift, b: ISwapShift) =>
          moment(a.swapShift.created_at).unix() - moment(b.swapShift.created_at).unix(),
        render: (text: string, record: ISwapShift) => {
          return moment(record.swapShift.created_at).format('L HH:mm');
        },
      },
      {
        title: t('GLOBAL.SHIFT'),
        dataIndex: 'shift',
        width: 250,
        render: (text: string, record: ISwapShift) => {
          return <Shift shift={record.shift} department={activeDepartment!} section={activeSection} />;
        },
      },
      {
        title: t('GLOBAL.TO'),
        dataIndex: 'collaborators',
        render: (text: string, record: ISwapShift) => {
          const approved = record.swapShift.users.find((user) => user.admin_approved_at);
          return (
            <>
              {record.swapShift.users.map((user) => {
                let badge: any = null;
                if (!record.swapShift.active || approved) {
                  badge = (
                    <Tooltip overlay={t('SWAP_SHIFT.STATUSES.USER_NOT_REPLIED')}>
                      <i className="icon-minus-circled" />
                    </Tooltip>
                  );
                } else {
                  badge = (
                    <Tooltip overlay={t('SWAP_SHIFT.STATUSES.USER_WAITING')}>
                      <i className="icon-arrows-cw" style={{ color: colors.orange }} />
                    </Tooltip>
                  );
                }

                if (user.user_approved_at) {
                  badge = (
                    <Tooltip overlay={t('SWAP_SHIFT.STATUSES.USER_APPROVED')}>
                      <i className="icon-ok-circled" style={{ color: colors.green }} />
                    </Tooltip>
                  );
                }

                if (user.user_denied_at) {
                  badge = (
                    <Tooltip overlay={t('SWAP_SHIFT.STATUSES.USER_DENIED')}>
                      <i className="icon-delete" style={{ color: colors.red }} />
                    </Tooltip>
                  );
                }

                return (
                  <div className="dual-cell">
                    <button
                      style={{ textDecorationLine: 'underline' }}
                      onClick={() => history.push(`/app/team/collaborators/${user.record_id}`)}
                    >
                      <i className="icon-right-circled" />
                      {user.name || `${user.first_name} ${user.last_name}`}
                      {badge}
                    </button>
                  </div>
                );
              })}
            </>
          );
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'status',
        render: (text: string, record: ISwapShift) => {
          return (
            <>
              {record.swapShift.users.map((user) => (
                <div className="dual-cell">
                  <span>{user.status || '-'}</span>
                </div>
              ))}
            </>
          );
        },
      },
      {
        title: t('SWAP_SHIFT.REASON'),
        dataIndex: 'reason',
        width: 200,
        render: (text: string, record: ISwapShift) => {
          return (
            <Tooltip placement="topLeft" overlay={<span>{record.swapShift.reason}</span>}>
              <p className="reason">{record.swapShift.reason}</p>
            </Tooltip>
          );
        },
      },
      {
        title: t('GLOBAL.ACTIONS'),
        dataIndex: 'actions',
        render: (text: string, record: ISwapShift) => {
          return (
            <Actions
              filter={filter}
              swapShift={record}
              swapShifts={swapShifts}
              setSwapShifts={setSwapShifts}
              setModalSwapShiftDetailsVisible={setModalSwapShiftDetailsVisible}
              setActiveSwapShift={setActiveSwapShift}
            />
          );
        },
      },
    ]);
  }, [filter, swapShifts, activeSection, activeDepartment]);

  return { columns };
};
