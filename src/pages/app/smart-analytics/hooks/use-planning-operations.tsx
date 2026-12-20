import React from 'react';
import moment from 'moment';
import colors from '@/styles/colors';
import {
  getFlattenData,
  PASTEL_COLORS,
  formatPeriod,
  getPreviousPeriod,
  computeEvolution,
  arePeriodsComparable,
} from '../utils';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import { stringToHslColor, minutesToHoursAndMinutes2 } from '@/utils';
import { AccountLevel, DataType, DateLevel, V4PlanningOperationsResponse } from '../types';

export const usePlanningOperations = (
  graphFieldDisplay: string,
  startDate: string,
  endDate: string,
  nameByIds: Record<string, string>,
  accountLevel: AccountLevel,
  dateLevel: DateLevel,
  accountIds: string[],
  departmentIds?: string[],
  sectionIds?: string[],
): DataType => {
  const { t } = useTranslation();
  const { data, loading } = useFetchSmartAnalytics<V4PlanningOperationsResponse>(
    'shiftActivity',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4PlanningOperationsResponse>(
    'shiftActivity',
    previous.startDate,
    previous.endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  const isComparable = arePeriodsComparable(data, previousData);

  const previousTotals = isComparable
    ? previousData?.reduce(
        (acc, curr) => {
          acc.numberOfShifts += curr.numberOfShifts;
          acc.plannedHours += curr.plannedHours;
          acc.targetHours += curr.targetHours;
          acc.overbookingHours += curr.overbookingHours;
          return acc;
        },
        {
          numberOfShifts: 0,
          plannedHours: 0,
          targetHours: 0,
          overbookingHours: 0,
        },
      )
    : undefined;

  const idFieldForAccountLevel =
    accountLevel === 'account' ? 'accountId' : accountLevel === 'department' ? 'departmentId' : 'sectionId';

  const graphData = getFlattenData(data, accountLevel)?.reduce((acc, curr) => {
    const key = curr[idFieldForAccountLevel];

    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(curr[graphFieldDisplay]);
    return acc;
  }, {} as Record<string, number[]>);

  const previousGraphData = isComparable
    ? getFlattenData(previousData, accountLevel)?.reduce((acc, curr) => {
        const key = curr[idFieldForAccountLevel];
        if (!acc[key]) acc[key] = [];
        acc[key].push(curr[graphFieldDisplay]);
        return acc;
      }, {} as Record<string, number[]>)
    : undefined;
  const widgetData = data?.reduce(
    (acc, curr) => {
      acc.numberOfShifts += curr.numberOfShifts;
      acc.plannedHours += curr.plannedHours;
      acc.targetHours += curr.targetHours;
      acc.overbookingHours += curr.overbookingHours;
      return acc;
    },
    {
      numberOfShifts: 0,
      plannedHours: 0,
      targetHours: 0,
      overbookingHours: 0,
    },
  );

  const dateFormatForTableByDateLevel: { [key in DateLevel]: string } = {
    date: 'D MMM YYYY',
    week: `[${t('GLOBAL.WEEK_SHORT')}]WW, D MMM YYYY`,
    month: 'MMMM, YYYY',
    year: 'YYYY',
  };

  const dateFormatForGraphByDateLevel: { [key in DateLevel]: string } = {
    date: 'D MMM YYYY',
    week: 'D MMM YYYY',
    month: 'MMM YYYY',
    year: 'YYYY',
  };

  return {
    loading,
    graphFieldOptions: [
      {
        label: t('smart-analytics.planning-operations.fields.number-of-shifts'),
        value: 'numberOfShifts',
        tooltip: t('smart-analytics.planning-operations.tooltips.number-of-shifts'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.number-of-updates'),
        value: 'numberOfUpdates',
        tooltip: t('smart-analytics.planning-operations.tooltips.number-of-updates'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.number-of-deletes'),
        value: 'numberOfDeletes',
        tooltip: t('smart-analytics.planning-operations.tooltips.number-of-deletes'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.average-number-of-updates'),
        value: 'averageUpdatesNumber',
        tooltip: t('smart-analytics.planning-operations.tooltips.average-number-of-updates'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.average-updates-percentage'),
        value: 'averageUpdatesPercentage',
        tooltip: t('smart-analytics.planning-operations.tooltips.average-updates-percentage'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.planned-hours'),
        value: 'plannedHours',
        tooltip: t('smart-analytics.planning-operations.tooltips.planned-hours'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.target-hours'),
        value: 'targetHours',
        tooltip: t('smart-analytics.planning-operations.tooltips.target-hours'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.overbooking-hours'),
        value: 'overbookingHours',
        tooltip: t('smart-analytics.planning-operations.tooltips.overbooking-hours'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.overbooking-percentage'),
        value: 'overbookingPercentage',
        tooltip: t('smart-analytics.planning-operations.tooltips.overbooking-percentage'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.free-shift-posted'),
        value: 'freeShiftsPosted',
        tooltip: t('smart-analytics.planning-operations.tooltips.free-shift-posted'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.free-shift-filled'),
        value: 'freeShiftsFilled',
        tooltip: t('smart-analytics.planning-operations.tooltips.free-shift-filled'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.free-shift-not-filled'),
        value: 'freeShiftsNotFilled',
        tooltip: t('smart-analytics.planning-operations.tooltips.free-shift-not-filled'),
      },
      {
        label: t('smart-analytics.planning-operations.fields.free-shift-fill-delay-hours'),
        value: 'freeShiftAverageFillDelayHours',
        tooltip: t('smart-analytics.planning-operations.tooltips.free-shift-fill-delay-hours'),
      },
    ],
    widgets: [
      {
        value: `${widgetData?.numberOfShifts || 0}`,
        label: t('smart-analytics.planning-operations.widgets.shifts'),
        description: t('smart-analytics.planning-operations.widgets.shifts-description'),
        ...computeEvolution(widgetData?.numberOfShifts ?? 0, previousTotals?.numberOfShifts ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2((widgetData?.plannedHours || 0) * 60),
        label: t('smart-analytics.planning-operations.widgets.planned-hours'),
        description: t('smart-analytics.planning-operations.widgets.planned-hours-description'),
        ...computeEvolution(widgetData?.plannedHours ?? 0, previousTotals?.plannedHours ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2((widgetData?.targetHours || 0) * 60),
        label: t('smart-analytics.planning-operations.widgets.target-hours'),
        description: t('smart-analytics.planning-operations.widgets.target-hours-description'),
        ...computeEvolution(widgetData?.targetHours ?? 0, previousTotals?.targetHours ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2((widgetData?.overbookingHours || 0) * 60),
        label: t('smart-analytics.planning-operations.widgets.overbooking'),
        description: t('smart-analytics.planning-operations.widgets.overbooking-description'),
        ...computeEvolution(widgetData?.overbookingHours ?? 0, previousTotals?.overbookingHours ?? 0, 'down'),
      },
    ],
    tableData: {
      columns: [
        {
          title: t('GLOBAL.NAME'),
          dataIndex: 'name',
          width: '250px',
          defaultSortOrder: 'descend' as const,
          sorter: (a: any, b: any) => a.id?.localeCompare(b.id),
          render: (text: string, record: any) => (
            <span>
              <span>{text}</span>
              {['department', 'section'].includes(accountLevel) && record.accountId && (
                <span style={{ color: colors.grey, fontSize: '12px', display: 'flex', marginLeft: '38px' }}>
                  {`${nameByIds[record.accountId]}${
                    accountLevel === 'section' ? ` / ${nameByIds[record.departmentId]}` : ''
                  }`}
                </span>
              )}
            </span>
          ),
        },
        {
          title: t('smart-analytics.planning-operations.fields.number-of-shifts'),
          dataIndex: 'numberOfShifts',
          sorter: (a: any, b: any) => a.numberOfShifts - b.numberOfShifts,
        },
        {
          title: t('smart-analytics.planning-operations.fields.number-of-updates'),
          dataIndex: 'numberOfUpdates',
          sorter: (a: any, b: any) => a.numberOfUpdates - b.numberOfUpdates,
        },
        {
          title: t('smart-analytics.planning-operations.fields.number-of-deletes'),
          dataIndex: 'numberOfDeletes',
          sorter: (a: any, b: any) => a.numberOfDeletes - b.numberOfDeletes,
        },
        {
          title: t('smart-analytics.planning-operations.fields.average-number-of-updates'),
          dataIndex: 'averageUpdatesNumber',
          sorter: (a: any, b: any) => a.averageUpdatesNumber - b.averageUpdatesNumber,
        },
        {
          title: t('smart-analytics.planning-operations.fields.average-updates-percentage'),
          dataIndex: 'averageUpdatesPercentage',
          sorter: (a: any, b: any) => a.averageUpdatesPercentage - b.averageUpdatesPercentage,
          render: (text: number) => `${text}%`,
        },
        {
          title: t('smart-analytics.planning-operations.fields.planned-hours'),
          dataIndex: 'plannedHours',
          sorter: (a: any, b: any) => a.plannedHours - b.plannedHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.planning-operations.fields.target-hours'),
          dataIndex: 'targetHours',
          sorter: (a: any, b: any) => a.targetHours - b.targetHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.planning-operations.fields.overbooking-hours'),
          dataIndex: 'overbookingHours',
          sorter: (a: any, b: any) => a.overbookingHours - b.overbookingHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.planning-operations.fields.overbooking-percentage'),
          dataIndex: 'overbookingPercentage',
          sorter: (a: any, b: any) => a.overbookingPercentage - b.overbookingPercentage,
          render: (text: number) => `${text}%`,
        },
        {
          title: t('smart-analytics.planning-operations.fields.free-shift-posted'),
          dataIndex: 'freeShiftsPosted',
          sorter: (a: any, b: any) => a.freeShiftsPosted - b.freeShiftsPosted,
        },
        {
          title: t('smart-analytics.planning-operations.fields.free-shift-filled'),
          dataIndex: 'freeShiftsFilled',
          sorter: (a: any, b: any) => a.freeShiftsFilled - b.freeShiftsFilled,
        },
        {
          title: t('smart-analytics.planning-operations.fields.free-shift-not-filled'),
          dataIndex: 'freeShiftsNotFilled',
          sorter: (a: any, b: any) => a.freeShiftsNotFilled - b.freeShiftsNotFilled,
        },
        {
          title: t('smart-analytics.planning-operations.fields.free-shift-fill-delay-hours'),
          dataIndex: 'freeShiftAverageFillDelayHours',
          sorter: (a: any, b: any) =>
            (a.freeShiftAverageFillDelayHours ?? 0) - (b.freeShiftAverageFillDelayHours ?? 0),
        },
      ],
      data: data?.map((d) => ({
        ...d,
        id: d.period,
        name: formatPeriod(d.period, dateLevel, dateFormatForTableByDateLevel[dateLevel]),
        children: getFlattenData([d], accountLevel).map((fd) => ({
          ...fd,
          id: `${d.period}_${fd.accountId}_${fd.departmentId}_${fd.sectionId}`,
          name: nameByIds[fd[idFieldForAccountLevel]],
        })),
      })),
    },
    graphData: {
      labels: data?.map((d) => formatPeriod(d.period, dateLevel, dateFormatForGraphByDateLevel[dateLevel])),
      datasets: Object.keys(graphData || {}).flatMap((key, index) => {
        const color = PASTEL_COLORS[index % PASTEL_COLORS.length];
        const currentDataset = {
          label: nameByIds[key],
          data: graphData[key],
          borderColor: color,
          backgroundColor: color,
        };
        const previousValues = previousGraphData?.[key];
        if (!previousValues || previousValues.length === 0) {
          return [currentDataset];
        }
        return [
          currentDataset,
          {
            label: `${nameByIds[key]} (N-1)`,
            data: previousValues.slice(0, graphData[key].length),
            borderColor: color,
            backgroundColor: color,
            borderDash: [2, 4],
          },
        ];
      }),
    },
  };
};
