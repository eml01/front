import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import { Moment } from 'moment';
import moment from 'moment/moment';
import React, { FC } from 'react';
import { Chart } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';
import { GridUnit } from '../api';
import { V4DailyTurnoverResponse } from '../types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, Filler);

type LineChartProps = {
  data?: V4DailyTurnoverResponse;
  loading: boolean;
  startDate: Moment;
  /** Covers: series named after the covers, last year in grey so it is not read as this year. */
  unit?: GridUnit;
};

export const LineChart: FC<LineChartProps> = ({ data, loading, startDate, unit = 'ca' }) => {
  const { t } = useTranslation();
  const covers = unit === 'table_reservations';
  const lastYear = moment(startDate).subtract(1, 'year').format('YYYY');
  const year = startDate.format('YYYY');
  const lastYearColor = covers ? 'rgb(196 200 206)' : 'rgb(92 167 128)';
  const firstDay = moment(startDate).startOf('month');
  const lastDay = moment(startDate).endOf('month');
  const labels = Array.from({ length: lastDay.diff(firstDay, 'day') + 1 }).map((_, index) =>
    moment(firstDay).add(index, 'day').format('D MMM'),
  );

  if (loading || !data) {
    return null;
  }

  // Determine how many bar datasets are present (lastYear, real)
  const barDatasets = [
    {
      type: 'bar' as const,
      label: covers ? t('SETTINGS.INSIGHTS.DAILY_TURNOVER.CHART_COVERS_REAL', { year: lastYear }) : lastYear,
      data: Object.entries(data.lastYear).map((data: any) => data[1].value),
      backgroundColor: lastYearColor,
      borderColor: lastYearColor,
      borderWidth: 1,
      order: 1,
    },
    {
      type: 'bar' as const,
      label: covers ? t('SETTINGS.INSIGHTS.DAILY_TURNOVER.CHART_COVERS_REAL', { year }) : year,
      data: Object.entries(data.real).map((data: any) => data[1].value),
      backgroundColor: 'rgb(150 215 151)',
      borderColor: 'rgb(150 215 151)',
      borderWidth: 1,
      order: 2,
    },
  ];

  // Only include bar datasets that have at least one non-null value
  const filteredBarDatasets = barDatasets.filter(
    (ds) => Array.isArray(ds.data) && ds.data.some((v) => v !== null && v !== undefined),
  );

  // If only one bar dataset, set barPercentage and categoryPercentage to 1 (full width)
  // Otherwise, set to a higher value for wider bars (e.g., 0.8)
  const barPercentage = filteredBarDatasets.length === 1 ? 1 : 0.8;
  const categoryPercentage = filteredBarDatasets.length === 1 ? 1 : 0.8;

  // Add barPercentage and categoryPercentage to each bar dataset
  const finalBarDatasets = filteredBarDatasets.map((ds) => ({
    ...ds,
    barPercentage,
    categoryPercentage,
  }));

  // Line dataset (forecast)
  const lineDataset = {
    type: 'line' as const,
    label: covers
      ? t('SETTINGS.INSIGHTS.DAILY_TURNOVER.CHART_COVERS_FORECAST', { year })
      : `${year} ${t('GLOBAL.FORECAST')}`,
    data: Object.entries(data.provisional).map((data: any) => data[1].value),
    backgroundColor: '#fc5c7d',
    borderColor: '#fc5c7d',
    fill: false,
    tension: 0.5,
    order: 3,
    pointRadius: 3,
    pointHoverRadius: 5,
  };

  return (
    <Chart
      type="bar"
      data={{
        labels: labels,
        datasets: [...finalBarDatasets, lineDataset],
      }}
      options={{
        spanGaps: true,
        responsive: true,
        maintainAspectRatio: false,
        elements: {
          line: {
            tension: 0.5,
          },
        },
        plugins: {
          legend: {
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 5,
              boxHeight: 5,
              padding: 20,
              font: {
                weight: 'bold',
              },
            },
          },
          tooltip: {
            enabled: true,
            mode: 'index',
            intersect: false,
          },
          // Remove datalabels plugin to hide values on points
        },
        scales: {
          x: {
            grid: {
              drawBorder: false,
              display: false,
            },
            stacked: false,
          },
          y: {
            display: false,
            grid: {
              display: false,
            },
            stacked: false,
          },
        },
      }}
    />
  );
};
