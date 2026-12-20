import { useAppState } from '@/hooks/use-app-state';
import { useWindowSize } from '@/hooks/use-window-size';
import ManagedAgencyBadges from '@/pages/app/components/ManagedAgencyBadges';
import { default as Colors, default as colors } from '@/styles/colors';
import { IDepartment } from '@/types/department.model';
import { IUser } from '@/types/user.model';
import { minutesToHoursAndOrMinutes } from '@/utils';
import { Avatar } from 'antd';
import getSymbolFromCurrency from 'currency-symbol-map';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { InitialStateType } from '../redux/store';
import UserShiftRightClick from './UserShiftRightClick';
import { RandstadIcon, TempoTeamIcon, UpdateProIcon } from '@/components/custom-icons';
import { getInterimProvider, isManagedByAgency } from '@/utils';

interface Props {
  baseClassName: string;
  className?: string;
  children?: any;
  user: IUser;
  totalPrice: number;
  totalMinutes: number;
  activeSection?: string;
  activeDepartment?: IDepartment;
  showSkillInsteadOfStatus?: boolean;
}

const UserShiftRow: React.FC<Props> = ({
  baseClassName,
  className,
  children,
  user,
  totalPrice,
  totalMinutes,
  activeSection,
  activeDepartment,
  showSkillInsteadOfStatus,
}) => {
  const {
    showDetails,
    showShifts,
    showAbsences,
    showOtherDepartments,
    filterOptions,
    picker,
    filteredShiftsByUsers,
  } = useSelector(
    ({
      showDetails,
      showShifts,
      showAbsences,
      showOtherDepartments,
      filterOptions,
      picker,
      filteredShiftsByUsers,
    }: InitialStateType) => ({
      showDetails,
      showShifts,
      showAbsences,
      showOtherDepartments,
      filterOptions,
      picker,
      filteredShiftsByUsers,
    }),
    shallowEqual,
  );

  const {
    t,
    i18n: { language },
  } = useTranslation(undefined, { useSuspense: true });
  const { windowSize } = useWindowSize();

  const {
    displayName,
    lastname,
    firstname,
    recordId: userRecordId,
    picture,
    initials,
    maxWeekMinutes,
    totalMinutes: globalTotalMinutes,
    price: globalTotalPrice,
    ay_sync,
    update_pro_sync,
  } = user;

  const weekMinutesDifference = globalTotalMinutes! - maxWeekMinutes!;
  const positiveDifference = weekMinutesDifference > 0;
  // A worker supplied by an interim agency has no weekly contract with this
  // client, so the max and the remaining balance are meaningless here: show
  // the planned total only.
  const isAgencyWorker = isManagedByAgency(user);
  const shiftsByUser = filteredShiftsByUsers.find((shiftsByUser) => shiftsByUser.user?.recordId === userRecordId)!;

  const { users, inactiveUsers, features } = useAppState();
  const interimProvider = getInterimProvider(features);

  const fullUser = [...users, ...inactiveUsers].find((u) => u.recordId === userRecordId);

  return (
    <div className={`${baseClassName} ${className}`} key={`sgi_${userRecordId}`}>
      <UserShiftRightClick shiftsByUser={shiftsByUser} picker={picker}>
        <div
          className="left"
          style={{
            borderLeftColor: showSkillInsteadOfStatus ? user?.skills?.[0]?.background : user?.userType?.background,
            padding: '6px 15px 0',
            width: windowSize.innerWidth > 900 ? 210 : 150,
          }}
        >
          <div className="user-info">
            {windowSize.innerWidth > 900 && (
              <div className="left no-print">
                <Avatar src={picture}>{`${initials!}`}</Avatar>
              </div>
            )}
            <div className="right">
              <Link to={`/app/team/collaborators/${userRecordId}`} className="name">
                {windowSize.innerWidth > 900 ? displayName : `${firstname?.charAt(0)}. ${lastname}`}
                <ManagedAgencyBadges agencies={user.managedAgencies} size={12} />
              </Link>
              {showSkillInsteadOfStatus && user?.skills?.[0]?.name ? (
                <span style={{ fontSize: 11, marginTop: -3, color: colors.grey }}>{user?.skills?.[0]?.name}</span>
              ) : (
                <span style={{ fontSize: 11, marginTop: -3, color: colors.grey }}>{user?.userType?.name}</span>
              )}
              {showDetails && (
                <span className="role">
                  {ay_sync && <i className="icon-ay_icon" style={{ color: colors.ayBrand }} />}
                  {activeDepartment?.up_core && update_pro_sync && <UpdateProIcon width={'13px'} style={{ margin: '0 3px' }} />}
                  {fullUser?.randstad_sync && interimProvider === 'randstad' && <RandstadIcon width={'13px'} height={'13px'} style={{ margin: '0 3px' }} />}
                  {fullUser?.randstad_sync && interimProvider === 'tempoteam' && <TempoTeamIcon width={'13px'} height={'13px'} style={{ margin: '0 3px' }} />}
                  {/* {showSkillInsteadOfStatus ? user?.skills?.[0]?.name : user?.userType?.name} */}
                  {!isAgencyWorker && !!activeDepartment?.scheduleParams?.sidebarCounters && !!globalTotalMinutes && fullUser && (
                    <span style={{ color: colors.orange, marginLeft: ay_sync ? 5 : 0 }}>
                      {fullUser.hrHoursWeek ? `${fullUser.hrHoursWeek}${t('GLOBAL.HOURS_SHORT')}` : ''}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
          {windowSize.innerWidth > 900 && showDetails === true && (
            <React.Fragment>
              {!activeDepartment?.scheduleParams?.sidebarCounters && globalTotalMinutes! > 0 && (
                <div className="statistics no-print">
                  <span className={`tag ${!isAgencyWorker && positiveDifference ? 'red' : 'blue'}`}>
                    {minutesToHoursAndOrMinutes(globalTotalMinutes!)}{' '}
                    {globalTotalPrice! > 0 && (
                      <React.Fragment>
                        -{' '}
                        {new Intl.NumberFormat('en-US', {
                          style: 'currency',
                          currency: activeDepartment?.currency || 'EUR',
                        })
                          .format(Number(globalTotalPrice))
                          .slice(Number(globalTotalPrice) < 0 ? 2 : 1)
                          .replace(/[,\.]/g, (match) => (match === ',' ? '.' : ','))
                          .replace(/(?:\.(?:00)+|,(?:00)+)$/, '') || '-'}{' '}
                        {getSymbolFromCurrency(activeDepartment?.currency || 'EUR')}
                      </React.Fragment>
                    )}
                  </span>
                  {!isAgencyWorker && picker === 'week' && maxWeekMinutes! > 0 && weekMinutesDifference !== 0 && (
                    <React.Fragment>
                      <span className={`tag indicator ${positiveDifference ? 'red' : 'blue'}`}>
                        {positiveDifference && '+'}
                        {minutesToHoursAndOrMinutes(weekMinutesDifference)}
                      </span>
                      <span className={`tag blue-light`}>{minutesToHoursAndOrMinutes(maxWeekMinutes!)}</span>
                    </React.Fragment>
                  )}
                </div>
              )}
              {(!!activeSection || showOtherDepartments || !showAbsences || !showShifts || !!filterOptions?.length) &&
                totalMinutes! > 0 &&
                totalPrice !== globalTotalPrice && (
                  <div className="statistics no-print">
                    <span className="tag local">
                      {minutesToHoursAndOrMinutes(totalMinutes!)}{' '}
                      {totalPrice > 0 && (
                        <React.Fragment>
                          -{' '}
                          {new Intl.NumberFormat('en-US', {
                            style: 'currency',
                            currency: activeDepartment?.currency || 'EUR',
                          })
                            .format(Number(totalPrice))
                            .slice(Number(totalPrice) < 0 ? 2 : 1)
                            .replace(/[,\.]/g, (match) => (match === ',' ? '.' : ','))
                            .replace(/(?:\.(?:00)+|,(?:00)+)$/, '') || '-'}
                          €
                        </React.Fragment>
                      )}
                    </span>
                  </div>
                )}
            </React.Fragment>
          )}
        </div>
      </UserShiftRightClick>
      <div className="right">{children}</div>
    </div>
  );
};

const UserShiftRowStyled = styled(React.memo(UserShiftRow))`
  @media print {
    position: relative;
    page-break-inside: avoid;
  }

  transition: background 500ms;

  &:hover {
    background: #fafafa;
  }

  > .left {
    border-left: 6px solid transparent;
  }

  .user-info {
    display: flex;
    padding-bottom: 5px;

    > .left {
      padding-right: 9px;
    }

    > .right {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;

      span,
      a {
        font-weight: 500;
        display: block;

        &.name,
        &.role {
          display: flex;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          max-width: 140px;
          flex-wrap: wrap;
        }

        &.name {
          color: ${Colors.blue};
          font-size: 12px;
        }
        &.role {
          font-size: 10px;
          color: ${Colors.grey};
        }
      }
    }
  }

  .statistics {
    padding: 2px 0;
    display: flex;
    align-items: center;
    justify-content: center;

    .tag {
      border-radius: 3px;
      padding: 2px 3px;
      font-size: 12px;
      display: inline-block;
      line-height: 12px;
      font-size: 10px;
      &:nth-child(n + 2) {
        margin-left: 3px;
      }
      &.blue:not(.indicator) {
        background: ${colors.bluePastel};
        color: white;
      }
      &.red:not(.indicator) {
        background: ${colors.red};
        color: white;
      }
      &.blue.indicator {
        background: rgba(0, 0, 0, 0.14);
        color: ${colors.bluePastel};
      }
      &.red.indicator {
        background: rgba(0, 0, 0, 0.14);
        color: ${colors.red};
      }
    }

    .tag.local {
      color: ${colors.grey};
      margin: 0;
      border: 1px solid ${colors.grey};
      border-radius: 3px;
      padding: 2px 3px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      max-width: 180px;
    }
  }
`;

export default UserShiftRowStyled;
