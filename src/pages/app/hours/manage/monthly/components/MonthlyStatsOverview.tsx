import React, { FC, useMemo } from 'react';
import moment from 'moment/moment';
import colors from '@/styles/colors';
import styled from 'styled-components';
import { isNaN } from 'lodash';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { useAppState } from '@/hooks/use-app-state';
import { InitialStateType } from '@/pages/app/hours/manage/redux/store';
import { getDatesBetweenDates, minutesToHoursAndOrMinutes } from '@/utils';

type MonthlyStatsOverviewProps = {
  turnover: any;
  className?: string;
};

const MonthlyStatsOverview: FC<MonthlyStatsOverviewProps> = ({ turnover, className }) => {
  const { t } = useTranslation();
  const { activeDepartment, activeSection } = useAppState();
  const { days, startDate, endDate, filteredShiftsByUsers, shiftsByUsers, showAbsences } = useSelector(
    ({ days, startDate, endDate, filteredShiftsByUsers, shiftsByUsers, showAbsences }: InitialStateType) => ({
      days,
      startDate,
      endDate,
      filteredShiftsByUsers,
      shiftsByUsers,
      showAbsences,
    }),
  );

  const shyftTypes = showAbsences ? [1, 2] : [1];
  const monthDays = getDatesBetweenDates(startDate, endDate);
  const productivityCoefficient = activeDepartment?.scheduleParams?.coefficient || 1;
  const productivityDefaultHours = activeDepartment?.scheduleParams?.default_hours || 0;
  
  const realUserValuesPerDay = useMemo(() => {
    const valuesPerDay = days.reduce(
      (acc: { [$key: string]: { price: number; minutes: number } }, { date_string, hoursInMinute, budget }) => {
        acc[date_string] = {
          price: !activeSection ? budget || 0 : 0,
          minutes: !activeSection ? hoursInMinute || 0 : 0,
        };
        return acc;
      },
      {},
    );

    filteredShiftsByUsers.forEach((shiftsByUser) => {
      // Early return if type of shift is 'open shifts' or no section is selected
      if (shiftsByUser.user.recordId === null || !activeSection) {
        return;
      }

      shiftsByUser.shifts.map((shift) => {
        if (shift.shyftType !== 3 && shift?.section?.id === activeSection && (!shift.dayoff || shift?.dayoff?.paid)) {
          const date = moment(shift.startDate).format('YYYY-MM-DD');
          valuesPerDay[date] = {
            price: (shift.price || 0) + valuesPerDay[date].price,
            minutes: (shift.hoursInMinute || 0) + valuesPerDay[date].minutes,
          };
        }
      });
    });

    return valuesPerDay;
  }, [days, activeSection, filteredShiftsByUsers]);

  const shiftsCost = Object.keys(realUserValuesPerDay).reduce((acc: any, key) => {
    acc[key] = realUserValuesPerDay[key].price;
    return acc;
  }, {});
  
  const totalHours = Object.keys(realUserValuesPerDay).reduce((acc: any, key) => {
    acc[key] = realUserValuesPerDay[key].minutes / 60;
    return acc;
  }, {});

  const valuesForSameDay = turnover
    ? monthDays
        .map((dateString) => {
          const timestamp = moment(dateString).unix();
          return turnover.hasOwnProperty(timestamp) ? turnover[timestamp] || null : null;
        })
        .filter((value) => value !== null)
    : [];

  const productivity = valuesForSameDay.map((data, index) => {
    const productivityCalculationType =
      activeDepartment?.scheduleParams?.productivity_calculation_type || 'HOURS_WORKED';

    if (!data || data?.value === null) {
      return null;
    }
    return Number(
      Number(
        data.value /
          ((productivityCalculationType === 'HOURS_WORKED' ? totalHours : shiftsCost)[monthDays[index]] +
            productivityDefaultHours),
      ) * productivityCoefficient,
    ).toFixed(2);
  });

  const totalTurnoverMonth = Number(
    valuesForSameDay
      .filter((value) => value !== null && value !== 'Infinity')
      .reduce((accumulator, currentValue) => accumulator + currentValue.value, 0),
  ).toFixed(2);
  
  const totalCostMonth = Number(
    Object.values(shiftsCost)
      .filter((value) => value !== null && value !== 'Infinity')
      .reduce((result: any, value: any) => result + value, 0),
  ).toFixed(2);
  
  const totalHoursMonth = Number(
    Object.values(totalHours)
      .filter((value) => value !== null && value !== 'Infinity')
      .reduce((result: any, value: any) => result + value, 0),
  ).toFixed(2);
  
  const totalProductivity = Number(
    Object.values(productivity)
      .filter((value) => value !== null && value !== 'Infinity')
      .reduce((result: any, value: any) => result + Number(value), 0),
  ).toFixed(2);

  const ratios = valuesForSameDay.map((data, index) => {
    return data && data.value !== null && Object.values(shiftsCost)[index] !== null && data.value !== 0
      ? Number(((Object.values(shiftsCost)[index] as any) / data.value) * 100).toFixed(2)
      : null;
  });

  const totalAverageCostMonth = Number(totalCostMonth) / Number(totalHoursMonth);
  const totalRatioMonth = Number((Number(totalCostMonth) / Number(totalTurnoverMonth)) * 100);
  const hasTurnover = valuesForSameDay.some((data) => data.value !== null);

  const exceedingMinutes = shiftsByUsers
    .map(({ user, shifts }) => ({
      user,
      shifts: shifts
        .filter(
          (shift) =>
            (!activeDepartment?.scheduleParams?.count_free_shift_in_head_count &&
              shift.shyftType &&
              shyftTypes.includes(shift.shyftType) &&
              shift.userRecordId !== null) ||
            (activeDepartment?.scheduleParams?.count_free_shift_in_head_count &&
              shift.shyftType &&
              shyftTypes.includes(shift.shyftType)) ||
            shift.userRecordId === null,
        )
        .filter((shift) => shift.hide == false),
    }))
    .reduce((result, item) => {
      const weeksInMonth = startDate.daysInMonth() / 7;
      const userMaxMonthMinutes = (item.user.maxWeekMinutes || 0) * weeksInMonth;
      
      if (userMaxMonthMinutes == 0) {
        return result
      }
      
      let totalUserMinutes = 0;

      item.shifts.forEach((shift) => {
        const shiftStart = moment.unix(shift.start!);
        const shiftEnd = moment.unix(shift.end!);
        const unpaidPause = shift.pause?.unpaid;
        const dayKey = shiftStart.format('YYYY-MM-DD');
        const turnoverOfDay = turnover ? turnover[moment(dayKey).startOf('day').unix()] : null;
        const durationInMinutes = shiftEnd.diff(shiftStart, 'minutes', true) - (unpaidPause || 0) / 60;

        totalUserMinutes += turnoverOfDay && turnoverOfDay.type == 'real' && !shift.approved ? 0 : durationInMinutes;
      });

      if (totalUserMinutes > 0) {
        result += totalUserMinutes - userMaxMonthMinutes;
      }

      return result;
    }, 0);

  const averageCost = Object.keys(shiftsCost).reduce((result: any, dayKey) => {
    if (totalHours[dayKey]) {
      result[dayKey] = (shiftsCost[dayKey] / totalHours[dayKey]).toFixed(2);
    }
    monthDays.forEach((day) => {
      if (!result[day]) {
        result[day] = 0;
      }
    });

    return Object.keys(result)
      .sort()
      .reduce((sortedResult: any, key) => {
        sortedResult[key] = result[key];
        return sortedResult;
      }, {});
  }, {});

  const allEmpty =
    valuesForSameDay.every((turnover) => turnover.value == null) &&
    ratios.every((value) => value == null) &&
    productivity.every((value) => value == null) &&
    Object.values(totalHours).every((value) => value == 0) &&
    Object.values(shiftsCost).every((value) => value == 0) &&
    Object.values(averageCost).every((value) => value == 0);

  const formatValue = (value: string|number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: activeDepartment?.currency || 'EUR',
    })
      .format(Number(value))
      .slice(Number(value) < 0 ? 2 : 1)
      .replace(/[,\.]/g, (match) => (match === ',' ? '.' : ','))
      .replace(/(?:\.(?:00)+|,(?:00)+)$/, '');
  };

  return (
    <div className={className} style={{ padding: allEmpty ? '10px 0' : '20px 0' }}>
      <div className="title-wrapper">
        <h4 className="title">{t('SCHEDULE.STATS.MONTH_RATIO')}</h4>
      </div>
      <div className="info-wrapper">
        {hasTurnover && (
          <div className="indicator">
            <div className="title">{t('SCHEDULE.STATS.MONT_TURNOVER')}</div>
            {!allEmpty && <div className="value">{formatValue(totalTurnoverMonth) || '-'}€</div>}
          </div>
        )}
        <div className="indicator">
          <div className="title">{t('SCHEDULE.STATS.COST')}</div>
          {!allEmpty && <div className="value">{formatValue(totalCostMonth) || '-'}€</div>}
        </div>
        <div className="indicator">
          <div className="title">{t('SCHEDULE.STATS.WORKED_HOURS')}</div>
          {!allEmpty && <div className="value">{minutesToHoursAndOrMinutes(Number(totalHoursMonth) * 60) || '-'}</div>}
        </div>
        <div className="indicator">
          <div className="title">{t('SCHEDULE.STATS.AVERAGE_COST')}</div>
          {!allEmpty && (
            <div className="value">
              {isNaN(Number(totalAverageCostMonth)) ? '-' : `${formatValue(totalAverageCostMonth)}€/h`}
            </div>
          )}
        </div>
        {hasTurnover && (
          <div className="indicator">
            <div className="title">{t('SCHEDULE.STATS.AVERAGE_PRODUCTIVITY') || '-'}</div>
            {!allEmpty && (
              <div className="value">
                {isNaN(
                  Number(
                    Number(totalProductivity) / Object.values(productivity).filter((value) => value !== null).length,
                  ),
                )
                  ? '-'
                  : Number(
                      Number(totalProductivity) / Object.values(productivity).filter((value) => value !== null).length,
                    ).toFixed(2)}
              </div>
            )}
          </div>
        )}
        {hasTurnover && (
          <div className="indicator">
            <div className="title">{t('SCHEDULE.STATS.RATIO')}</div>
            {!allEmpty && (
              <div
                className={`value ${totalRatioMonth == 0 ? 'neutral' : totalRatioMonth > 0 ? 'positive' : 'negative'}`}
              >
                {totalRatioMonth.toFixed(2)}%
              </div>
            )}
          </div>
        )}
        <div className="indicator">
          <div className="title">{t('SCHEDULE.STATS.OVERBOOKING')}</div>
          {!allEmpty && (
            <div
              className={`value ${exceedingMinutes == 0 ? 'neutral' : exceedingMinutes > 0 ? 'negative' : 'positive'}`}
            >
              {minutesToHoursAndOrMinutes(Number(exceedingMinutes))}
              {!isNaN(Number(totalAverageCostMonth * (exceedingMinutes / 60))) && (
                <span>({formatValue(Number(totalAverageCostMonth * (exceedingMinutes / 60)))}€)</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MonthlyStatsOverviewStyled = styled(MonthlyStatsOverview)`
  background-color: #fafafa;
  display: flex;
  align-items: center;

  .title-wrapper {
    width: 210px;

    .title {
      font-weight: bold;
      margin: 0;
      padding: 0 10px;
    }
  }

  .info-wrapper {
    flex: 1;
    display: flex;
    align-items: center;

    .indicator {
      text-align: center;
      flex: 1;

      .title {
        font-weight: bold;
      }

      .value {
        font-size: 16px;
        font-weight: bold;

        &.neutral {
          color: #000;
        }

        &.positive {
          color: ${colors.green};
        }

        &.negative {
          color: ${colors.red};
        }
      }
    }
  }
`;

export default MonthlyStatsOverviewStyled;
