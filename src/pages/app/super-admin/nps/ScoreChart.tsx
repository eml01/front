import colors from '@/styles/colors';
import {
  CategoryScale,
  Chart as ChartJS,
  ChartData,
  ChartOptions,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import React from 'react';
import { Line } from 'react-chartjs-2';
import { NpsScoreSeriesPoint } from './types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

// Which lines the user has hidden is persisted so it survives a reload.
const STORAGE_KEY = 'nps.chart.hidden';

const readHidden = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

interface Props {
  series: NpsScoreSeriesPoint[];
}

const ScoreChart: React.FC<Props> = ({ series }) => {
  const labels = series.map((point) => point.bucket);
  const hidden = readHidden();

  const dataset = (label: string, key: keyof NpsScoreSeriesPoint, color: string, axis: 'score' | 'count') => ({
    label,
    data: series.map((point) => point[key] as number | null),
    borderColor: color,
    backgroundColor: color,
    yAxisID: axis,
    tension: 0.3,
    spanGaps: true,
    pointRadius: 3,
    // Only the NPS line is solid; the other metrics are thin dashed lines.
    borderDash: axis === 'score' ? [] : [6, 4],
    borderWidth: axis === 'score' ? 2 : 1,
    hidden: hidden.includes(label),
  });

  const data: ChartData<'line'> = {
    labels,
    datasets: [
      dataset('NPS', 'score', colors.green, 'score'),
      dataset('Responses', 'responses', colors.blue, 'count'),
      dataset('Displays', 'displays', colors.grey, 'count'),
      dataset('Promoters', 'promoters', '#1FAE9C', 'count'),
      dataset('Detractors', 'detractors', colors.red, 'count'),
      dataset('Dismissed', 'dismissed', colors.orange, 'count'),
      dataset('Snoozed', 'snoozed', colors.purple, 'count'),
    ],
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        onClick: (_event, item, legend) => {
          const chart = legend.chart;
          const index = item.datasetIndex ?? 0;
          chart.setDatasetVisibility(index, !chart.isDatasetVisible(index));
          chart.update();

          const hiddenNow = chart.data.datasets
            .map((d, i) => (!chart.isDatasetVisible(i) ? (d.label as string) : null))
            .filter((label): label is string => label !== null);

          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(hiddenNow));
          } catch (e) {
            // ignore storage errors (private mode, quota)
          }
        },
      },
    },
    scales: {
      score: { type: 'linear', position: 'left', min: -100, max: 100, title: { display: true, text: 'NPS' } },
      count: {
        type: 'linear',
        position: 'right',
        min: 0,
        grid: { drawOnChartArea: false },
        title: { display: true, text: 'Count' },
      },
      x: { grid: { display: false } },
    },
  };

  return (
    <div style={{ height: 320 }}>
      <Line data={data} options={options} />
    </div>
  );
};

export default ScoreChart;
