import colors from '@/styles/colors';
import { formatPrice } from '@/utils';
import { Modal, Spin, Table } from 'antd';
import { ColumnsType } from 'antd/es/table';
import moment from 'moment';
import React, { FC, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import BarChart from './components/BarChart';
import Footer from './components/Footer';
import GraphTooltip from './components/GraphTooltip';
import MrrBreakdown from './components/MrrBreakdown';
import {
  useArpa,
  useArr,
  useAverageSalesPrice,
  useChurn,
  useClv,
  useCustomers,
  useFutureNewMrr,
  useFutureNewMrrAccounts,
  useMrr,
  useMrrForCountries,
  useMrrWithExcludedCountries,
  useNetMrrChurnRate,
  useNewBusinessMrr,
  useNonRecurring,
  useTurnover,
} from './hooks';
import { V4FutureNewMrrAccount } from './types';

type AppSuperAdminDataMetricsProps = {
  className?: string;
};

const AppSuperAdminDataMetrics: FC<AppSuperAdminDataMetricsProps> = ({ className }) => {
  const { i18n } = useTranslation();
  const [accountsModalOpen, setAccountsModalOpen] = useState(false);
  const formatter = new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: 0,
  });
  const startDate = moment().subtract(1, 'year').format('YYYY-MM-DD');
  const endDate = moment().endOf('month').format('YYYY-MM-DD');

  const { mrr, loading: mrrLoading } = useMrr(startDate, endDate);
  const { arr, loading: arrLoading } = useArr(startDate, endDate);
  const { customers, loading: customersLoading } = useCustomers(startDate, endDate);
  const { newBusinessMrr, loading: newBusinessMrrLoading } = useNewBusinessMrr(startDate, endDate);
  const { futureNewMrr, loading: futureNewMrrLoading } = useFutureNewMrr();
  const { futureNewMrrAccounts, loading: futureNewMrrAccountsLoading } = useFutureNewMrrAccounts(accountsModalOpen);
  const { turnover, loading: turnoverLoading } = useTurnover(startDate, endDate);
  const { mrrForCountries, loading: mrrForCountriesLoading } = useMrrForCountries(startDate, endDate);
  const { churn, loading: churnLoading } = useChurn(startDate, endDate);
  const { clv, loading: clvLoading } = useClv(startDate, endDate);
  const { nonRecurring, loading: nonRecurringLoading } = useNonRecurring(startDate, endDate);
  const { averageSalePrice, loading: averageSalePriceLoading } = useAverageSalesPrice(startDate, endDate);
  const { netMrrChurnRate, loading: netMrrChurnRateLoading } = useNetMrrChurnRate(startDate, endDate);
  const { arpa, loading: arpaLoading } = useArpa(startDate, endDate);
  const { mrrWithExcludedCountries, loading: mrrWithExcludedCountriesLoading } = useMrrWithExcludedCountries(
    startDate,
    endDate,
  );

  const NAVY = '#1B2A4A';
  const RED = '#E8818A';

  const baseBarStyle = {
    borderRadius: 4,
    borderSkipped: false as const,
  };

  /** Net MRR Churn: red if positive, navy if negative/zero */
  const churnColors = (data: number[]) => data.map((v) => (v > 0 ? RED : NAVY));

  /** Churn rate trend: red if value increased vs previous bar (bad), navy otherwise */
  const churnTrendColors = (data: number[]) => data.map((v, i) => (i > 0 && v > data[i - 1] ? RED : NAVY));

  /** Default: red if value decreased vs previous bar, navy otherwise */
  const trendColors = (data: number[]) => data.map((v, i) => (i > 0 && v < data[i - 1] ? RED : NAVY));

  const { statistics, graphs } = useMemo(() => {
    if (
      mrrLoading ||
      arrLoading ||
      customersLoading ||
      newBusinessMrrLoading ||
      futureNewMrrLoading ||
      turnoverLoading ||
      mrrForCountriesLoading ||
      churnLoading ||
      clvLoading ||
      nonRecurringLoading ||
      averageSalePriceLoading ||
      netMrrChurnRateLoading ||
      arpaLoading ||
      mrrWithExcludedCountriesLoading
    ) {
      return { statistics: [], graphs: [] };
    }

    const statistics = [
      {
        label: 'MRR',
        value: mrr.data[mrr.data.length - 1].amount / 100,
        unit: '€',
      },
      {
        label: 'New MRR',
        value: newBusinessMrr[newBusinessMrr.length - 1].amount / 100,
        unit: '€',
      },
      {
        label: 'Future new MRR',
        value: (futureNewMrr?.amount ?? 0) / 100,
        unit: '€',
      },
      {
        label: 'Turnover',
        value:
          turnover.data
            .filter((r) => r.date.startsWith(moment().format('YYYY')))
            .reduce((sum, r) => sum + r.amount, 0) / 100,
        unit: '€',
      },
      {
        label: 'ARR',
        value: arr[arr.length - 1].amount / 100,
        unit: '€',
      },
      {
        label: 'Customers',
        value: customers[customers.length - 1].count,
        unit: '',
      },
      {
        label: 'Arpa',
        value: arpa.meta.arpa_current.amount / 100,
        unit: '€',
      },
    ];

    const graphs = [
      {
        name: 'MRR',
        labels: mrr.data.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(mrr.data[mrr.data.length - 1].amount / 100, undefined, 0),
        latestPercentage: mrr.data[mrr.data.length - 1].changePercentage,
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: mrr.meta.mrr_30_days_ago,
          last_60_days: mrr.meta.mrr_60_days_ago,
          last_180_days: mrr.meta.mrr_180_days_ago,
          last_365_days: mrr.meta.mrr_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: mrr.data.map((r) => Math.round(r.amount / 100)),
            changeAmount: mrr.data.map((r) => r.changeAmount / 100),
            changePercentage: mrr.data.map((r) => r.changePercentage),
            changePercentageLastYear: mrr.data.map((r) => r.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'MRR Belgium',
        labels: mrrForCountries.data[0].analytics.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(mrrForCountries.meta.BE.mrr_current.amount / 100, undefined, 0),
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: mrrForCountries.meta.BE.mrr_30_days_ago,
          last_60_days: mrrForCountries.meta.BE.mrr_60_days_ago,
          last_180_days: mrrForCountries.meta.BE.mrr_180_days_ago,
          last_365_days: mrrForCountries.meta.BE.mrr_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: mrrForCountries.data
              .find((m) => m.country === 'BE')
              ?.analytics.map((a) => Math.round(a.amount / 100)),
            changeAmount: mrrForCountries.data
              .find((m) => m.country === 'BE')
              ?.analytics.map((a) => a.changeAmount / 100),
            changePercentage: mrrForCountries.data
              .find((m) => m.country === 'BE')
              ?.analytics.map((a) => a.changePercentage),
            changePercentageLastYear: mrrForCountries.data
              .find((m) => m.country === 'BE')
              ?.analytics.map((a) => a.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'MRR France',
        labels: mrrForCountries.data[0].analytics.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(mrrForCountries.meta.FR.mrr_current.amount / 100, undefined, 0),
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: mrrForCountries.meta.FR.mrr_30_days_ago,
          last_60_days: mrrForCountries.meta.FR.mrr_60_days_ago,
          last_180_days: mrrForCountries.meta.FR.mrr_180_days_ago,
          last_365_days: mrrForCountries.meta.FR.mrr_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: mrrForCountries.data
              .find((m) => m.country === 'FR')
              ?.analytics.map((a) => Math.round(a.amount / 100)),
            changeAmount: mrrForCountries.data
              .find((m) => m.country === 'FR')
              ?.analytics.map((a) => a.changeAmount / 100),
            changePercentage: mrrForCountries.data
              .find((m) => m.country === 'FR')
              ?.analytics.map((a) => a.changePercentage),
            changePercentageLastYear: mrrForCountries.data
              .find((m) => m.country === 'FR')
              ?.analytics.map((a) => a.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'MRR Spain',
        labels: mrrForCountries.data[0].analytics.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(mrrForCountries.meta.ES.mrr_current.amount / 100, undefined, 0),
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: mrrForCountries.meta.ES.mrr_30_days_ago,
          last_60_days: mrrForCountries.meta.ES.mrr_60_days_ago,
          last_180_days: mrrForCountries.meta.ES.mrr_180_days_ago,
          last_365_days: mrrForCountries.meta.ES.mrr_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: mrrForCountries.data
              .find((m) => m.country === 'ES')
              ?.analytics.map((a) => Math.round(a.amount / 100)),
            changeAmount: mrrForCountries.data
              .find((m) => m.country === 'ES')
              ?.analytics.map((a) => a.changeAmount / 100),
            changePercentage: mrrForCountries.data
              .find((m) => m.country === 'ES')
              ?.analytics.map((a) => a.changePercentage),
            changePercentageLastYear: mrrForCountries.data
              .find((m) => m.country === 'ES')
              ?.analytics.map((a) => a.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'MRR Netherlands',
        labels: mrrForCountries.data[0].analytics.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(mrrForCountries.meta.NL.mrr_current.amount / 100, undefined, 0),
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: mrrForCountries.meta.NL.mrr_30_days_ago,
          last_60_days: mrrForCountries.meta.NL.mrr_60_days_ago,
          last_180_days: mrrForCountries.meta.NL.mrr_180_days_ago,
          last_365_days: mrrForCountries.meta.NL.mrr_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: mrrForCountries.data
              .find((m) => m.country === 'NL')
              ?.analytics.map((a) => Math.round(a.amount / 100)),
            changeAmount: mrrForCountries.data
              .find((m) => m.country === 'NL')
              ?.analytics.map((a) => a.changeAmount / 100),
            changePercentage: mrrForCountries.data
              .find((m) => m.country === 'NL')
              ?.analytics.map((a) => a.changePercentage),
            changePercentageLastYear: mrrForCountries.data
              .find((m) => m.country === 'NL')
              ?.analytics.map((a) => a.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'MRR Morocco',
        labels: mrrForCountries.data
          .find((c) => c.country === 'MA')
          ?.analytics.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(mrrForCountries.meta.MA.mrr_current.amount / 100, undefined, 0),
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: mrrForCountries.meta.MA.mrr_30_days_ago,
          last_60_days: mrrForCountries.meta.MA.mrr_60_days_ago,
          last_180_days: mrrForCountries.meta.MA.mrr_180_days_ago,
          last_365_days: mrrForCountries.meta.MA.mrr_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: mrrForCountries.data
              .find((m) => m.country === 'MA')
              ?.analytics.map((a) => Math.round(a.amount / 100)),
            changeAmount: mrrForCountries.data
              .find((m) => m.country === 'MA')
              ?.analytics.map((a) => a.changeAmount / 100),
            changePercentage: mrrForCountries.data
              .find((m) => m.country === 'MA')
              ?.analytics.map((a) => a.changePercentage),
            changePercentageLastYear: mrrForCountries.data
              .find((m) => m.country === 'MA')
              ?.analytics.map((a) => a.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'MRR Other Countries',
        labels: mrrWithExcludedCountries.data.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(mrrWithExcludedCountries.meta.mrr_current.amount / 100, undefined, 0),
        latestPercentage: mrrWithExcludedCountries.meta.mrr_current.changePercentage,
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: mrrWithExcludedCountries.meta.mrr_30_days_ago,
          last_60_days: mrrWithExcludedCountries.meta.mrr_60_days_ago,
          last_180_days: mrrWithExcludedCountries.meta.mrr_180_days_ago,
          last_365_days: mrrWithExcludedCountries.meta.mrr_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: mrrWithExcludedCountries.data.map((r) => Math.round(r.amount / 100)),
            changeAmount: mrrWithExcludedCountries.data.map((r) => r.changeAmount / 100),
            changePercentage: mrrWithExcludedCountries.data.map((r) => r.changePercentage),
            changePercentageLastYear: mrrWithExcludedCountries.data.map((r) => r.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'Service Invoices',
        labels: nonRecurring.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(nonRecurring[nonRecurring.length - 1].amount / 100, undefined, 0),
        latestPercentage: nonRecurring[nonRecurring.length - 1].changePercentage,
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
          />
        ),
        datasets: [
          {
            label: '',
            data: nonRecurring.map((r) => Math.round(r.amount / 100)),
            changeAmount: nonRecurring.map((r) => r.changeAmount / 100),
            changePercentage: nonRecurring.map((r) => r.changePercentage),
          },
        ],
      },
      {
        name: 'Net MRR Churn Rate',
        colorMode: 'churn' as const,
        labelFormatter: (v: number) => `${v.toFixed(2).replace('.', ',')}%`,
        labels: netMrrChurnRate.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: `${netMrrChurnRate[netMrrChurnRate.length - 1].percentage}%`,
        labelRender: (item: any) => <GraphTooltip item={item} value={`${item.formattedValue}%`} />,
        datasets: [
          {
            label: '',
            data: netMrrChurnRate.map((r) => r.percentage),
          },
        ],
      },
      {
        name: 'Customers',
        labelFormatter: (v: number) => `${v}`,
        labels: customers.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: customers[customers.length - 1].count,
        labelRender: (item: any) => <GraphTooltip item={item} value={item.formattedValue} />,
        datasets: [
          {
            label: '',
            data: customers.map((r) => r.count),
          },
        ],
      },
      {
        name: 'Customers Churn Rate',
        colorMode: 'churnTrend' as const,
        labelFormatter: (v: number) => `${v.toFixed(2).replace('.', ',')}%`,
        labels: churn.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: `${churn?.[churn?.length - 1]?.revenueChurnAmount}%`,
        labelRender: (item: any) => <GraphTooltip item={item} value={`${item.formattedValue}%`} />,
        datasets: [
          {
            label: '',
            data: churn.map((r) => r.revenueChurnAmount),
          },
        ],
      },
      {
        name: 'Turnover',
        labels: turnover.data.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(turnover.data[turnover.data.length - 1].amount / 100, undefined, 0),
        labelRender: (item: any) => <GraphTooltip item={item} value={`${item.formattedValue}€`} />,
        datasets: [
          {
            label: '',
            data: turnover.data.map((r) => Math.round(r.amount / 100)),
          },
        ],
      },
      {
        name: 'ARR',
        labels: arr.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(arr[arr.length - 1].amount / 100, undefined, 0),
        latestPercentage: arr[arr.length - 1].changePercentage,
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        datasets: [
          {
            label: '',
            data: arr.map((r) => Math.round(r.amount / 100)),
            changeAmount: arr.map((r) => r.changeAmount / 100),
            changePercentage: arr.map((r) => r.changePercentage),
            changePercentageLastYear: arr.map((r) => r.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'Customer Life Time Value',
        labels: clv.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(clv[clv.length - 1].customersLifetimeValue / 100, undefined, 0),
        labelRender: (item: any) => <GraphTooltip item={item} value={`${item.formattedValue}€`} />,
        datasets: [
          {
            label: '',
            data: clv.map((r) => Math.round(r.customersLifetimeValue / 100)),
          },
        ],
      },
      {
        name: 'Average Sale Price',
        labels: averageSalePrice.data.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(averageSalePrice.meta.asp_current.amount / 100, undefined, 0),
        latestPercentage: averageSalePrice.meta.asp_current.changePercentage,
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: averageSalePrice.meta.asp_30_days_ago,
          last_60_days: averageSalePrice.meta.asp_60_days_ago,
          last_180_days: averageSalePrice.meta.asp_180_days_ago,
          last_365_days: averageSalePrice.meta.asp_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: averageSalePrice.data.map((r) => Math.round(r.amount / 100)),
            changeAmount: averageSalePrice.data.map((r) => r.changeAmount / 100),
            changePercentage: averageSalePrice.data.map((r) => r.changePercentage),
            changePercentageLastYear: averageSalePrice.data.map((r) => r.changePercentageLastYear),
          },
        ],
      },
      {
        name: 'Arpa',
        labels: arpa.data.map((r) => moment(r.date).format('MMM YY')),
        latestAmount: formatPrice(arpa.meta.arpa_current.amount / 100, undefined, 0),
        latestPercentage: arpa.meta.arpa_current.changePercentage,
        labelRender: (item: any) => (
          <GraphTooltip
            item={item}
            value={`${item.formattedValue}€`}
            comparedAmount={formatPrice(item.dataset.changeAmount[item.dataIndex], undefined, 0)}
            comparedPercentage={`${item.dataset.changePercentage[item.dataIndex]}%`}
            comparedPercentageYoY={`YoY ${item.dataset.changePercentageLastYear[item.dataIndex]}%`}
          />
        ),
        footer: {
          last_30_days: arpa.meta.arpa_30_days_ago,
          last_60_days: arpa.meta.arpa_60_days_ago,
          last_180_days: arpa.meta.arpa_180_days_ago,
          last_365_days: arpa.meta.arpa_365_days_ago,
        },
        datasets: [
          {
            label: '',
            data: arpa.data.map((r) => Math.round(r.amount / 100)),
            changeAmount: arpa.data.map((r) => r.changeAmount / 100),
            changePercentage: arpa.data.map((r) => r.changePercentage),
            changePercentageLastYear: arpa.data.map((r) => r.changePercentageLastYear),
          },
        ],
      },
    ];

    return { statistics, graphs };
  }, [
    mrr,
    arr,
    customers,
    newBusinessMrr,
    futureNewMrr,
    turnover,
    mrrForCountries,
    churn,
    clv,
    nonRecurring,
    averageSalePrice,
    netMrrChurnRate,
    arpa,
    mrrWithExcludedCountries,
    mrrLoading,
    arrLoading,
    customersLoading,
    newBusinessMrrLoading,
    futureNewMrrLoading,
    turnoverLoading,
    mrrForCountriesLoading,
    churnLoading,
    clvLoading,
    nonRecurringLoading,
    averageSalePriceLoading,
    netMrrChurnRateLoading,
    arpaLoading,
    mrrWithExcludedCountriesLoading,
  ]);

  if (
    mrrLoading ||
    arrLoading ||
    customersLoading ||
    newBusinessMrrLoading ||
    futureNewMrrLoading ||
    turnoverLoading ||
    churnLoading ||
    clvLoading ||
    nonRecurringLoading ||
    averageSalePriceLoading ||
    netMrrChurnRateLoading ||
    arpaLoading ||
    mrrWithExcludedCountriesLoading
  ) {
    return (
      <div className={`${className} spinner`}>
        <Spin spinning={true} />
      </div>
    );
  }

  const accountColumns: ColumnsType<V4FutureNewMrrAccount> = [
    {
      title: 'Company',
      dataIndex: 'company',
      key: 'company',
      sorter: (a, b) => (a.company || '').localeCompare(b.company || ''),
      render: (value: string, record) => (
        <Link
          to={`/app/super-admin/accounts/${record.accountId}/${record.departmentId}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {value || '-'}
        </Link>
      ),
    },
    {
      title: 'CX',
      dataIndex: 'cx',
      key: 'cx',
      sorter: (a, b) => (a.cx || '').localeCompare(b.cx || ''),
      render: (value: string | null) => value || '-',
    },
    {
      title: 'Created',
      dataIndex: 'createdDate',
      key: 'createdDate',
      sorter: (a, b) => (a.createdDate || '').localeCompare(b.createdDate || ''),
      render: (value: string | null) => value || '-',
    },
    {
      title: 'Onboarding',
      dataIndex: 'onboardingFee',
      key: 'onboardingFee',
      align: 'right',
      sorter: (a, b) => a.onboardingFee - b.onboardingFee,
      render: (value: number) => (value ? `${formatPrice(value / 100, undefined, 0)}€` : '-'),
    },
    {
      title: 'MRR',
      dataIndex: 'mrr',
      key: 'mrr',
      align: 'right',
      defaultSortOrder: 'descend',
      sorter: (a, b) => a.mrr - b.mrr,
      render: (value: number) => `${formatPrice(value / 100, undefined, 0)}€`,
    },
  ];

  return (
    <div className={className}>
      <div className="statistics-wrapper">
        {statistics.map(({ label, value, unit }) => {
          const isFutureNewMrr = label === 'Future new MRR';
          return (
            <div
              key={label}
              className={isFutureNewMrr ? 'statistic-wrapper clickable' : 'statistic-wrapper'}
              onClick={isFutureNewMrr ? () => setAccountsModalOpen(true) : undefined}
            >
              <span className={'title'}>{label}</span>
              <span className={'amount'}>
                {formatter
                  .format(value)
                  .replace(/(\.|,)00$/g, '')
                  .replace(/,/g, '.')}
                {unit}
              </span>
            </div>
          );
        })}
      </div>
      <div className="charts-wrapper">
        <MrrBreakdown />
        {graphs.map(
          ({
            name,
            labels,
            datasets,
            labelRender,
            latestAmount,
            latestPercentage,
            footer,
            colorMode,
            labelFormatter,
          }) => (
            <div key={name} className={'chart-wrapper'}>
              <div className={'header-wrapper'}>
                <span className={'title'}>{name}</span>
                <span className={'amount'}>{latestAmount}</span>
                {!!latestPercentage && <span className={'percentage'}>{latestPercentage}%</span>}
              </div>
              <BarChart
                data={{
                  labels,
                  datasets: datasets.map((d) => {
                    const rawData = (d.data ?? []) as number[];
                    const bgColors =
                      colorMode === 'churn'
                        ? churnColors(rawData)
                        : colorMode === 'churnTrend'
                        ? churnTrendColors(rawData)
                        : trendColors(rawData);
                    return { ...d, ...baseBarStyle, backgroundColor: bgColors };
                  }),
                }}
                labelRender={labelRender}
                labelFormatter={labelFormatter}
                showDataLabels
              />
              {footer && <Footer {...footer} />}
            </div>
          ),
        )}
      </div>
      <Modal
        title={`Accounts pending billing (${futureNewMrrAccounts?.accounts?.length ?? 0})`}
        visible={accountsModalOpen}
        onCancel={() => setAccountsModalOpen(false)}
        footer={null}
        width={800}
      >
        <Table<V4FutureNewMrrAccount>
          rowKey="accountId"
          size="small"
          loading={futureNewMrrAccountsLoading}
          dataSource={futureNewMrrAccounts?.accounts ?? []}
          columns={accountColumns}
          pagination={{ pageSize: 20, hideOnSinglePage: true }}
        />
      </Modal>
    </div>
  );
};

export default styled(AppSuperAdminDataMetrics)`
  padding: 25px;

  .statistics-wrapper {
    display: flex;
    gap: 15px;
    margin-bottom: 15px;

    .statistic-wrapper {
      flex: 1;
      border-radius: 8px;
      background: white;
      padding: 10px 20px;
      display: flex;
      gap: 10px;
      flex-direction: column;
      border: 1px solid ${colors.greyLight};

      &.clickable {
        cursor: pointer;
        transition: border-color 0.15s ease;
      }

      &.clickable:hover {
        border-color: ${colors.green};
      }

      .title {
        font-size: 13px;
        color: ${colors.green};
      }

      .amount {
        font-size: 18px;
        font-weight: 600;
      }
    }
  }

  .charts-wrapper {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-column-gap: 15px;
    grid-row-gap: 15px;

    .chart-wrapper {
      padding: 20px;
      background: white;
      border-radius: 8px;
      border: 1px solid ${colors.greyLight};

      .header-wrapper {
        display: flex;
        align-content: center;
        margin-bottom: 15px;
        font-size: 15px;
        font-weight: 600;

        .title {
          color: ${colors.green};
        }

        .amount {
          margin-left: auto;
        }

        .percentage {
          margin-left: 30px;
          font-size: 14px;
          color: ${colors.green};
        }
      }
    }
  }

  @media screen and (max-width: 900px) {
    .charts-wrapper {
      grid-template-columns: 1fr;
    }
  }
`;
