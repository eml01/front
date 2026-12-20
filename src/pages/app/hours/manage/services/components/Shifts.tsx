import AppContext from '@/pages/app/context';
import AddShift from '@/pages/app/hours/manage/components/AddShift';
import { ServicePeriod } from '@/pages/app/settings/types/service-periods.types';
import Icon from '@/components/icon/Icon';
import Colors from '@/styles/colors';
import { IShift } from '@/types/shift.model';
import { confirmRandstadPublishedShiftEdit } from '@/pages/app/components/ModalRandstadPublishedShiftEdit';
import { formatPrice, getContrast, getInterimProvider, minutesToHoursAndOrMinutes } from '@/utils';
import { isRandstadPublishedShift } from '@/utils/randstadShift';
import moment from 'moment';
import React, { Dispatch, useContext } from 'react';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { ActionType, updateShiftAndContext } from '../../redux/actions';
import { useZenchefHourlyCovers } from '../../hooks';
import { InitialStateType } from '../../redux/store';
import { coversInService } from '../coversInService';
import Shift from './Shift';
import Unaivailability from './Unaivailability';

interface Props {
  className?: string;
  servicePeriod: ServicePeriod;
  servicePeriods: ServicePeriod[];
}

const Shifts: React.FC<Props> = ({ className, servicePeriod, servicePeriods }) => {
  const {
    state: {
      activeDepartmentId,
      activeDepartment,
      activeSection,
      skills,
      userCategories,
      features,
      users,
      inactiveUsers,
    },
  } = useContext(AppContext);
  const {
    shiftsByUsers,
    shiftsByUsersMapWithShiftId,
    picker,
    startDate,
    endDate,
    usersMap,
    days,
    shiftsMap,
    filterOptions,
    showAbsences,
    showShifts,
  } = useSelector(
    ({
      shiftsByUsers,
      shiftsByUsersMapWithShiftId,
      picker,
      startDate,
      endDate,
      usersMap,
      days,
      shiftsMap,
      filterOptions,
      showAbsences,
      showShifts,
    }: InitialStateType) => ({
      shiftsByUsers,
      shiftsByUsersMapWithShiftId,
      picker,
      startDate,
      endDate,
      usersMap,
      days,
      shiftsMap,
      filterOptions,
      showAbsences,
      showShifts,
    }),
    shallowEqual,
  );

  // Reserved tables and covers per service and day (table reservations unit)
  const dayKeys = days.map((day) => moment(day.date_string).format('YYYY-MM-DD'));
  const { coversMode, coversArrivals } = useZenchefHourlyCovers(
    dayKeys[0] ?? '',
    dayKeys[dayKeys.length - 1] ?? '',
    activeSection,
  );

  const hoursDispatch: Dispatch<ActionType> = useDispatch();
  const { pathname } = useLocation();
  const month_view = pathname.startsWith('/app/hours/manage/month');

  let scrollInterval: NodeJS.Timeout | null = null;

  const onDrop = async (e: React.DragEvent, dayIndex: number) => {
    (e.target as HTMLElement).style.opacity = '1';
    (e.target as HTMLElement).classList.remove('onDragOver');

    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }

    const source = {
      shiftId: e.dataTransfer.getData('shiftId'),
      servicePeriodId:
        e.dataTransfer.getData('servicePeriodId') === 'null' ? null : e.dataTransfer.getData('servicePeriodId'),
      dayIndex: e.dataTransfer.getData('dayIndex'),
    };

    if (
      `${dayIndex}` === source.dayIndex &&
      (`${servicePeriod.id}` === source.servicePeriodId || (!servicePeriod.id && !source.servicePeriodId))
    ) {
      return;
    }

    const shiftsByUsersMapWithShiftIdResult = shiftsByUsersMapWithShiftId.get(source.shiftId);
    if (!shiftsByUsersMapWithShiftIdResult) {
      return console.log(`Shift not found ${JSON.stringify(source)}`);
    }

    const { userIndex, shiftIndex } = shiftsByUsersMapWithShiftIdResult;
    const shift = shiftsByUsers[userIndex].shifts[shiftIndex];

    if (!shift) return;

    if (shift.start && shift.end) {
      let newStart = moment
        .unix(shift.start!)
        .subtract(+source.dayIndex - dayIndex, 'day')
        .unix();

      let newEnd = moment
        .unix(shift.end!)
        .subtract(+source.dayIndex - dayIndex, 'day')
        .unix();

      if (e.dataTransfer.getData('servicePeriodId') !== servicePeriod.id) {
        if (servicePeriod) {
          const [startHours, startMinutes] = servicePeriod.start.split(':').map(Number);
          const [endHours, endMinutes] = servicePeriod.end.split(':').map(Number);

          newStart = moment.unix(newStart).set({ hour: startHours, minute: startMinutes }).unix();
          newEnd = moment.unix(newEnd).set({ hour: endHours, minute: endMinutes }).unix();
        }
      }

      if (newEnd < newStart) {
        newEnd = newEnd + 86400;
      }

      const oldValues: IShift = {
        id: source.shiftId,
        start: shift.start,
        end: shift.end,
        userRecordId: shift.userRecordId,
      };

      const newValues: IShift = {
        id: source.shiftId,
        start: newStart,
        end: newEnd,
        userRecordId: shift.userRecordId,
      };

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
    const droppable = document.getElementById('app-hours-container');

    if (!droppable) {
      return;
    }

    let bounding = droppable.getBoundingClientRect();
    let y = e.clientY;

    if (y - bounding.top < 90) {
      if (!scrollInterval) {
        scrollInterval = setInterval(() => {
          droppable.scrollBy(0, -20);
        }, 50);
      }
    } else if (bounding.bottom - y < 50) {
      if (!scrollInterval) {
        scrollInterval = setInterval(() => {
          droppable.scrollBy(0, 20);
        }, 50);
      }
    } else {
      clearInterval(scrollInterval as any);
      scrollInterval = null;
    }
  };

  const onDragLeave = (e: React.DragEvent) => {
    (e.target as HTMLElement).classList.remove('onDragOver');
  };

  const onDragStart = (e: React.DragEvent, shiftId: string, dayIndex: number) => {
    (e.target as HTMLElement).style.opacity = '0.3';
    e.dataTransfer.setData('shiftId', `${shiftId}`);
    e.dataTransfer.setData('dayIndex', `${dayIndex}`);
    e.dataTransfer.setData('servicePeriodId', `${servicePeriod.id}`);
    e.dataTransfer.dropEffect = 'move';
  };

  const onDragEnd = (e: React.DragEvent) => {
    (e.target as HTMLElement).style.opacity = '1';

    if (scrollInterval) {
      clearInterval(scrollInterval);
      scrollInterval = null;
    }
  };

  let shyftTypes: number[] = [1, 2, 3];

  if (showShifts && showAbsences) {
    shyftTypes = [1, 2, 3];
  } else if (showShifts && !showAbsences) {
    shyftTypes = [1];
  } else if (!showShifts && showAbsences) {
    shyftTypes = [2];
  } else {
    shyftTypes = [];
  }

  return (
    <div className={className}>
      {days.map((day, dayIndex) => {
        // Covers-driven department: tables and covers of this service on this day
        const dayCovers =
          coversMode && coversArrivals
            ? coversInService(
                coversArrivals,
                [moment(day.date_string).format('YYYY-MM-DD')],
                servicePeriod.start,
                servicePeriod.end,
              )
            : null;
        const [startHours, startMinutes] = servicePeriod.start.split(':').map(Number);
        const [endHours, endMinutes] = servicePeriod.end.split(':').map(Number);

        const shortcutStart = moment(day.date_string).set({ hour: startHours, minute: startMinutes });
        const shortcutEnd = moment(day.date_string).set({ hour: endHours, minute: endMinutes });

        let identifier = `sgi_${servicePeriod.id}_day_${dayIndex}`;
        const shifts = Array.from(shiftsMap.values())
          .filter((shift) =>
            !activeSection && servicePeriod.sectionId && shift.section
              ? shift.section.id == servicePeriod.sectionId
              : true,
          )
          .filter((shift) => {
            const shiftMoment = moment(shift.startDate);
            const shiftEnd = moment(shift.endDate);
            const dayMoment = moment(day.date_string);

            if (!shyftTypes.includes(shift.shyftType || 1)) return;

            // 1. Match the shift's date with the current day
            if (!shiftMoment.isSame(dayMoment, 'day')) return false;

            // 2. Adjust shortcut end if it's before the start (cross-midnight)
            if (shortcutEnd.isBefore(shortcutStart)) {
              shortcutEnd.add(1, 'day');
            }

            // 4. Apply filtering logic if filterOptions are defined
            if (filterOptions && filterOptions.length > 0) {
              const filters = filterOptions.map((option) => option.split('.'));
              const user = usersMap.get(shift.userRecordId!);

              const match = filters.some(([key, value]) => {
                switch (key) {
                  case 'user':
                    return String(shift.userRecordId) === value;
                  case 'userCategory':
                    return String(user?.userType?.id) === value;
                  case 'section':
                    return String(shift.section?.id) === value;
                  case 'attribut':
                    return (
                      Array.isArray(shift.attributes) && shift.attributes.some((attr) => String(attr.id) === value)
                    );
                  case 'skill':
                    return Array.isArray(shift.skills) && shift.skills.some((skill) => String(skill.id) === value);
                  case 'task':
                    return Array.isArray(shift.tasks) && shift.tasks.some((task) => String(task.id) === value);
                  default:
                    return true;
                }
              });

              if (!match) return false;
            }

            // 5. Final check: is the shift within the shortcut time window
            return !!activeDepartment?.scheduleParams?.disable_service_view_duplicates
              ? shiftMoment.isSame(shortcutStart) && shiftEnd.isSame(shortcutEnd)
              : shiftMoment.isBetween(shortcutStart, shortcutEnd, undefined, '[)');
          })
          .sort((a, b) => a.start! - b.start!);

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
            <React.Fragment>
              {(shifts.length > 0 || !!dayCovers?.covers) && (
                <div className="day-badges">
                  {shifts.length > 0 && (
                    <div
                      style={{
                        backgroundColor: servicePeriod.color,
                        color: getContrast(servicePeriod.color),
                        borderRadius: 7,
                        padding: '0 5px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 11,
                      }}
                    >
                      <div
                        style={{
                          background: getContrast(servicePeriod.color),
                          borderRadius: 50,
                          color: getContrast(getContrast(servicePeriod.color)),
                          fontSize: 7,
                          width: 15,
                        }}
                      >
                        {shifts.length}
                      </div>
                      <div>
                        {minutesToHoursAndOrMinutes(
                          shifts
                            .filter((shift) => shift.shyftType === 1)
                            .reduce(
                              (prev, shift) =>
                                prev +
                                (shift.clocking && shift.clocking.length > 0
                                  ? shift.clocking.reduce((sum, c) => {
                                      if (!c.end) return sum;
                                      const worktime = c.worktime ?? (c.duration ?? 0) - (c.pause ?? 0);
                                      return sum + worktime;
                                    }, 0)
                                  : (shift.end! - shift.start! - (shift.pause ? shift.pause.unpaid || 0 : 0)) / 60),
                              0,
                            ),
                        )}
                      </div>
                      <div>
                        {formatPrice(shifts.reduce((prev, shift) => prev + (shift.price ? shift.price : 0), 0))}
                      </div>
                    </div>
                  )}
                  {!!dayCovers?.covers && (
                    <div className="day-covers" style={{ borderColor: servicePeriod.color }}>
                      <span>
                        <i className="icon-table-restaurant" /> {dayCovers.tables}
                      </span>
                      <span>
                        <Icon icon={['fas', 'users']} /> {dayCovers.covers}
                      </span>
                    </div>
                  )}
                </div>
              )}
              <React.Fragment>
                {shifts.map((shift) => {
                  if (shift) {
                    identifier += `_si_${shift.id}`;
                    if (shift.shyftType === 3) {
                      return <Unaivailability shift={shift} key={identifier} />;
                    } else {
                      return (
                        <Shift
                          shift={shift}
                          key={identifier}
                          onDragStartHandler={(e: any) => onDragStart(e, shift.id!, dayIndex)}
                          onDragEndHandler={onDragEnd}
                          activeSection={activeSection}
                          activeDepartment={activeDepartment}
                          servicePeriod={servicePeriod}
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
                  userRecordId: null,
                  section: activeSection ? { id: activeSection } : undefined,
                  start: moment(day.date_string).set({ hour: startHours, minute: startMinutes }).unix(),
                  end: moment(day.date_string).set({ hour: endHours, minute: endMinutes }).unix(),
                }}
                servicePeriod={servicePeriod}
              />
            </React.Fragment>
          </div>
        );
      })}
    </div>
  );
};

const ShiftsStyled = styled(React.memo(Shifts))`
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

  .day-badges {
    position: absolute;
    top: -15px;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .day-covers {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 6px;
    border: 1px solid;
    border-radius: 7px;
    background: white;
    color: ${Colors.grey};
    font-size: 11px;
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
