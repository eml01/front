import { IAnnualizationWeeklyEntry } from '@/types/annualization.model';
import { convertDecimalHourToTime } from '@/utils';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import React, { FC } from 'react';
import { Chart } from 'react-chartjs-2';
import { useTranslation } from 'react-i18next';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

interface WeeklyChartProps {
  counters: IAnnualizationWeeklyEntry[];
}

const formatSignedTime = (value: number): string => {
  if (value == null) return '-';
  const abs = Math.abs(value);
  const hours = Math.floor(abs);
  let minutes = Math.round((abs - hours) * 60);
  let h = hours;
  if (minutes === 60) {
    h += 1;
    minutes = 0;
  }
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${h.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

const WeeklyChart: FC<WeeklyChartProps> = ({ counters }) => {
  const { t } = useTranslation();

  // Sort chronologically (oldest first)
  const sorted = [...counters].sort((a, b) =>
    (a.weekStart || a.isoWeek || '').localeCompare(b.weekStart || b.isoWeek || ''),
  );

  const labels = sorted.map((c) => {
    const weekNum = c.isoWeek || c.isoWeek === 0 ? String(c.isoWeek).replace(/^\d{4}-W/, '') : '';
    return `S${weekNum}`;
  });

  const barColors = sorted.map((c) => (c.weeklyDelta >= 0 ? '#52c41a' : '#ff4d4f'));

  return (
    <div style={{ height: 300 }}>
      <Chart
        type="bar"
        data={{
          labels,
          datasets: [
            {
              type: 'bar' as const,
              label: t('ANNUALIZATION.EMPLOYEE.DELTA'),
              data: sorted.map((c) => c.weeklyDelta),
              backgroundColor: barColors,
              borderColor: barColors,
              borderWidth: 1,
              yAxisID: 'y',
              order: 2,
            },
            {
              type: 'line' as const,
              label: t('ANNUALIZATION.EMPLOYEE.CUMULATIVE_BALANCE'),
              data: sorted.map((c) => c.cumulativeDelta),
              borderColor: '#1890ff',
              backgroundColor: 'rgba(24, 144, 255, 0.1)',
              borderWidth: 2,
              pointRadius: 3,
              pointHoverRadius: 5,
              fill: false,
              tension: 0.3,
              yAxisID: 'y1',
              order: 1,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: {
                usePointStyle: true,
                pointStyle: 'circle',
                boxWidth: 8,
                boxHeight: 8,
                padding: 16,
              },
            },
            tooltip: {
              mode: 'index',
              intersect: false,
              callbacks: {
                label: (context) => {
                  const val = context.raw as number;
                  return `${context.dataset.label}: ${formatSignedTime(val)}`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
            },
            y: {
              position: 'left',
              title: { display: true, text: t('ANNUALIZATION.EMPLOYEE.DELTA'), color: 'rgba(0,0,0,0.45)', font: { size: 11 } },
              grid: { color: 'rgba(0,0,0,0.06)' },
              ticks: {
                callback: (value) => formatSignedTime(value as number),
              },
            },
            y1: {
              position: 'right',
              title: { display: true, text: t('ANNUALIZATION.EMPLOYEE.CUMULATIVE_BALANCE'), color: '#1890ff', font: { size: 11 } },
              grid: { drawOnChartArea: false },
              ticks: {
                color: '#1890ff',
                callback: (value) => formatSignedTime(value as number),
              },
            },
          },
        }}
      />
    </div>
  );
};

export default WeeklyChart;
