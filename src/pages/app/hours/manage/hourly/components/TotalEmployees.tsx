import React, { useContext, useEffect, useState } from 'react';
import styled from 'styled-components';
import AppContext from '@/pages/app/context';
import moment, { Moment } from 'moment';
import { Affix, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { default as Colors } from '@/styles/colors';
import { IScheduleHour } from '@/types/schedule-hour.model';
import { useDeleteScheduleTurnover, useScheduleTurnover, useZenchefHourlyCovers } from '@/pages/app/hours/manage/hooks';
import { minutesToHoursAndOrMinutes } from '@/utils';
import TurnoverTag from './TurnoverTag';
import Icon from '@/components/icon/Icon';

interface Props {
  className?: string;
  offsetTop: number;
  totalEmployees: number[];
  totalHeadCounts: (number | null)[];
  totalDayMinutes: number;
  totalDayPauseMinutes: number;
  columnWidth: number;
  refTotalHours: React.MutableRefObject<null> | null;
  refPageContainer: React.MutableRefObject<null> | null;
  hours: IScheduleHour[];
  selectedDate: Moment;
  balance: any;
  turnover: any;
  startDate: Moment;
}

const TotalEmployees: React.FC<Props> = ({
  className,
  offsetTop,
  totalEmployees,
  totalHeadCounts,
  totalDayMinutes,
  totalDayPauseMinutes,
  columnWidth,
  refTotalHours,
  refPageContainer,
  hours,
  selectedDate,
  balance,
  turnover,
  startDate,
}) => {
  const [affixed, setAffixed] = useState(false);
  const [peopleNeededByHour, setPeopleNeededByHour] = useState<{ [$key: number]: number }>({});

  const { t } = useTranslation();
  const {
    state: { activeSection, activeDepartment },
  } = useContext(AppContext);
  const { deleteScheduleTurnover } = useDeleteScheduleTurnover(() =>
    message.success(t('SCHEDULE.DELETE_SCHEDULE_TURNOVER_SUCCESS')),
  );
  const { scheduleTurnover } = useScheduleTurnover(
    selectedDate.format('Y-MM-DD'),
    selectedDate.format('Y-MM-DD'),
    activeSection,
  );
  // Table reservations unit: the need comes from the covers reserved in each
  // hour (Zenchef) run through the staff brackets, not from a daily total
  // spread by the template percentages.
  const { coversMode, coversByDay, coversTotals } = useZenchefHourlyCovers(
    selectedDate.format('YYYY-MM-DD'),
    selectedDate.clone().add(1, 'day').format('YYYY-MM-DD'),
    activeSection,
  );
  const coversForDay = coversTotals?.[selectedDate.format('YYYY-MM-DD')];
  const showInsightBasedOnSections =
    activeDepartment?.scheduleParams?.productivity_by_section_enabled && activeSection === undefined;
  const showTemplateName =
    activeDepartment?.scheduleParams?.staff_quota_calculation_method !== 'disabled' &&
    scheduleTurnover &&
    scheduleTurnover.length > 0;
  const showDayTotals =
    !!activeDepartment?.scheduleParams?.global_stats && (totalDayMinutes > 0 || totalDayPauseMinutes > 0);

  const handleAffixed = (affixed: boolean) => {
    setAffixed(affixed);
    setTimeout(() => {
      const element = refPageContainer!.current! as HTMLElement;
      if (element) {
        element.dispatchEvent(new Event('scroll'));
      }
    });
  };

  const handleScheduleTurnoverDelete = () => {
    deleteScheduleTurnover({
      sectionId: activeSection,
      days: [{ date: selectedDate.format('Y-MM-DD') }],
    });
  };

  useEffect(() => {
    if (
      activeDepartment?.scheduleParams?.staff_quota_calculation_method === 'manual' &&
      scheduleTurnover &&
      scheduleTurnover.length > 0
    ) {
      const newPeopleNeededByHour: { [$key: number]: number } = {};

      hours.forEach((hour) => {
        const h = moment.unix(hour.date).hours();
        const turnoverTemplate = scheduleTurnover[0].details.find((quota) => quota.hour === h);

        if (!turnoverTemplate) {
          return null;
        }

        newPeopleNeededByHour[h] = turnoverTemplate.value;
      });

      setPeopleNeededByHour(newPeopleNeededByHour);
      return;
    }

    // Staff of the bracket holding the value; above the last bracket, its staff.
    const staffForValue = (value: number): number | undefined => {
      const biggestStaffQuota = balance[balance.length - 1];
      if (biggestStaffQuota && biggestStaffQuota?.end < value) {
        return biggestStaffQuota?.staff || 0;
      }
      return balance.find((element: any) => value > element.start && value <= element.end)?.staff;
    };

    const coversForHour = (hour: IScheduleHour): number => {
      const date = moment.unix(hour.date);
      return coversByDay?.[date.format('YYYY-MM-DD')]?.[date.hours()] ?? 0;
    };

    if (coversMode && balance && hours.some((hour) => coversForHour(hour) > 0)) {
      const newPeopleNeededByHour: { [$key: number]: number } = {};

      hours.forEach((hour) => {
        const staff = staffForValue(coversForHour(hour));
        if (staff) {
          newPeopleNeededByHour[moment.unix(hour.date).hours()] = staff;
        }
      });

      setPeopleNeededByHour(newPeopleNeededByHour);
      return;
    }

    // Covers mode without covers that day: no need. Never fall back on the
    // turnover path, it would read euros against the covers brackets.
    if (coversMode) {
      setPeopleNeededByHour({});
      return;
    }

    if (
      !turnover ||
      !balance ||
      !scheduleTurnover ||
      scheduleTurnover.length === 0 ||
      activeDepartment?.scheduleParams?.staff_quota_calculation_method !== 'insights_based'
    ) {
      setPeopleNeededByHour({});
      return;
    }

    const newPeopleNeededByHour: { [$key: number]: number } = {};

    hours.forEach((hour) => {
      const h = moment.unix(hour.date).hours();
      const turnoverForDay = turnover[selectedDate.startOf('day').unix()];
      const turnoverTemplate = scheduleTurnover[0].details.find((quota) => quota.hour === h);

      if (!turnoverForDay?.value || !turnoverTemplate) {
        return null;
      }

      const staff = staffForValue((turnoverForDay.value * turnoverTemplate.value) / 100);
      if (staff) {
        newPeopleNeededByHour[h] = staff;
      }
    });

    setPeopleNeededByHour(newPeopleNeededByHour);
  }, [turnover, scheduleTurnover, balance, selectedDate, coversByDay]);

  if (
    (scheduleTurnover?.length === 0 ||
      activeDepartment?.scheduleParams?.staff_quota_calculation_method === 'disabled') &&
    !totalEmployees.some((e) => e > 0) &&
    !Object.values(peopleNeededByHour).some((needed) => needed > 0)
  ) {
    return null;
  }

  return (
    <Affix
      target={() => document.getElementsByClassName('app-hours-container')[0] as HTMLElement}
      onChange={(affixed) => handleAffixed(!!affixed)}
      offsetTop={offsetTop}
    >
      <div ref={refTotalHours} className={`${className} ${affixed ? 'affixed' : ''}`}>
        <div className="left">
          {showTemplateName && (
            <span className={'template_name'}>
              {scheduleTurnover[0].turnoverQuotaTemplateName}
              {!scheduleTurnover[0].isDefault && (
                <i className={'icon-trash-empty'} onClick={() => handleScheduleTurnoverDelete()} />
              )}
            </span>
          )}
          {coversMode && coversTotals && (
            <span className={'covers_day'}>
              {coversForDay && coversForDay.tables > 0
                ? t('SCHEDULE.DAY_TABLES_AND_COVERS', { tables: coversForDay.tables, covers: coversForDay.covers })
                : t('SCHEDULE.NO_TABLES')}
              {coversForDay?.forecast !== undefined &&
                ` · ${t('SCHEDULE.DAY_COVERS_FORECAST', { covers: coversForDay.forecast })}`}
            </span>
          )}
          {!showTemplateName &&
            showInsightBasedOnSections &&
            activeDepartment?.scheduleParams?.staff_quota_calculation_method === 'insights_based' && (
              <TurnoverTag department={activeDepartment} startDate={startDate} turnover={turnover} />
            )}
          {showDayTotals && (
            <div className="day-totals">
              <span className="hours">
                <Icon icon={['far', 'clock']} /> {minutesToHoursAndOrMinutes(totalDayMinutes)}
              </span>
              {totalDayPauseMinutes > 0 && (
                <span className="breaks">
                  <Icon icon={['far', 'circle-pause']} /> {minutesToHoursAndOrMinutes(totalDayPauseMinutes)}
                </span>
              )}
            </div>
          )}
        </div>
        <div className={`right`}>
          {hours.map((hour, index) => {
            const total = totalEmployees[index];
            const peopleNeeded = peopleNeededByHour[moment.unix(hour.date).hours()];

            return (
              <div key={`budget_${index}`} style={{ width: columnWidth }}>
                {(total > 0 || peopleNeeded > 0) && (
                  <div
                    className={`${peopleNeeded && total > 0 && total <= peopleNeeded && 'under'} ${
                      peopleNeeded && total > peopleNeeded && 'over'
                    }`}
                  >
                    <i className="icon-user"></i>{' '}
                    <span
                      className={`total-planned-actualNumber hour-string-${moment.unix(hour.date).format('HH:mm')}`}
                    >
                      {total}
                      {peopleNeeded ? `/${peopleNeeded}` : ''}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Affix>
  );
};

const TotalEmployeesStyled = styled(TotalEmployees)`
  display: flex;
  position: relative;
  border-bottom: 1px solid ${Colors.blueLight};
  background-color: #ffcf97;
  width: 100%;

  @media (max-width: 1440px) {
    min-width: 100%;
  }

  &.affixed {
    max-width: 100%;
    overflow: hidden;
  }

  > div {
    &.left {
      left: 0;
      width: 210px;
      padding: 10px;
      flex-shrink: 0;
      position: sticky;
      background-color: #ffcf97;
      border-right: 1px solid ${Colors.blueLight};
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      justify-content: space-between;
      
      .template_name,
      .covers_day {
        border-radius: 3px;
        background: white;
        padding: 3px 10px;
        color: #666;
        
        i {
          cursor: pointer;
          color: #ee3737;
          margin-left: 5px;
        }
      }

      .day-totals {
        display: flex;
        align-items: center;
        gap: 5px;
        font-weight: bold;
        color: ${Colors.grey};
      }
    }

    &.right {
      font-size: 10px;
      display: flex;
      flex-grow: 1;

      > div {
        padding: 10px;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 1 1 0;
        
        .under {
          color: dodgerblue;
          fill: dodgerblue;
        }
        
        .over {
          color: #ee3737;
          fill: #ee3737;
        }

        &:nth-child(n + 2) {
          border-left: 1px solid ${Colors.blueLight};
        }
      }
    }
  }
`;

export default TotalEmployeesStyled;
