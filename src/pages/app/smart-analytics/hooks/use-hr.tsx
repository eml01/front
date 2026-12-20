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
import { stringToHslColor } from '@/utils';
import { useTranslation } from 'react-i18next';
import { useFetchSmartAnalytics } from './index';
import { AccountLevel, DataType, DateLevel, V4HrResponse } from '../types';

export const useHr = (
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
  const { data, loading } = useFetchSmartAnalytics<V4HrResponse>(
    'hr',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4HrResponse>(
    'hr',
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
          acc.totalHeadCount += curr.totalHeadCount;
          acc.totalUsedHeadCount += curr.totalUsedHeadCount;
          acc.newEmployeeCount += curr.newEmployeeCount;
          acc.employeeDisabledCount += curr.employeeDisabledCount;
          return acc;
        },
        {
          totalHeadCount: 0,
          totalUsedHeadCount: 0,
          newEmployeeCount: 0,
          employeeDisabledCount: 0,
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
      acc.totalHeadCount += curr.totalHeadCount;
      acc.totalUsedHeadCount += curr.totalUsedHeadCount;
      acc.newEmployeeCount += curr.newEmployeeCount;
      acc.employeeDisabledCount += curr.employeeDisabledCount;
      return acc;
    },
    {
      totalHeadCount: 0,
      totalUsedHeadCount: 0,
      newEmployeeCount: 0,
      employeeDisabledCount: 0,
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
        label: t('smart-analytics.hr.fields.head-count'),
        value: 'totalHeadCount',
        tooltip: t('smart-analytics.hr.tooltips.head-count'),
      },
      {
        label: t('smart-analytics.hr.fields.used-head-count'),
        value: 'totalUsedHeadCount',
        tooltip: t('smart-analytics.hr.tooltips.used-head-count'),
      },
      {
        label: t('smart-analytics.hr.fields.new-employees-count'),
        value: 'newEmployeeCount',
        tooltip: t('smart-analytics.hr.tooltips.new-employees-count'),
      },
      {
        label: t('smart-analytics.hr.fields.disabled-employees-count'),
        value: 'employeeDisabledCount',
        tooltip: t('smart-analytics.hr.tooltips.disabled-employees-count'),
      },
      {
        label: t('smart-analytics.hr.fields.employee-turnover-percentage'),
        value: 'employeeTurnoverPercentage',
        tooltip: t('smart-analytics.hr.tooltips.employee-turnover-percentage'),
      },
      {
        label: t('smart-analytics.hr.fields.average-time-in-company-days'),
        value: 'employeeAverageTimeInCompanyDays',
        tooltip: t('smart-analytics.hr.tooltips.average-time-in-company-days'),
      },
      {
        label: t('smart-analytics.hr.fields.employee-average-age-years'),
        value: 'employeeAverageAge',
        tooltip: t('smart-analytics.hr.tooltips.employee-average-age-years'),
      },
      {
        label: t('smart-analytics.hr.fields.contracts-created'),
        value: 'totalContractsCreatedCount',
        tooltip: t('smart-analytics.hr.tooltips.contracts-created'),
      },
      {
        label: t('smart-analytics.hr.fields.average-time-contract-signed-days'),
        value: 'averageTimeContractsSignedDays',
        tooltip: t('smart-analytics.hr.tooltips.average-time-contract-signed-days'),
      },
    ],
    widgets: [
      {
        value: `${widgetData?.totalHeadCount || 0}`,
        label: t('smart-analytics.hr.widgets.head-count'),
        description: t('smart-analytics.hr.widgets.head-count-description'),
        ...computeEvolution(widgetData?.totalHeadCount ?? 0, previousTotals?.totalHeadCount ?? 0, 'up'),
      },
      {
        value: `${widgetData?.totalUsedHeadCount || 0}`,
        label: t('smart-analytics.hr.widgets.used-head-count'),
        description: t('smart-analytics.hr.widgets.used-head-count-description'),
        ...computeEvolution(widgetData?.totalUsedHeadCount ?? 0, previousTotals?.totalUsedHeadCount ?? 0, 'up'),
      },
      {
        value: `${widgetData?.newEmployeeCount || 0}`,
        label: t('smart-analytics.hr.widgets.new-employees-count'),
        description: t('smart-analytics.hr.widgets.new-employees-count-description'),
        ...computeEvolution(widgetData?.newEmployeeCount ?? 0, previousTotals?.newEmployeeCount ?? 0, 'up'),
      },
      {
        value: `${widgetData?.employeeDisabledCount || 0}`,
        label: t('smart-analytics.hr.widgets.disabled-employees-count'),
        description: t('smart-analytics.hr.widgets.disabled-employees-count-description'),
        ...computeEvolution(
          widgetData?.employeeDisabledCount ?? 0,
          previousTotals?.employeeDisabledCount ?? 0,
          'down',
        ),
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
          title: t('smart-analytics.hr.fields.head-count'),
          dataIndex: 'totalHeadCount',
          sorter: (a: any, b: any) => a.totalHeadCount - b.totalHeadCount,
        },
        {
          title: t('smart-analytics.hr.fields.used-head-count'),
          dataIndex: 'totalUsedHeadCount',
          sorter: (a: any, b: any) => a.totalUsedHeadCount - b.totalUsedHeadCount,
        },
        {
          title: t('smart-analytics.hr.fields.new-employees-count'),
          dataIndex: 'newEmployeeCount',
          sorter: (a: any, b: any) => a.newEmployeeCount - b.newEmployeeCount,
        },
        {
          title: t('smart-analytics.hr.fields.disabled-employees-count'),
          dataIndex: 'employeeDisabledCount',
          sorter: (a: any, b: any) => a.employeeDisabledCount - b.employeeDisabledCount,
        },
        {
          title: t('smart-analytics.hr.fields.employee-turnover-percentage'),
          dataIndex: 'employeeTurnoverPercentage',
          sorter: (a: any, b: any) => a.employeeTurnoverPercentage - b.employeeTurnoverPercentage,
          render: (text: number) => `${text}%`,
        },
        {
          title: t('smart-analytics.hr.fields.average-time-in-company-days'),
          dataIndex: 'employeeAverageTimeInCompanyDays',
          sorter: (a: any, b: any) => a.employeeAverageTimeInCompanyDays - b.employeeAverageTimeInCompanyDays,
        },
        {
          title: t('smart-analytics.hr.fields.employee-average-age-years'),
          dataIndex: 'employeeAverageAge',
          sorter: (a: any, b: any) => a.employeeAverageAge - b.employeeAverageAge,
        },
        {
          title: t('smart-analytics.hr.fields.contracts-created'),
          dataIndex: 'totalContractsCreatedCount',
          sorter: (a: any, b: any) => a.totalContractsCreatedCount - b.totalContractsCreatedCount,
        },
        {
          title: t('smart-analytics.hr.fields.average-time-contract-signed-days'),
          dataIndex: 'averageTimeContractsSignedDays',
          sorter: (a: any, b: any) => a.averageTimeContractsSignedDays - b.averageTimeContractsSignedDays,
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
