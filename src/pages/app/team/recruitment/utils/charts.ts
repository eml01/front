import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler, Tooltip, Legend);

export const CHART_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#1F2937',
      titleFont: { size: 12 },
      bodyFont: { size: 12 },
      padding: 12,
      cornerRadius: 8,
      displayColors: false,
    },
  },
  scales: {
    x: { ticks: { font: { size: 11 }, color: '#9CA3AF' }, grid: { display: false } },
    y: {
      beginAtZero: true,
      ticks: { maxTicksLimit: 6, precision: 0, font: { size: 11 }, color: '#9CA3AF' },
      grid: { color: '#F3F4F6', drawTicks: false },
    },
  },
} as const;
