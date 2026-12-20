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

type DayStatsModalContentProps = {
  className?: string;
  turnover: any;
  dayIndex: number;
};

const DayStatsModalContent: FC<DayStatsModalContentProps> = ({ turnover, dayIndex, className }) => {
  const { t } = useTranslation();
  const { activeSection, activeDepartment } = useAppState();
  const { days, startDate, endDate, filteredShiftsByUsers } = useSelector(
    ({ days, startDate, endDate, filteredShiftsByUsers }: InitialStateType) => ({
      days,
      startDate,
      endDate,
      filteredShiftsByUsers,
    }),
  );

  const weekDays = getDatesBetweenDates(startDate, endDate);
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

  const valuesForSameDay = turnover
    ? weekDays
        .map((dateString) => {
          const timestamp = moment(dateString).unix();
          return turnover.hasOwnProperty(timestamp) ? turnover[timestamp] || null : null;
        })
        .filter((value) => value !== null)
    : [];

  const totalHours = Object.keys(realUserValuesPerDay).reduce((acc: any, key) => {
    acc[key] = realUserValuesPerDay[key].minutes / 60;
    return acc;
  }, {});

  const shiftsCost = Object.keys(realUserValuesPerDay).reduce((acc: any, key) => {
    acc[key] = realUserValuesPerDay[key].price;
    return acc;
  }, {});

  const averageCost = Object.keys(shiftsCost).reduce((result: any, dayKey) => {
    if (totalHours[dayKey]) {
      result[dayKey] = (shiftsCost[dayKey] / totalHours[dayKey]).toFixed(2);
    }
    weekDays.forEach((day) => {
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

  const ratios = valuesForSameDay.map((data, index) => {
    return data && data.value !== null && Object.values(shiftsCost)[index] !== null && data.value !== 0
      ? Number(((Object.values(shiftsCost)[index] as any) / data.value) * 100).toFixed(2)
      : null;
  });

  const productivity = valuesForSameDay.map((data, index) => {
    const productivityCalculationType =
      activeDepartment?.scheduleParams?.productivity_calculation_type || 'HOURS_WORKED';

    if (!data || data?.value === null) {
      return null;
    }

    return Number(
      Number(
        data.value /
          ((productivityCalculationType === 'HOURS_WORKED' ? totalHours : shiftsCost)[weekDays[index]] +
            productivityDefaultHours),
      ) * productivityCoefficient,
    ).toFixed(2);
  });

  const hasTurnover = valuesForSameDay.some((data) => data.value !== null);

  const getValueToRender = (row: { id: string; title: string; data: any[]; unit: string }) => {
    let value: string | null = Number(row.data[dayIndex]).toFixed(2);

    if (row.id == 'turnover' && row.data[dayIndex]) {
      value = Number(row.data[dayIndex].value).toFixed(2);
    }
    if (row.id == 'hours') {
      value = minutesToHoursAndOrMinutes(row.data[dayIndex] * 60);
    }
    if (row.id == 'cost' || row.id == 'average') {
      value = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: activeDepartment?.currency || 'EUR',
      })
        .format(Number(row.data[dayIndex]))
        .slice(Number(row.data[dayIndex]) < 0 ? 2 : 1)
        .replace(/[,\.]/g, (match) => (match === ',' ? '.' : ','))
        .replace(/(?:\.(?:00)+|,(?:00)+)$/, '');
    }
    if (row.data[dayIndex] == null) {
      value = null;
    }

    return value;
  };

  const rows = [
    ...(hasTurnover
      ? [
          {
            id: 'turnover',
            title: t('SCHEDULE.STATS.DAY_TURNOVER'),
            data: valuesForSameDay,
            unit: '€',
          },
        ]
      : []),
    {
      id: 'hours',
      title: t('SCHEDULE.STATS.REAL_HOURS'),
      data: Object.values(totalHours),
      unit: '',
    },
    ...(Object.values(averageCost).some((value) => value != 0)
      ? [
          {
            id: 'average',
            title: t('SCHEDULE.STATS.AVERAGE_COST'),
            data: Object.values(averageCost),
            unit: `€/${t('GLOBAL.HOURS_SHORT')}`,
          },
        ]
      : []),
    ...(Object.values(shiftsCost).some((value) => value != 0)
      ? [
          {
            id: 'cost',
            title: t('SCHEDULE.STATS.REAL_COST'),
            data: Object.values(shiftsCost),
            unit: '€',
          },
        ]
      : []),
    ...(hasTurnover
      ? [
          {
            id: 'ratio',
            title: t('SCHEDULE.STATS.REAL_RATIO'),
            data: ratios,
            unit: '%',
          },
        ]
      : []),
    ...(hasTurnover
      ? [
          {
            id: 'productivity',
            title: t('SCHEDULE.STATS.PRODUCTIVITY'),
            data: productivity,
            unit: '',
          },
        ]
      : []),
  ];

  return (
    <div className={className}>
      {rows.map((row) => {
        const value = getValueToRender(row);

        if (!row.data[dayIndex]) {
          return (
            <div className={'row-wrapper'}>
              <span className={'title'}>{row.title}</span>
              <span className={'value'}>-</span>
            </div>
          );
        }

        return (
          <div className={'row-wrapper'}>
            <span className={'title'}>{row.title}</span>
            <span
              className={'value'}
              style={{
                color: row.data[dayIndex].type
                  ? row.data[dayIndex].type == 'real'
                    ? colors.green
                    : colors.blueLightPastel
                  : '#000',
              }}
            >
              {value == 'Infinity' || isNaN(value) ? '-' : value}
              {row.data[dayIndex] !== null ? row.unit : '-'}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const DayStatsModalContentStyled = styled(DayStatsModalContent)`
  .row-wrapper {
    display: flex;
    gap: 30px;
    margin: 3px 10px;
    justify-content: space-between;

    .title {
      color: black;
    }

    .value {
      font-weight: bold;
      display: flex;
      align-items: center;
      gap: 5px;
      justify-content: center;
      color: black;
    }
  }
`;

export default DayStatsModalContentStyled;
