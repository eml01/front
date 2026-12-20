import Icon from '@/components/icon/Icon';
import { useAppState } from '@/hooks/use-app-state';
import DisplayNameColumn from '@/pages/app/components/DisplayNameColumn';
import { USER_ROLES } from '@/types/user-role.model';
import { IUser } from '@/types/user.model';
import { faBan, faCircleCheck, faCircleXmark } from '@fortawesome/free-solid-svg-icons';
import { Button, Tooltip } from 'antd';
import moment from 'moment/moment';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import { IVacationRequest } from '../index';

export const useVacationRequestTable = (
  userRecordId: string | undefined,
  onSelectRequestChange: (selectRequest: IVacationRequest) => void,
  statusFilter: string = 'PENDING',
) => {
  const [columns, setColumns] = useState<any[]>([]);
  const { t } = useTranslation();
  const { activeDepartment, users, inactiveUsers } = useAppState();
  const usersByRecordId = useMemo(() => {
    const map = new Map<string, IUser>();
    [...(users || []), ...(inactiveUsers || [])].forEach((u) => {
      if (u.recordId) map.set(String(u.recordId), u);
    });
    return map;
  }, [users, inactiveUsers]);
  const history = useHistory();
  const isAdmin = activeDepartment?.role === 'ADMIN' || activeDepartment?.role === USER_ROLES.ADMIN;

  useEffect(() => {
    setColumns([
      ...(!userRecordId
        ? [
            {
              title: t('GLOBAL.NAME'),
              dataIndex: 'displayName',
              sorter: (a: IVacationRequest, b: IVacationRequest) =>
                a.user.displayName?.localeCompare(b.user.displayName || ''),
              render: (_text: string, record: IVacationRequest) => (
                <DisplayNameColumn
                  style={{ cursor: 'pointer', textDecoration: 'underline' }}
                  className="clickable"
                  user={record.user}
                  onClick={() => history.push(`/app/team/collaborators/${record.user.recordId}/dashboard`)}
                />
              ),
            },
            ...(isAdmin
              ? [
                  {
                    title: t('GLOBAL.MANAGER'),
                    dataIndex: 'manager',
                    sorter: (a: IVacationRequest, b: IVacationRequest) =>
                      (a.manager?.displayName ?? '').localeCompare(b.manager?.displayName ?? ''),
                    render: (_text: string, record: IVacationRequest) => {
                      if (!record.manager) return '—';
                      const showManagerDecisionIcon = statusFilter === 'ACCEPTED' || statusFilter === 'DECLINED';
                      if (!showManagerDecisionIcon) {
                        return (
                          <DisplayNameColumn
                            style={{ cursor: 'pointer', textDecoration: 'underline' }}
                            user={record.manager}
                            onClick={() =>
                              history.push(`/app/team/collaborators/${record.manager!.recordId}/dashboard`)
                            }
                          />
                        );
                      }
                      const decision = record.managerDecision;
                      const isPending = decision !== 'ACCEPTED' && decision !== 'DECLINED';
                      const managerIcon =
                        decision === 'ACCEPTED' ? faCircleCheck : decision === 'DECLINED' ? faCircleXmark : faBan;
                      const tooltipKey =
                        decision === 'ACCEPTED'
                          ? 'VACATION_REQUESTS.MANAGER_DECISION_ACCEPTED'
                          : decision === 'DECLINED'
                          ? 'VACATION_REQUESTS.MANAGER_DECISION_DECLINED'
                          : 'VACATION_REQUESTS.MANAGER_NO_DECISION';
                      return (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <Tooltip title={t(tooltipKey)}>
                            <span>
                              <Icon
                                icon={managerIcon}
                                style={{
                                  color: isPending
                                    ? '#999'
                                    : decision === 'ACCEPTED'
                                    ? 'var(--success-color, #52c41a)'
                                    : 'var(--error-color, #ff4d4f)',
                                }}
                              />
                            </span>
                          </Tooltip>
                          <DisplayNameColumn
                            style={{ cursor: 'pointer', textDecoration: 'underline' }}
                            user={record.manager}
                            onClick={() =>
                              history.push(`/app/team/collaborators/${record.manager!.recordId}/dashboard`)
                            }
                          />
                        </span>
                      );
                    },
                  },
                ]
              : []),
          ]
        : []),
      {
        title: t('GLOBAL.PERIOD'),
        dataIndex: 'period',
        sorter: (a: IVacationRequest, b: IVacationRequest) => a.start - b.start,
        render: (text: any, record: IVacationRequest) => {
          const { start, end, fullDay } = record || {};
          return fullDay
            ? `${moment.unix(start).format('L')} - ${moment.unix(end).format('L')}`
            : `${moment.unix(start).format('L')} ${moment.unix(start).format('HH:mm')}-${moment
                .unix(end)
                .format('HH:mm')}`;
        },
      },
      {
        title: t('GLOBAL.TYPE'),
        dataIndex: ['dayoffType', 'name'],
        sorter: (a: IVacationRequest, b: IVacationRequest) => a.dayoffType.name.localeCompare(b.dayoffType.name),
      },
      {
        title: t('GLOBAL.FILES'),
        dataIndex: 'files',
        sorter: (a: IVacationRequest, b: IVacationRequest) => a.files?.length - b.files?.length,
        render: (text: any, record: IVacationRequest) => {
          return record.files?.length ? t('GLOBAL.YES') : t('GLOBAL.NO');
        },
      },
      {
        title: t('VACATION_REQUESTS.CREATED'),
        dataIndex: 'created',
        sorter: (a: IVacationRequest, b: IVacationRequest) => moment.unix(a.created).isBefore(moment.unix(b.created)),
        render: (text: any, record: IVacationRequest) => {
          return `${moment.tz(moment.unix(record.created), activeDepartment?.timezone!).format('L HH:mm')}`;
        },
      },
      {
        title: t('GLOBAL.STATUS'),
        dataIndex: 'status',
        render: (text: any, record: IVacationRequest) => {
          const statusLabel = t(
            record.status === 'PENDING' ? `GLOBAL.${record.status}` : `GLOBAL.${record.status}_FEMININE`,
          );
          const isAcceptedOrDeclined = record.status === 'ACCEPTED' || record.status === 'DECLINED';
          const admin = record.admin_id ? usersByRecordId.get(String(record.admin_id)) : undefined;
          const adminDisplayName =
            admin?.displayName ?? ([admin?.firstname, admin?.lastname].filter(Boolean).join(' ') || null);
          return (
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span>{statusLabel}</span>
              {isAcceptedOrDeclined && admin && adminDisplayName && (
                <span style={{ fontSize: 11, color: '#8c8c8c' }}>
                  {t('VACATION_REQUESTS.BY_PREFIX')}
                  <span
                    role="button"
                    tabIndex={0}
                    style={{ cursor: 'pointer', textDecoration: 'underline' }}
                    className="clickable"
                    onClick={() =>
                      admin.recordId && history.push(`/app/team/collaborators/${admin.recordId}/dashboard`)
                    }
                    onKeyDown={(e) =>
                      e.key === 'Enter' &&
                      admin.recordId &&
                      history.push(`/app/team/collaborators/${admin.recordId}/dashboard`)
                    }
                  >
                    {adminDisplayName}
                  </span>
                </span>
              )}
            </span>
          );
        },
      },
      {
        dataIndex: 'actions',
        align: 'right',
        render: (text: any, record: IVacationRequest) => {
          return (
            <>
              {record.files && record.files.length > 0 && (
                <Tooltip overlay={t('VACATION_REQUESTS.REQUEST_INCLUDES_FILES')}>
                  <i className="icon-doc-text-inv" style={{ marginRight: 5 }} />
                </Tooltip>
              )}
              <Button type="primary" onClick={() => onSelectRequestChange(record)}>
                {t('GLOBAL.DETAIL')}
              </Button>
            </>
          );
        },
      },
    ]);
  }, [activeDepartment, userRecordId, history, t, isAdmin, statusFilter, usersByRecordId]);

  return { columns };
};
