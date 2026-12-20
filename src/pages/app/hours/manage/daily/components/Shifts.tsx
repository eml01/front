import AddShift from '@/pages/app/hours/manage/components/AddShift';
import Colors from '@/styles/colors';
import { ISection } from '@/types/section.model';
import { IShift } from '@/types/shift.model';
import { Tooltip } from 'antd';
import moment from 'moment';
import React, { Dispatch } from 'react';
import { useTranslation } from 'react-i18next';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { ActionType, updateShiftAndContext } from '../../redux/actions';
import { InitialStateType } from '../../redux/store';
import Shift from './Shift';
import Unaivailability from './Unaivailability';
import { useAppState } from '@/hooks/use-app-state';
import { confirmRandstadPublishedShiftEdit } from '@/pages/app/components/ModalRandstadPublishedShiftEdit';
import { getInterimProvider } from '@/utils';
import { isRandstadPublishedShift } from '@/utils/randstadShift';

let activeAutoScroll: ReturnType<typeof setInterval> | null = null;

const stopAutoScroll = () => {
  if (activeAutoScroll) {
    clearInterval(activeAutoScroll);
    activeAutoScroll = null;
  }
};

if (typeof window !== 'undefined' && !(window as any).__shiftsAutoScrollListenersInit) {
  (window as any).__shiftsAutoScrollListenersInit = true;
  window.addEventListener('dragend', stopAutoScroll, true);
  window.addEventListener('drop', stopAutoScroll, true);
  window.addEventListener('mouseup', stopAutoScroll, true);
  window.addEventListener('blur', stopAutoScroll, true);
}

export interface ShiftsProps {
  className?: string;
  userRecordId: string | null;
  hideShifts?: boolean;
  days: {
    date: number;
    shifts: IShift[];
  }[];
  section?: ISection;
  sectionFilterNoSection?: boolean;
  hideExtraCounters?: boolean;
}

// Format a signed minutes value as the backend does (formatHoursMinutes): "-35h54", "24h".
const formatHsMinutes = (totalMinutes: number): string => {
  const sign = totalMinutes < 0 ? '-' : '';
  const abs = Math.abs(totalMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return minutes === 0 ? `${sign}${hours}h` : `${sign}${hours}h${String(minutes).padStart(2, '0')}`;
};

// The X counter shows the overtime balance of /v3/counters/hs-balance, the counters page's one. masterShifts
// sends it with the value and colour of the legacy balance (activity_data): a user hs-balance has no balance
// for gets no X counter rather than that figure.
const hsForeground = (totalMinutes: number): string => (totalMinutes < 0 ? '#DC143C' : '#008B08');

const Shifts: React.FC<ShiftsProps> = ({ className, hideShifts, userRecordId, days, section, sectionFilterNoSection, hideExtraCounters }) => {
  const {
    activeDepartmentId,
    activeDepartment,
    activeSection,
    skills,
    userCategories,
    users,
    inactiveUsers,
    features,
  } = useAppState();
  const { shiftsByUsers, shiftsByUsersMapWithShiftId, picker, startDate, endDate, usersMap, hsBalanceByRecordId } =
    useSelector(
      ({
        shiftsByUsers,
        shiftsByUsersMapWithShiftId,
        picker,
        startDate,
        endDate,
        usersMap,
        hsBalanceByRecordId,
      }: InitialStateType) => ({
        shiftsByUsers,
        shiftsByUsersMapWithShiftId,
        picker,
        startDate,
        endDate,
        usersMap,
        hsBalanceByRecordId,
      }),
      shallowEqual,
    );

  const fullUser = [...users, ...inactiveUsers].find((u) => u.recordId === userRecordId)

  const { t } = useTranslation();

  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const { pathname } = useLocation();
  const month_view = pathname.startsWith('/app/hours/manage/month');

  const onDrop = async (e: React.DragEvent, dayIndex: number) => {
    (e.target as HTMLElement).style.opacity = '1';
    (e.target as HTMLElement).classList.remove('onDragOver');

    stopAutoScroll();

    const source = {
      shiftId: e.dataTransfer.getData('shiftId'),
      userRecordId: e.dataTransfer.getData('userRecordId') === 'null' ? null : e.dataTransfer.getData('userRecordId'),
      dayIndex: e.dataTransfer.getData('dayIndex'),
    };
    const sourceSectionId = e.dataTransfer.getData('sourceSectionId') || 'all';
    const targetSectionId = section?.id ?? (sectionFilterNoSection ? 'all' : undefined);

    if (
      `${dayIndex}` === source.dayIndex &&
      (`${userRecordId}` === source.userRecordId || (!userRecordId && !source.userRecordId)) &&
      (targetSectionId === undefined || sourceSectionId === targetSectionId)
    ) {
      return;
    }

    const shiftsByUsersMapWithShiftIdResult = shiftsByUsersMapWithShiftId.get(source.shiftId);
    if (!shiftsByUsersMapWithShiftIdResult) {
      return;
    }

    const { userIndex, shiftIndex } = shiftsByUsersMapWithShiftIdResult;
    const shift = shiftsByUsers[userIndex].shifts[shiftIndex];

    if (!shift) return;

    if (shift.start && shift.end) {
      const newStart = moment
        .unix(shift.start!)
        .subtract(+source.dayIndex - dayIndex, 'day')
        .unix();

      const newEnd = moment
        .unix(shift.end!)
        .subtract(+source.dayIndex - dayIndex, 'day')
        .unix();

      const oldValues: IShift = {
        id: source.shiftId,
        start: shift.start,
        end: shift.end,
        userRecordId: shift.userRecordId,
        section: shift.section ?? undefined,
      };

      const newValues: IShift = {
        id: source.shiftId,
        start: newStart,
        end: newEnd,
        userRecordId,
      };

      if (section) {
        newValues.section = section.id;
      } else if (sectionFilterNoSection) {
        newValues.section = null;
      }

      if (shift.tasks && shift.tasks.length) {
        oldValues.tasks = shift.tasks.map((task) => ({
          ...task,
        }));
        const difference = newStart - shift.start!;
        newValues.tasks = shift.tasks.map((task) => ({
          ...task,
          start: task.start! + difference,
          end: task.end! + difference,
        }));
      }

      if (isRandstadPublishedShift(shift, features, [...users, ...inactiveUsers])) {
        const choice = await confirmRandstadPublishedShiftEdit(getInterimProvider(features));
        if (choice === 'cancel') {
          return;
        }
        if (choice === 'delete') {
          hoursDispatch({ type: 'SET_SHIFT_IDS_TO_DELETE', payload: [source.shiftId] });
          return;
        }
        newValues.approved = true;
      }

      updateShiftAndContext(hoursDispatch, oldValues, newValues, {
        picker,
        startDate,
        endDate: endDate.unix(),
        departmentId: activeDepartmentId,
        sectionId: activeSection,
        department: activeDepartment,
        activeSection,
        skills,
        userStatus: userCategories,
      });
    }
  };

  const onDragEnter = (e: React.DragEvent) => {
    (e.target as HTMLElement).classList.add('onDragOver');
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const onDrag = (e: React.DragEvent) => {
    const droppable = document.getElementById("app-hours-container");

    if (!droppable) {
      return;
    }

    let bounding = droppable.getBoundingClientRect();
    let y = e.clientY;

    if (y - bounding.top < 90) {
      if (!activeAutoScroll) {
        activeAutoScroll = setInterval(() => {
          droppable.scrollBy(0, -20);
        }, 50);
      }
    } else if (bounding.bottom - y < 50) {
      if (!activeAutoScroll) {
        activeAutoScroll = setInterval(() => {
          droppable.scrollBy(0, 20);
        }, 50);
      }
    } else {
      stopAutoScroll();
    }
  }

  const onDragLeave = (e: React.DragEvent) => {
    (e.target as HTMLElement).classList.remove('onDragOver');
  };

  const onDragStart = (e: React.DragEvent, shiftId: string, dayIndex: number, sourceSectionId: string) => {
    (e.target as HTMLElement).style.opacity = '0.3';
    e.dataTransfer.setData('shiftId', `${shiftId}`);
    e.dataTransfer.setData('dayIndex', `${dayIndex}`);
    e.dataTransfer.setData('userRecordId', `${userRecordId}`);
    e.dataTransfer.setData('sourceSectionId', sourceSectionId);
    e.dataTransfer.dropEffect = 'move';
  };

  const onDragEnd = (e: React.DragEvent) => {
    (e.target as HTMLElement).style.opacity = '1';
    stopAutoScroll();
  };

  const getShiftsForDay = (day: { date: number; shifts: IShift[] }) => {
    if (section) {
      return day.shifts.filter((shift) => shift.section?.id === section.id);
    }
    if (sectionFilterNoSection) {
      return day.shifts.filter((shift) => !shift.section);
    }
    return day.shifts;
  };

  return (
    <div className={className}>
      {days.map((day, dayIndex) => {
        const shiftsToShow = getShiftsForDay(day);
        let identifier = `sgi_${userRecordId}_day_${dayIndex}`;
        return (
          <div
            key={identifier}
            onDrop={(e) => onDrop(e, dayIndex)}
            onDragEnter={onDragEnter}
            onDragLeave={onDragLeave}
            onDragOver={onDragOver}
            onDrag={onDrag}
            className={`droppable-zone ${picker}`}
          >
            {!hideShifts && (
              <React.Fragment>
                <React.Fragment>
                  {shiftsToShow.map((shift) => {
                    if (shift) {
                      identifier += `_si_${shift.id}`;
                      if (shift.shyftType === 3) {
                        return <Unaivailability shift={shift} key={identifier} />;
                      } else {
                        return (
                          <Shift
                            shift={shift}
                            key={identifier}
                            onDragStartHandler={(e: any) => onDragStart(e, shift.id!, dayIndex, shift.section?.id ?? 'all')}
                            onDragEndHandler={onDragEnd}
                            activeSection={activeSection}
                            activeDepartment={activeDepartment}
                          />
                        );
                      }
                    }
                    return null;
                  })}
                </React.Fragment>
                <AddShift
                  size="large"
                  shift={{
                    timestamp: day.date,
                    userRecordId: userRecordId ? userRecordId : null,
                    section: section?.id
                      ? { id: section.id }
                      : sectionFilterNoSection
                        ? undefined
                        : activeSection
                          ? { id: activeSection }
                          : undefined,
                    start: moment(day.date)
                      .set({ hour: activeDepartment?.scheduleParams?.default_shift_start_time || 0 })
                      .unix(),
                    end: moment(day.date)
                      .set({ hour: activeDepartment?.scheduleParams?.default_shift_end_time || 0 })
                      .unix(),
                  }}
                />
              </React.Fragment>
            )}
            {hideShifts && shiftsToShow.length > 0 && <div className="shift-counter">{shiftsToShow.length}</div>}
          </div>
        );
      })}
      {!month_view && !!activeDepartment?.scheduleParams?.sidebarCounters && (
        <div
          className={`droppable-zone ${picker} counter-column`}
          style={!userRecordId ? { backgroundColor: 'white' } : { backgroundColor: '#F7F8FB' }}
        >
          {!!userRecordId && (
            <React.Fragment>
              <div className="default">
                {usersMap.get(userRecordId)?.counters?.default?.map((counter, idx) => {
                  const { background, label, shortcode, foreground, value, showShortCode } = counter;
                  const hsMinutes =
                    shortcode === 'X' && userRecordId ? hsBalanceByRecordId?.get(userRecordId) : undefined;
                  if (shortcode === 'X' && hsMinutes === undefined) return null;
                  const hsValue = hsMinutes !== undefined ? `X:${formatHsMinutes(hsMinutes)}` : value;
                  const val = shortcode == 'WW' && fullUser ? `${fullUser.hrHoursWeek}${t('GLOBAL.HOURS_SHORT')}00` : hsValue
                  return (
                    <Tooltip key={`counter-${idx}`} title={label}>
                      <span
                        className={`tag`}
                        style={{
                          background,
                          color: hsMinutes !== undefined ? hsForeground(hsMinutes) : foreground,
                        }}
                      >
                        {!!showShortCode && (
                          <React.Fragment>
                            {shortcode} : {val}
                          </React.Fragment>
                        )}
                        {!showShortCode && <React.Fragment>{val}</React.Fragment>}
                      </span>
                    </Tooltip>
                  );
                })}
              </div>
              {!hideExtraCounters && (
                <div className="extra">
                  {usersMap.get(userRecordId)?.counters?.extra?.map((counter, idx) => {
                    const { background, label, shortcode, foreground, value, showShortCode } = counter;
                    const hsMinutes =
                      shortcode === 'X' && userRecordId ? hsBalanceByRecordId?.get(userRecordId) : undefined;
                    if (shortcode === 'X' && hsMinutes === undefined) return null;
                    const hsValue = hsMinutes !== undefined ? `X:${formatHsMinutes(hsMinutes)}` : value;
                    const val =
                      shortcode == 'WW' && fullUser ? `${fullUser.hrHoursWeek}${t('GLOBAL.HOURS_SHORT')}00` : hsValue;
                    return (
                      <Tooltip key={`counter-${idx}`} title={label}>
                        <span
                          className={`tag`}
                          style={{
                            background,
                            color: hsMinutes !== undefined ? hsForeground(hsMinutes) : foreground,
                          }}
                        >
                          {!!showShortCode && (
                            <React.Fragment>
                              {shortcode} : {val}
                            </React.Fragment>
                          )}
                          {!showShortCode && <React.Fragment>{val}</React.Fragment>}
                        </span>
                      </Tooltip>
                    );
                  })}
                </div>
              )}
            </React.Fragment>
          )}
        </div>
      )}
    </div>
  );
};

const ShiftsStyled = styled(Shifts)<ShiftsProps>`
  height: 100%;
  flex: 1;
  display: flex;
  align-items: flex-start;
  text-align: center;
  border-bottom: 1px solid ${Colors.blueLight};
  width: auto;
  @media print {
    align-items: stretch !important;
  }

  > .droppable-zone {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    box-sizing: border-box;
    flex-direction: column;
    padding: 5px 10px;
    overflow: hidden;
    width: 50px;

    &.counter-column {
      display: inline-block;
      text-align: right;

      .tag {
        border-radius: 3px;
        font-size: 10px;
        padding: 3px 5px;
      }

      .tag:nth-of-type(n + 2) {
        margin-left: 5px;
      }
    }

    @media print {
      height: 100%;
      padding: 2px 4px;
    }

    &.month {
      width: 180px;
    }

    &.onDragOver  {
      background: rgba(196, 199, 208, 0.2);
      * {
        pointer-events: none;
      }
    }

    &:nth-child(n + 2) {
      border-left: 1px solid ${Colors.blueLight};
    }

    > .shift-counter {
      background: rgba(0, 0, 0, 0.1);
      padding: 0px 10px;
      border-radius: 5px;
    }
  }
`;

export default ShiftsStyled;
