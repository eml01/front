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
import { formatPrice, formatValue, stringToHslColor } from '@/utils';
import { AccountLevel, DataType, DateLevel, V4SalesForecastVsActualSalesResponse } from '../types';

export const useSalesForecastVsActualSales = (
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
  const { data, loading } = useFetchSmartAnalytics<V4SalesForecastVsActualSalesResponse>(
    'turnover',
    startDate,
    endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  // Periode precedente (meme duree, juste avant) pour calculer l'evolution %.
  const previous = getPreviousPeriod(startDate, endDate);
  const { data: previousData } = useFetchSmartAnalytics<V4SalesForecastVsActualSalesResponse>(
    'turnover',
    previous.startDate,
    previous.endDate,
    dateLevel,
    accountIds,
    departmentIds,
    sectionIds,
  );

  const isComparable = arePeriodsComparable(data, previousData);

  const previousRawTotals = isComparable
    ? previousData?.reduce(
        (acc, curr) => {
          acc.realTurnover += curr.realTurnover;
          acc.forecastedTurnover += curr.forecastedTurnover;
          return acc;
        },
        { realTurnover: 0, forecastedTurnover: 0 },
      )
    : undefined;

  const previousTotals = previousRawTotals
    ? {
        ...previousRawTotals,
        devianceValue: previousRawTotals.realTurnover - previousRawTotals.forecastedTurnover,
        deviancePercentage:
          previousRawTotals.forecastedTurnover !== 0
            ? ((previousRawTotals.realTurnover - previousRawTotals.forecastedTurnover) /
                previousRawTotals.forecastedTurnover) *
              100
            : 0,
      }
    : undefined;

  const idFieldForAccountLevel =
    accountLevel === 'account' ? 'accountId' : accountLevel === 'department' ? 'departmentId' : 'sectionId';
  const totals = data?.reduce(
    (acc, curr) => {
      acc.realTurnover += curr.realTurnover;
      acc.forecastedTurnover += curr.forecastedTurnover;
      return acc;
    },
    { realTurnover: 0, forecastedTurnover: 0 },
  );

  const widgetData = totals
    ? {
        ...totals,
        devianceValue: totals.realTurnover - totals.forecastedTurnover,
        deviancePercentage:
          totals.forecastedTurnover !== 0
            ? ((totals.realTurnover - totals.forecastedTurnover) / totals.forecastedTurnover) * 100
            : 0,
      }
    : undefined;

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
    widgets: [
      {
        value: formatPrice(widgetData?.realTurnover || 0, undefined, 0),
        label: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.real-turnover'),
        description: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.real-turnover-description'),
        ...computeEvolution(widgetData?.realTurnover ?? 0, previousTotals?.realTurnover ?? 0, 'up'),
      },
      {
        value: formatPrice(widgetData?.forecastedTurnover || 0, undefined, 0),
        label: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.forecast-turnover'),
        description: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.forecast-turnover-description'),
        ...computeEvolution(widgetData?.forecastedTurnover ?? 0, previousTotals?.forecastedTurnover ?? 0, 'up'),
      },
      {
        value: formatPrice(widgetData?.devianceValue || 0, undefined, 0),
        label: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.deviance'),
        description: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.deviance-description'),
        ...computeEvolution(widgetData?.devianceValue ?? 0, previousTotals?.devianceValue ?? 0, 'up'),
      },
      {
        value: formatValue(widgetData?.deviancePercentage || 0, 2, '%'),
        label: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.deviance-percentage'),
        description: t('smart-analytics.sales-forecast-vs-actual-sales.widgets.deviance-percentage-description'),
        ...computeEvolution(widgetData?.deviancePercentage ?? 0, previousTotals?.deviancePercentage ?? 0, 'up'),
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
          title: t('smart-analytics.sales-forecast-vs-actual-sales.fields.real-turnover'),
          dataIndex: 'realTurnover',
          sorter: (a: any, b: any) => a.realTurnover - b.realTurnover,
          render: (text: number) => formatPrice(text, undefined, 0),
        },
        {
          title: t('smart-analytics.sales-forecast-vs-actual-sales.fields.forecasted-turnover'),
          dataIndex: 'forecastedTurnover',
          sorter: (a: any, b: any) => a.forecastedTurnover - b.forecastedTurnover,
          render: (text: number) => formatPrice(text, undefined, 0),
        },
        {
          title: t('smart-analytics.sales-forecast-vs-actual-sales.fields.deviance'),
          dataIndex: 'devianceValue',
          sorter: (a: any, b: any) => a.devianceValue - b.devianceValue,
          render: (text: number) => formatPrice(text, undefined, 0),
        },
        {
          title: t('smart-analytics.sales-forecast-vs-actual-sales.fields.deviance-percentage'),
          dataIndex: 'deviancePercentage',
          sorter: (a: any, b: any) => a.deviancePercentage - b.deviancePercentage,
          render: (text: number) => `${(text ?? 0).toFixed(2)}%`,
        },
      ],
      data: data?.map((d) => ({
        ...d,
        devianceValue: d.realTurnover - d.forecastedTurnover,
        deviancePercentage:
          d.forecastedTurnover !== 0
            ? Math.round(((d.realTurnover - d.forecastedTurnover) / d.forecastedTurnover) * 10000) / 100
            : 0,
        id: d.period,
        name: formatPeriod(d.period, dateLevel, dateFormatForTableByDateLevel[dateLevel]),
        children: getFlattenData([d], accountLevel).map((fd) => ({
          ...fd,
          devianceValue: fd.realTurnover - fd.forecastedTurnover,
          deviancePercentage:
            fd.forecastedTurnover !== 0
              ? Math.round(((fd.realTurnover - fd.forecastedTurnover) / fd.forecastedTurnover) * 10000) / 100
              : 0,
          id: `${d.period}_${fd.accountId}_${fd.departmentId}_${fd.sectionId}`,
          name: nameByIds[fd[idFieldForAccountLevel]],
        })),
      })),
    },
    graphData: {
      labels: data?.map((d) => formatPeriod(d.period, dateLevel, dateFormatForGraphByDateLevel[dateLevel])),
      datasets: [
        {
          label: t('smart-analytics.sales-forecast-vs-actual-sales.fields.real-turnover'),
          data: data?.map((d) => d.realTurnover),
          borderColor: PASTEL_COLORS[0],
          backgroundColor: PASTEL_COLORS[0],
        },
        {
          label: t('smart-analytics.sales-forecast-vs-actual-sales.fields.forecasted-turnover'),
          data: data?.map((d) => d.forecastedTurnover),
          borderColor: '#FB923C',
          backgroundColor: '#FB923C',
          borderDash: [6, 4],
        },
        ...(isComparable && previousData && previousData.length > 0
          ? [
              {
                label: `${t('smart-analytics.sales-forecast-vs-actual-sales.fields.real-turnover')} (N-1)`,
                data: previousData.slice(0, data?.length || 0).map((d) => d.realTurnover),
                borderColor: PASTEL_COLORS[0],
                backgroundColor: PASTEL_COLORS[0],
                borderDash: [2, 4],
              },
              {
                label: `${t('smart-analytics.sales-forecast-vs-actual-sales.fields.forecasted-turnover')} (N-1)`,
                data: previousData.slice(0, data?.length || 0).map((d) => d.forecastedTurnover),
                borderColor: '#FB923C',
                backgroundColor: '#FB923C',
                borderDash: [2, 4],
              },
            ]
          : []),
      ],
      secondaryAxisOptions: [
        {
          value: 'devianceValue',
          label: t('smart-analytics.sales-forecast-vs-actual-sales.fields.deviance'),
          data: data?.map((d) => d.realTurnover - d.forecastedTurnover) ?? [],
        },
        {
          value: 'deviancePercentage',
          label: t('smart-analytics.sales-forecast-vs-actual-sales.fields.deviance-percentage'),
          data:
            data?.map((d) =>
              d.forecastedTurnover !== 0
                ? Math.round(((d.realTurnover - d.forecastedTurnover) / d.forecastedTurnover) * 10000) / 100
                : 0,
            ) ?? [],
          suffix: '%',
        },
      ],
    },
  };
};
