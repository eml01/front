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
import { formatPrice, stringToHslColor, minutesToHoursAndMinutes2 } from '@/utils';
import { AccountLevel, DataType, DateLevel, V4EmployeeCostResponse } from '../types';

export const useEmployeeCosts = (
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
  const { data, loading } = useFetchSmartAnalytics<V4EmployeeCostResponse>(
    'employeeCosts',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4EmployeeCostResponse>(
    'employeeCosts',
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
          acc.totalHoursPlanned += curr.totalHoursPlanned;
          acc.totalHoursClocked += curr.totalHoursClocked;
          acc.totalSalaryCost += curr.totalSalaryCost;
          acc.averageSalaryCost += curr.averageSalaryCost;
          return acc;
        },
        { totalHoursPlanned: 0, totalHoursClocked: 0, totalSalaryCost: 0, averageSalaryCost: 0 },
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
      acc.totalHoursPlanned += curr.totalHoursPlanned;
      acc.totalHoursClocked += curr.totalHoursClocked;
      acc.totalSalaryCost += curr.totalSalaryCost;
      acc.averageSalaryCost += curr.averageSalaryCost;
      return acc;
    },
    {
      totalHoursPlanned: 0,
      totalHoursClocked: 0,
      totalSalaryCost: 0,
      averageSalaryCost: 0,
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
    // Side menu sous-items : on garde uniquement les colonnes coût (les
    // colonnes heures restent dans le tableau mais ne sont pas exposees
    // pour le choix de field du graph).
    graphFieldOptions: [
      {
        label: t('smart-analytics.employee-costs.fields.salary-cost'),
        value: 'totalSalaryCost',
      },
      {
        label: t('smart-analytics.employee-costs.fields.average-salary-cost'),
        value: 'averageSalaryCost',
      },
    ],
    widgets: [
      {
        value: minutesToHoursAndMinutes2((widgetData?.totalHoursPlanned || 0) * 60),
        label: t('smart-analytics.employee-costs.widgets.planned-hours'),
        description: t('smart-analytics.employee-costs.widgets.planned-hours-description'),
        ...computeEvolution(widgetData?.totalHoursPlanned ?? 0, previousTotals?.totalHoursPlanned ?? 0, 'up'),
      },
      {
        value: minutesToHoursAndMinutes2((widgetData?.totalHoursClocked || 0) * 60),
        label: t('smart-analytics.employee-costs.widgets.clocked-hours'),
        description: t('smart-analytics.employee-costs.widgets.clocked-hours-description'),
        ...computeEvolution(widgetData?.totalHoursClocked ?? 0, previousTotals?.totalHoursClocked ?? 0, 'up'),
      },
      {
        value: formatPrice(widgetData?.totalSalaryCost || 0, undefined, 0),
        label: t('smart-analytics.employee-costs.widgets.salary-cost'),
        description: t('smart-analytics.employee-costs.widgets.salary-cost-description'),
        ...computeEvolution(widgetData?.totalSalaryCost ?? 0, previousTotals?.totalSalaryCost ?? 0, 'down'),
      },
      {
        value: formatPrice(widgetData?.averageSalaryCost || 0, undefined, 0),
        label: t('smart-analytics.employee-costs.widgets.average-salary'),
        description: t('smart-analytics.employee-costs.widgets.average-salary-description'),
        ...computeEvolution(widgetData?.averageSalaryCost ?? 0, previousTotals?.averageSalaryCost ?? 0, 'down'),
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
          title: t('smart-analytics.employee-costs.fields.hours-planned'),
          dataIndex: 'totalHoursPlanned',
          sorter: (a: any, b: any) => a.totalHoursPlanned - b.totalHoursPlanned,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.employee-costs.fields.hours-clocked'),
          dataIndex: 'totalHoursClocked',
          sorter: (a: any, b: any) => a.totalHoursClocked - b.totalHoursClocked,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.employee-costs.fields.deviance-hours'),
          dataIndex: 'devianceHours',
          sorter: (a: any, b: any) => a.devianceHours - b.devianceHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.employee-costs.fields.real-hours'),
          dataIndex: 'realHours',
          sorter: (a: any, b: any) => a.realHours - b.realHours,
          render: (text: number) => minutesToHoursAndMinutes2((text || 0) * 60),
        },
        {
          title: t('smart-analytics.employee-costs.fields.salary-cost'),
          dataIndex: 'totalSalaryCost',
          sorter: (a: any, b: any) => a.totalSalaryCost - b.totalSalaryCost,
          render: (text: number) => formatPrice(text, undefined, 0),
        },
        {
          title: t('smart-analytics.employee-costs.fields.average-salary-cost'),
          dataIndex: 'averageSalaryCost',
          sorter: (a: any, b: any) => a.averageSalaryCost - b.averageSalaryCost,
          render: (text: number) => formatPrice(text, undefined, 0),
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
