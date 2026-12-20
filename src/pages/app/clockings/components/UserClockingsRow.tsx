import Icon from '@/components/icon/Icon';
import ManagedAgencyBadges from '@/pages/app/components/ManagedAgencyBadges';
import AppContext from '@/pages/app/context';
import colors from '@/styles/colors';
import { IScheduleClocking } from '@/types/schedule-clocking.model';
import { IUser } from '@/types/user.model';
import { WEEKDAYS, isManagedByAgency, minutesToHoursAndOrMinutes } from '@/utils';
import { Avatar, Tooltip } from 'antd';
import moment, { Moment } from 'moment';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { INewClockingParams } from '../../reports/timesheets';
import { getTotalBreakMinutes, getWorkedMinutes } from '../utils';
import Clocking from './Clocking';
import CreateClockingPlaceholder from './CreateClockingPlaceholder';

interface Props {
  className?: string;
  user: IUser;
  /** Journees figees par le verrou de paie, cle Y-m-d. */
  lockedDays?: Record<string, boolean>;
  startDate: Moment;
  setActiveClocking: React.Dispatch<React.SetStateAction<IScheduleClocking | null>>;
  setNewClockingParams: React.Dispatch<React.SetStateAction<INewClockingParams>>;
  setDrawerClockingVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const UserClockingsRow: React.FC<Props> = ({
  className,
  user,
  lockedDays,
  startDate,
  setActiveClocking,
  setNewClockingParams,
  setDrawerClockingVisible,
}) => {
  const { t } = useTranslation();
  const history = useHistory();
  const {
    state: { activeDepartmentId, activeDepartment, users },
    dispatch,
  } = useContext(AppContext);
  const [activeDayPlaceholder, setActiveDayPlaceholder] = useState<string | null>(null);

  const weeklyWorkedMinutes = getWorkedMinutes(
    user.clockings,
    !!activeDepartment?.clockinParams?.paidClockinBreak,
    activeDepartment?.timezone,
  );
  const weeklyBreakMinutes = getTotalBreakMinutes(user.clockings, activeDepartment?.timezone);
  const hasClockings = (user.clockings?.length ?? 0) > 0;

  const onMouseEnter = (key: string) => {
    setActiveDayPlaceholder(key);
  };

  const onMouseLeave = () => {
    setActiveDayPlaceholder(null);
  };

  return (
    <div className={className}>
      <div className="left">
        <Avatar src={user.picture}>{user.initials}</Avatar>
        <div className="infos">
          <button onClick={() => history.push(`/app/team/collaborators/${user.recordId}`)}>
            {user.displayName}
            <ManagedAgencyBadges agencies={user.managedAgencies} size={12} />
          </button>
          {hasClockings && (
            <div className="tags">
              <Tooltip overlay={`${t('GLOBAL.WORKED')} / ${t('GLOBAL.CONTRACT')}`}>
                <div className="weekly">
                  <Icon icon={['far', 'clock']} />
                  <span className="worked">
                    {minutesToHoursAndOrMinutes(weeklyWorkedMinutes) || `0${t('GLOBAL.MINUTE_UNIT')}`}
                  </span>
                  {user.hrHoursWeek && !isManagedByAgency(user) ? (
                    <span className="contract">
                      /{user.hrHoursWeek}
                      {t('GLOBAL.HOURS_SHORT')}
                    </span>
                  ) : null}
                </div>
              </Tooltip>
              {weeklyBreakMinutes > 0 && (
                <Tooltip overlay={t('CLOCKINGS.TOTAL_BREAK_TIME')}>
                  <div className="weekly pause">
                    <Icon icon={['far', 'circle-pause']} />
                    <span>{minutesToHoursAndOrMinutes(weeklyBreakMinutes)}</span>
                  </div>
                </Tooltip>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="right">
        {WEEKDAYS.map((day, index) => {
          const date = startDate.clone().add(index, 'day');
          const today = date.format('YYYY-MM-DD') == moment().format('YYYY-MM-DD');
          const key = `${user.recordId}.${date.format('YYYY-MM-DD')}`;
          const locked = !!lockedDays?.[date.format('YYYY-MM-DD')];
          const clockings = user.clockings?.filter((clocking) => moment(clocking.startdate).isoWeekday() == index + 1);
          return (
            <div key={day} className="clockings" onMouseEnter={() => onMouseEnter(key)} onMouseLeave={onMouseLeave}>
              {clockings?.map((clocking) => (
                <Clocking key={clocking.id} clocking={clocking} locked={locked} setActiveClocking={setActiveClocking} />
              ))}
              {activeDayPlaceholder == key && (
                <CreateClockingPlaceholder
                  today={today}
                  locked={locked}
                  newClockingParams={{
                    // Local wall-clock time (not UTC), since moment defaults to Atlantic/Reykjavik.
                    start: date
                      .clone()
                      .startOf('day')
                      .set({ hour: new Date().getHours(), minute: new Date().getMinutes(), second: 0 })
                      .unix(),
                    userRecordId: user.recordId!,
                  }}
                  setDrawerClockingVisible={setDrawerClockingVisible}
                  setNewClockingParams={setNewClockingParams}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default styled(UserClockingsRow)`
  display: flex;
  align-items: center;
  border-bottom: 1px solid rgb(226, 230, 239);

  .left {
    width: 210px;
    padding: 15px;
    border-right: 1px solid rgb(226, 230, 239);
    align-self: stretch;
    display: flex;
    align-items: center;
    gap: 10px;

    .infos {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      min-width: 0;

      button {
        padding: 0;
        font: inherit;
        text-align: left;
        color: ${colors.blue};
      }

      .tags {
        margin-top: 2px;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
      }

      .weekly {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 1px 7px 1px 5px;
        border-radius: 8px;
        background: ${colors.blueLight};
        color: ${colors.blue};
        font-size: 8px;
        white-space: nowrap;

        svg {
          font-size: 9px;
        }

        &.pause {
          background: ${colors.blueLight};
          color: ${colors.blue};
        }
      }
    }
  }

  .right {
    flex: 1;
    display: flex;
    align-self: stretch;

    .clockings {
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding: 7px;
      flex: 1;
      border-right: 1px solid rgb(226, 230, 239);
      position: relative;
    }
  }
`;
